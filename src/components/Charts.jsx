import { C, GC, GROUPS, ACCOUNT_DEFS, LIABILITY_DEFS, fmtK, fmtM } from '../lib/constants.js'

export function Spark({ data, color = C.accent, h = 140, labels }) {
  if (!data || data.length < 2) return (
    <div style={{ height: h, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.muted, fontSize: 12, fontFamily: 'monospace' }}>
      Add more snapshots to see chart
    </div>
  )
  const W = 800, pad = 8, H = h
  const min = Math.min(...data), max = Math.max(...data), range = max - min || 1
  const px = (v, i) => [(i / (data.length - 1)) * (W - pad * 2) + pad, (H - pad - 14) - ((v - min) / range) * (H - pad * 2 - 14)]
  const pts = data.map(px)
  const poly = pts.map(p => p.join(',')).join(' ')
  const area = `${pts[0][0]},${H - pad} ${poly} ${pts[pts.length - 1][0]},${H - pad}`
  const gid = `sg${color.replace(/[^a-z0-9]/gi, '')}x`
  const step = Math.max(1, Math.floor(data.length / 6))
  const ticks = data.map((_, i) => i).filter(i => i === 0 || i === data.length - 1 || i % step === 0)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: H }} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${gid})`} />
      <polyline points={poly} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={data.length > 30 ? 2 : 3} fill={color} />)}
      {labels && ticks.map(i => (
        <text key={i} x={pts[i][0]} y={H - 2} textAnchor="middle" fontSize="9" fill={C.muted} fontFamily="monospace">{labels[i]}</text>
      ))}
    </svg>
  )
}

export function StackedBars({ snaps }) {
  if (!snaps || snaps.length < 1) return null
  const W = 800, H = 175, PAD = 8
  const maxNW = Math.max(...snaps.map(s => s._nw))
  const minNW = Math.min(0, ...snaps.map(s => s._nw))
  const range = maxNW - minNW || 1
  const bw = Math.max(4, (W - PAD * 2) / snaps.length - 2)
  const zeroY = H - PAD - 14 - ((0 - minNW) / range) * (H - PAD * 2 - 14)
  const step = Math.max(1, Math.floor(snaps.length / 6))
  const ticks = snaps.map((_, i) => i).filter(i => i === 0 || i === snaps.length - 1 || i % step === 0)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: H }} preserveAspectRatio="none">
      {snaps.map((s, i) => {
        const x = PAD + i * ((W - PAD * 2) / snaps.length) + 1
        let yPos = zeroY
        return GROUPS.map(g => {
          const val = ACCOUNT_DEFS.filter(a => a.group === g.id).reduce((t, a) => t + (s[a.id] || 0), 0)
            - LIABILITY_DEFS.filter(a => a.group === g.id).reduce((t, a) => t + (s[a.id] || 0), 0)
          const bh = Math.abs(val / range * (H - PAD * 2 - 14))
          if (val >= 0) { const by = yPos - bh; yPos = by; return <rect key={g.id} x={x} y={by} width={bw} height={bh} fill={GC[g.id]} opacity={0.82} rx={1} /> }
          return null
        })
      })}
      <line x1={PAD} y1={zeroY} x2={W - PAD} y2={zeroY} stroke={C.muted} strokeWidth={0.5} strokeDasharray="4,3" />
      {ticks.map(i => {
        const x = PAD + i * ((W - PAD * 2) / snaps.length) + bw / 2
        return <text key={i} x={x} y={H - 2} textAnchor="middle" fontSize="9" fill={C.muted} fontFamily="monospace">{fmtM(snaps[i].date)}</text>
      })}
    </svg>
  )
}
