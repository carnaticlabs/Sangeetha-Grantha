import { chakra, chakras, label, madhyama, schemes, type Scheme } from '../../data/melaComparison';

const positions = Array.from({ length: 72 }, (_, i) => i + 1);

// The sector is centred on twelve o'clock. Rotate copies at fixed five-degree intervals.
function sector(inner: number, outer: number, angle: number) {
    const radians = angle * Math.PI / 360;
    const x = Math.sin(radians);
    const y = -Math.cos(radians);
    return `M${-inner*x} ${inner*y} L${-outer*x} ${outer*y} A${outer} ${outer} 0 0 1 ${outer*x} ${outer*y} L${inner*x} ${inner*y} A${inner} ${inner} 0 0 0 ${-inner*x} ${inner*y} Z`;
}

interface WheelProps {
    position: number;
    scheme: Scheme;
    select: (position: number) => void;
    changeScheme: (scheme: Scheme) => void;
}

export function RagaWheel({ position, scheme, select, changeScheme }: WheelProps) {
    return <section className="rw-card rw-chart" aria-label="Mēḷakarta wheel">
        <div className="rw-flex">
            {schemes.map(s => <button key={s} aria-pressed={scheme === s} onClick={() => changeScheme(s)}>{s}</button>)}
        </div>
        <select aria-label="Family position" value={position} onChange={e => select(Number(e.target.value))}>
            {positions.map(n => <option key={n} value={n}>{n} · {label(scheme, n)} · {chakra(n)}</option>)}
        </select>
        <svg viewBox="-400 -400 800 800" aria-hidden="true">
            {positions.map(n => {
                const angle = (n - 1) * 5;
                const flip = angle > 180;
                const name = label(scheme, n);
                return <g key={n} data-position={n} transform={`rotate(${angle})`}
                    className={`rw-spoke ${n <= 36 ? 'rw-first' : 'rw-second'} ${n === position ? 'chosen' : ''}`}
                    onClick={() => select(n)}>
                    <title>{n} · {name}</title>
                    <path d={sector(183, 396, 5)} />
                    <text className="rw-full" transform={`translate(0 -272) rotate(${flip ? 90 : -90})`}
                        textLength={name.length > 17 ? 154 : undefined} lengthAdjust="spacingAndGlyphs">{name}</text>
                    <text className="rw-full" transform={`translate(0 -371) rotate(${-angle})`}>{n}</text>
                    <text className="rw-compact" transform={`translate(0 ${n % 2 ? -359 : -290}) rotate(${-angle})`}>{n}</text>
                </g>;
            })}
            {chakras.map((name, i) => {
                const angle = 12.5 + i * 30;
                return <g key={name} transform={`rotate(${angle})`} className={i < 6 ? 'rw-first' : 'rw-second'}>
                    <path d={sector(122, 182, 30)} fill="currentColor" />
                    <text className="rw-full" fill="var(--color-surface-light)" transform={`translate(0 -152) rotate(${i >= 3 && i < 9 ? 180 : 0})`}>{name}</text>
                    <path d="M0 -183V-396" transform="rotate(-15)" stroke="currentColor" strokeWidth="3" />
                </g>;
            })}
            <text y="-20" fontSize="68" fill="var(--color-ink-900)">{position}</text>
            <text y="45" fontSize="32" fill="var(--color-ink-700)">{chakra(position)}</text>
        </svg>
        <div className="rw-flex text-xs font-semibold">
            <span className="rw-first">1–36 · {madhyama(1)}</span>
            <span className="rw-second">37–72 · {madhyama(72)}</span>
        </div>
    </section>;
}
