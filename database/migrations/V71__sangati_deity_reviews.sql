-- TRACK-160. A relationship revision survives A -> B -> A edits by any writer.
ALTER TABLE krithis ADD COLUMN deity_revision bigint NOT NULL DEFAULT 0;
CREATE FUNCTION sangati_bump_deity_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.deity_revision := OLD.deity_revision + 1;
  RETURN NEW;
END $$;
CREATE TRIGGER sangati_deity_change BEFORE UPDATE OF deity_id ON krithis
FOR EACH ROW WHEN (OLD.deity_id IS DISTINCT FROM NEW.deity_id)
EXECUTE FUNCTION sangati_bump_deity_revision();

CREATE TABLE sangati_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_id uuid NOT NULL REFERENCES krithis(id),
  seq bigint NOT NULL CHECK (seq > 0),
  actor uuid NOT NULL REFERENCES users(id),
  request_id uuid NOT NULL,
  payload_hash text NOT NULL,
  action text NOT NULL CHECK (action IN ('ADD','REPLACE','VERIFY','CLEAR','DISPUTE','REJECT',
    'PROPOSE','DEFER','INDETERMINATE','INAPPLICABLE','REVERSE')),
  reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 1 AND 2000),
  before_id uuid REFERENCES deities(id),
  after_id uuid REFERENCES deities(id),
  candidate uuid REFERENCES deities(id),
  revision bigint NOT NULL,
  clue text,
  reverses uuid,
  decided_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(actor,request_id), UNIQUE(work_id,seq), UNIQUE(work_id,id),
  FOREIGN KEY (work_id,reverses) REFERENCES sangati_decisions(work_id,id),
  CHECK ((action='REVERSE') = (reverses IS NOT NULL)),
  CHECK (action <> 'CLEAR' OR after_id IS NULL),
  CHECK (action NOT IN ('ADD','REPLACE','VERIFY') OR after_id IS NOT NULL),
  CHECK (action <> 'PROPOSE' OR candidate IS NOT NULL),
  CHECK (action <> 'REJECT' OR clue IS NOT NULL)
);
-- Historical anchors intentionally outlive deletion/recreation of lyric rows.
CREATE TABLE sangati_evidence (
  decision_id uuid PRIMARY KEY REFERENCES sangati_decisions(id),
  anchor text NOT NULL,
  fingerprint text NOT NULL,
  locator text NOT NULL CHECK (length(trim(locator)) BETWEEN 1 AND 500),
  excerpt text NOT NULL CHECK (length(trim(excerpt)) BETWEEN 1 AND 2000)
);
CREATE VIEW sangati_anchors AS
SELECT v.krithi_id work_id, 'lyric:'||l.id anchor,
  md5(jsonb_build_array(v.id,s.id,v.script,s.section_type,s.order_index,l.text,l.updated_at)::text) fingerprint,
  s.section_type::text||' · '||v.script::text||' · '||s.order_index label, l.text content,
  NULL::text url, s.order_index position
FROM krithi_lyric_sections l JOIN krithi_lyric_variants v ON v.id=l.lyric_variant_id
JOIN krithi_sections s ON s.id=l.section_id AND s.krithi_id=v.krithi_id
UNION ALL
SELECT krithi_id, 'source:'||id, md5(jsonb_build_array(source_url,checksum,page_range,extracted_at)::text),
  source_format||coalesce(' · '||page_range,''), NULL, source_url, -1
FROM krithi_source_evidence;

CREATE VIEW sangati_review AS
SELECT k.id work_id,
  coalesce(last.seq,0) seq, last.action outcome,
  CASE WHEN d.revision IS DISTINCT FROM k.deity_revision AND d.id IS NOT NULL THEN 'STALE'
       WHEN d.action='DISPUTE' THEN 'DISPUTED'
       WHEN e.anchor IS NOT NULL THEN CASE WHEN a.fingerprint=e.fingerprint THEN 'VERIFIED' ELSE 'STALE' END
       WHEN k.deity_id IS NULL THEN 'MISSING' ELSE 'RECORDED' END status
FROM krithis k
LEFT JOIN LATERAL (SELECT seq,action FROM sangati_decisions WHERE work_id=k.id ORDER BY seq DESC LIMIT 1) last ON true
LEFT JOIN LATERAL (SELECT id,revision,action FROM sangati_decisions WHERE work_id=k.id
  AND action IN ('ADD','REPLACE','VERIFY','DISPUTE','CLEAR','REVERSE') ORDER BY seq DESC LIMIT 1) d ON true
LEFT JOIN sangati_evidence e ON e.decision_id=d.id
LEFT JOIN sangati_anchors a ON a.work_id=k.id AND a.anchor=e.anchor;
