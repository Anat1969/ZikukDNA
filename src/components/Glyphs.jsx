import { GENES } from '../lib/genes.js'

export function StepGlyph({ kind }) {
  // Small line illustrations: 0 distillation (one strand and its six genes), 1 hybrid (two strands
  // crossing), 2 mutation (one displaced gene), 3 genome (the whole helix, each gene at its strength).
  const strand = (dx, color, flip = 1) => (
    <path d={`M${20 + dx} 8 C ${60 + dx} ${28 * flip + 20}, ${-20 + dx} ${60}, ${20 + dx} 92`} stroke={color} strokeWidth="2.5" fill="none" strokeLinecap="round" />
  )
  return (
    <svg viewBox="0 0 120 100" className="step-glyph" aria-hidden="true">
      <defs>
        <linearGradient id={`sg-${kind}`} x1="0" x2="1"><stop offset="0" stopColor="#f1ede6" /><stop offset="1" stopColor="#8e99a6" /></linearGradient>
      </defs>
      {kind === 0 && <>{strand(40, `url(#sg-${kind})`)}{GENES.map((g, i) => <line key={g.key} x1={44} x2={76} y1={16 + i * 13} y2={16 + i * 13} stroke={g.color} strokeWidth="3" strokeLinecap="round" opacity={0.5 + i * 0.08} />)}</>}
      {kind === 1 && <>{strand(20, '#c98a5a')}{strand(60, '#8fa3c4', -1)}<circle cx="60" cy="50" r="7" fill="#e3c26f" /></>}
      {kind === 3 && <>{strand(26, '#f1ede6')}{strand(54, '#8e99a6', -1)}{GENES.map((g, i) => <line key={g.key} x1={34} x2={86} y1={16 + i * 13} y2={16 + i * 13} stroke={g.color} strokeWidth={2 + (i % 3)} strokeLinecap="round" />)}</>}
      {kind === 2 && <>{strand(40, `url(#sg-${kind})`)}{GENES.map((g, i) => <line key={g.key} x1={i === 3 ? 30 : 44} x2={i === 3 ? 96 : 76} y1={16 + i * 13} y2={16 + i * 13} stroke={g.color} strokeWidth={i === 3 ? 5 : 3} strokeLinecap="round" opacity={i === 3 ? 1 : 0.45} />)}</>}
    </svg>
  )
}
