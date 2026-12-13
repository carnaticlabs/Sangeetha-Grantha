import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Detail, Decision } from '../../types/sangati';
import { useDecision } from '../../hooks/useSangati';

type Citation = { anchor: string; locator: string; excerpt: string };
interface Props {
  detail: Detail;
  citation: Citation;
  setCitation: (next: Citation) => void;
  removeCitation: () => void;
  preview?: Decision;
  setPreview: (next?: Decision) => void;
  verify: boolean;
  setVerify: (enabled: boolean) => void;
  onReload: () => void;
  onSaved: () => void;
}
export function DecisionDialog({
  detail,
  citation,
  setCitation,
  removeCitation,
  preview,
  setPreview,
  verify,
  setVerify,
  onReload,
  onSaved,
}: Props) {
  const { work, history, deities, evidence } = detail;
  const prior = history.find((h) =>
    ['ADD', 'REPLACE', 'CLEAR', 'DISPUTE', 'VERIFY', 'REVERSE'].includes(h.action),
  );
  const mutation = useDecision(work.id);
  const [action, setAction] = useState(work.deity ? 'VERIFY' : 'ADD');
  const [target, setTarget] = useState('');
  const [reason, setReason] = useState('');
  const { anchor: cite, locator, excerpt } = citation;
  const [clue, setClue] = useState('');

  const needsTarget = ['ADD', 'REPLACE', 'PROPOSE'].includes(action);
  const verifies = action === 'VERIFY' || (verify && ['ADD', 'REPLACE'].includes(action));
  const supportsCitation = !['CLEAR', 'REVERSE'].includes(action);
  const needsEvidence = verifies || (supportsCitation && !!cite);
  const anchor = evidence.find((e) => e.anchor === cite);
  const actions = [
    ...(work.deity ? ['VERIFY', 'REPLACE', 'CLEAR', 'DISPUTE'] : ['ADD', 'INDETERMINATE', 'INAPPLICABLE']),
    'PROPOSE',
    'DEFER',
    ...(work.clues.length ? ['REJECT'] : []),
    ...(prior && prior.after === work.deity?.id ? ['REVERSE'] : []),
  ];
  const after =
    action === 'CLEAR'
      ? null
      : action === 'REVERSE'
        ? prior?.before
        : ['ADD', 'REPLACE'].includes(action)
          ? target
          : work.deity?.id;
  const afterName = deities.find((d) => d.id === after)?.name ?? 'Unassigned';
  const conflict = mutation.error?.message.includes('409');
  return (
    <div className="space-y-3">
      <h2 className="font-display text-2xl">Review dedication</h2>
      <p>
        Current deity · <b>{work.deity?.name ?? 'Unassigned'}</b>
      </p>
      {preview ? (
        <>
          <div className="sg-clues" role="status">
            <small>
              Confirm {preview.action} · {work.title}
            </small>
            <p>
              {work.deity?.name ?? 'Unassigned'} → {afterName}
            </p>
            <p>
              {work.deity?.id !== (after ?? undefined)
                ? 'This changes the published catalogue immediately.'
                : 'The published deity stays unchanged.'}
            </p>
            {preview.target && <p>Selection · {deities.find((d) => d.id === preview.target)?.name}</p>}
            {preview.clue && <p>{preview.clue}</p>}
            {preview.excerpt && (
              <p>
                {verifies ? 'Verify using' : 'Supporting evidence ·'} {anchor?.url} {preview.locator} · “
                {preview.excerpt}”
              </p>
            )}
            <p>{preview.reason}</p>
          </div>
          {mutation.isError && (
            <p role="alert">
              {conflict ? 'This work changed. Reload and check your draft.' : mutation.error.message}
            </p>
          )}
          {conflict ? (
            <button
              onClick={() => {
                setPreview(undefined);
                mutation.reset();
                onReload();
              }}
            >
              Reload record
            </button>
          ) : (
            <button
              className="sg-primary"
              disabled={mutation.isPending || detail.version !== preview.version}
              onClick={() => mutation.mutate(preview, { onSuccess: onSaved })}
            >
              {mutation.isPending ? 'Saving…' : 'Confirm decision'}
            </button>
          )}
          <button
            disabled={mutation.isPending}
            onClick={() => {
              mutation.reset();
              setPreview(undefined);
            }}
          >
            Edit draft
          </button>
        </>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setPreview({
              requestId: crypto.randomUUID(),
              version: detail.version,
              action,
              reason,
              ...(needsTarget ? { target } : {}),
              ...(action === 'REVERSE' ? { reverses: prior?.id } : {}),
              ...(action === 'REJECT' ? { clue } : {}),
              ...(needsEvidence ? { anchor: cite, locator, excerpt } : {}),
            });
          }}
        >
          <label>
            Decision
            <select aria-label="Decision" value={action} onChange={(e) => setAction(e.target.value)}>
              {actions.map((a) => (
                <option key={a} value={a}>
                  {a === 'REVERSE'
                    ? 'Reverse last link decision'
                    : a === 'REJECT'
                      ? 'Reject clue'
                      : a[0] + a.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </label>
          {needsTarget && (
            <>
              <label>
                Catalogue deity
                <select required value={target} onChange={(e) => setTarget(e.target.value)}>
                  <option value="">Select a deity</option>
                  {deities
                    .filter((d) => d.id !== work.deity?.id)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                </select>
              </label>
              <Link to="/reference" className="text-accent">
                Manage reference data ↗
              </Link>
            </>
          )}
          {action === 'REJECT' && (
            <label>
              Clue
              <select required value={clue} onChange={(e) => setClue(e.target.value)}>
                <option value="">Select clue</option>
                {work.clues.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          )}
          {['ADD', 'REPLACE'].includes(action) && (
            <label>
              <input
                type="checkbox"
                checked={verify}
                onChange={(e) => (e.target.checked ? setVerify(true) : removeCitation())}
              />{' '}
              Verify with evidence
            </label>
          )}
          {!supportsCitation && cite && (
            <p id="sg-citation" tabIndex={-1} role="status">
              Citations cannot be attached to a clear or reversal. Select another decision to use this
              evidence.
            </p>
          )}
          {needsEvidence &&
            (anchor ? (
              <div className="sg-clues">
                <div id="sg-citation" role="status" tabIndex={-1}>
                  <small>
                    {anchor.content ? 'Passage attached' : 'Source attached'} · {anchor.label}
                  </small>
                  {!verifies && <p>Supporting evidence only. This does not verify a dedication.</p>}
                </div>
                <button type="button" onClick={removeCitation}>
                  Remove citation
                </button>
                <p className="max-h-36 overflow-auto">{anchor.content || anchor.url}</p>
                {!anchor.content && (
                  <p>Enter the page or section and copy the relevant text from this source.</p>
                )}
                <label>
                  Section and line or page
                  <input
                    maxLength={500}
                    required
                    value={locator}
                    onChange={(e) => setCitation({ ...citation, locator: e.target.value })}
                  />
                </label>
                <label>
                  Exact excerpt
                  <textarea
                    required
                    maxLength={2000}
                    value={excerpt}
                    onChange={(e) => setCitation({ ...citation, excerpt: e.target.value })}
                  />
                </label>
                {anchor.content && !anchor.content.includes(excerpt) && (
                  <p role="alert">Use the original spelling from the passage.</p>
                )}
              </div>
            ) : (
              <p>Choose “Cite passage” or “Cite source” from Evidence.</p>
            ))}
          <label>
            Reason
            <textarea
              required
              maxLength={2000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="What supports your decision?"
            />
          </label>
          <button
            className="sg-primary"
            disabled={
              !actions.includes(action) ||
              !reason.trim() ||
              (needsEvidence &&
                (!anchor ||
                  !locator.trim() ||
                  !excerpt.trim() ||
                  (!!anchor.content && !anchor.content.includes(excerpt))))
            }
          >
            Preview decision
          </button>
        </form>
      )}
    </div>
  );
}
