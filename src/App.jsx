import { useState, useEffect, useMemo } from 'react'
import {
  C, GC, GROUPS, ACCOUNT_DEFS, LIABILITY_DEFS, MILESTONES,
  fmt, fmtK, fmtD, fmtM, calcSnap
} from './lib/constants.js'
import { seedIfEmpty, fetchSnapshots, subscribeToSnapshots } from './lib/db.js'
import { Spark, StackedBars } from './components/Charts.jsx'
import { MortgageModal } from './components/MortgageModal.jsx'
import { QuickUpdateModal } from './components/QuickUpdate.jsx'
import { SnapshotModal } from './components/SnapshotModal.jsx'

const sty = {
  page: { background: C.bg, minHeight: '100vh', fontFamily: "'Segoe UI',sans-serif", color: C.text, padding: 'env(safe-area-inset-top, 24px) 18px 24px' },
  mxW: { maxWidth: 1060, margin: '0 auto' },
  card: { background: C.surf, border: `1px solid ${C.border}`, borderRadius: 10, padding: 20, marginBottom: 16 },
  h1: { fontFamily: 'Georgia,serif', fontSize: 36, background: `linear-gradient(135deg,${C.accent},${C.blue})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', marginBottom: 4 },
  sub: { fontSize: 10, color: C.muted, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'monospace', marginBottom: 22 },
  cT: { fontFamily: 'monospace', fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: C.muted, marginBottom: 14 },
  hero: { background: 'linear-gradient(135deg,#0b1e30,#081525)', border: `1px solid ${C.border}`, borderTop: `2px solid ${C.accent}`, borderRadius: 12, padding: 28, marginBottom: 16 },
  hAmt: { fontFamily: 'Georgia,serif', fontSize: 50, color: C.accent, lineHeight: 1, marginBottom: 8 },
  btn: { background: C.accent, color: C.bg, border: 'none', padding: '9px 18px', borderRadius: 7, fontWeight: 700, fontSize: 13, cursor: 'pointer' },
  btnG: { background: 'transparent', border: `1px solid ${C.border}`, color: C.dim, padding: '8px 14px', borderRadius: 7, fontSize: 12, cursor: 'pointer' },
  tab: a => ({ padding: '7px 15px', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 12, background: a ? C.accent : 'transparent', color: a ? C.bg : C.muted, transition: 'all 0.15s' }),
  aRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 8px', borderBottom: `1px solid ${C.border}22`, borderRadius: 4, cursor: 'pointer' },
  g3: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 },
  g4: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12, marginBottom: 16 },
  pill: c => ({ display: 'inline-flex', alignItems: 'center', gap: 4, background: `${c}18`, border: `1px solid ${c}44`, borderRadius: 20, padding: '2px 9px', fontSize: 10, fontFamily: 'monospace', color: c }),
}

function AccountDrilldown({ acct, snaps, onClose, onMortgageClick }) {
  const isHomeEquity = acct.id === 'home_equity'
  const history = snaps.map((s, i) => {
    const v = s[acct.id] || 0, pv = i > 0 ? snaps[i - 1][acct.id] || 0 : null
    return { ...s, val: v, diff: pv !== null ? v - pv : null }
  })
  const vals = history.map(h => h.val)
  const ath = Math.max(...vals.filter(v => v > 0), 0)
  const athSnap = history.find(h => h.val === ath)
  const current = vals[vals.length - 1] || 0
  const labels = snaps.map(s => fmtM(s.date))
  const latest = snaps[snaps.length - 1]

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.87)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: C.surf, border: `1px solid ${C.border}`, borderTop: `2px solid ${acct.color}`, borderRadius: 12, padding: 28, width: '100%', maxWidth: 540, maxHeight: '92vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: acct.color }} />
              <div style={{ fontFamily: 'Georgia,serif', fontSize: 21 }}>{acct.label}</div>
            </div>
            <div style={{ fontSize: 11, color: C.muted, fontFamily: 'monospace' }}>{acct.desc}</div>
          </div>
          <button style={sty.btnG} onClick={onClose}>✕</button>
        </div>

        {isHomeEquity && latest && (
          <div style={{ background: C.surf2, border: `1px solid ${C.border}`, borderRadius: 8, padding: 14, marginBottom: 14 }}>
            <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.12em' }}>Property breakdown (latest)</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 12 }}>
              {[
                { l: 'Gross Value', v: '~$1.567M+', c: C.green, note: 'Apr 2021 purchase' },
                { l: 'Mortgage Owing', v: fmt(latest.mortgage_info), c: C.red, note: '~payoff 2046' },
                { l: 'Your Equity', v: fmt(current), c: C.accent, note: 'tracked value' },
              ].map(({ l, v, c, note }) => (
                <div key={l}>
                  <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace' }}>{l}</div>
                  <div style={{ fontFamily: 'Georgia,serif', fontSize: 16, color: c, margin: '3px 0' }}>{v}</div>
                  <div style={{ fontSize: 9, color: C.muted, fontFamily: 'monospace' }}>{note}</div>
                </div>
              ))}
            </div>
            <button style={{ ...sty.btn, fontSize: 12, background: C.red, width: '100%' }} onClick={onMortgageClick}>
              View Full Mortgage Schedule →
            </button>
          </div>
        )}

        <div style={sty.g3}>
          {[{ l: 'Current', v: fmt(current), c: acct.color }, { l: 'All-Time High', v: fmt(ath), c: C.gold }, { l: 'ATH Date', v: athSnap ? fmtD(athSnap.date) : '—', c: C.dim }].map(({ l, v, c }) => (
            <div key={l} style={{ background: C.surf2, border: `1px solid ${C.border}`, borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', marginBottom: 4 }}>{l}</div>
              <div style={{ fontFamily: 'Georgia,serif', fontSize: 16, color: c }}>{v}</div>
            </div>
          ))}
        </div>

        <div style={{ margin: '14px 0 4px', background: C.surf2, borderRadius: 8, padding: '12px 6px 6px' }}>
          <Spark data={vals} color={acct.color} h={110} labels={labels} />
        </div>

        <div style={{ marginTop: 14 }}>
          <div style={sty.cT}>History</div>
          <div style={{ maxHeight: 260, overflowY: 'auto' }}>
            {[...history].reverse().map((h, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 4px', borderBottom: `1px solid ${C.border}` }}>
                <div>
                  <div style={{ fontSize: 12, color: C.dim }}>{fmtD(h.date)}</div>
                  {isHomeEquity && h.mortgage_info > 0 && <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace' }}>Mortgage: {fmt(h.mortgage_info)}</div>}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontFamily: 'monospace', fontSize: 13 }}>{h.val > 0 ? fmt(h.val) : '—'}</div>
                  {h.diff !== null && h.val > 0 && <div style={{ fontFamily: 'monospace', fontSize: 11, color: h.diff >= 0 ? C.green : C.red }}>{h.diff >= 0 ? '+' : '−'}{fmtK(Math.abs(h.diff))}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const [snaps, setSnaps] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('overview')
  const [cMode, setCMode] = useState('total')
  const [modal, setModal] = useState(null) // null | 'snapshot' | 'quickupdate' | 'mortgage'
  const [drillAcct, setDrillAcct] = useState(null)
  const [projRate, setProjRate] = useState(7)
  const [projSave, setProjSave] = useState(5000)
  const [projTarget, setProjTarget] = useState(3000000)

  useEffect(() => {
    async function init() {
      await seedIfEmpty()
      const data = await fetchSnapshots()
      setSnaps(data)
      setLoading(false)
    }
    init()

    // Real-time subscription
    const channel = subscribeToSnapshots(async () => {
      const data = await fetchSnapshots()
      setSnaps(data)
    })
    return () => channel.unsubscribe()
  }, [])

  const latest = snaps[snaps.length - 1]
  const prev = snaps.length > 1 ? snaps[snaps.length - 2] : null
  const allNW = snaps.map(s => s._nw)
  const ath = allNW.length ? Math.max(...allNW) : 0
  const isATH = latest && latest._nw >= ath
  const nwLabels = snaps.map(s => fmtM(s.date))

  const groupTotals = useMemo(() => {
    if (!latest) return {}
    return Object.fromEntries(GROUPS.map(g => {
      const a = ACCOUNT_DEFS.filter(x => x.group === g.id).reduce((t, x) => t + (latest[x.id] || 0), 0)
      const l = LIABILITY_DEFS.filter(x => x.group === g.id).reduce((t, x) => t + (latest[x.id] || 0), 0)
      return [g.id, a - l]
    }))
  }, [latest])

  const proj = m => {
    if (!latest) return 0
    const r = projRate / 100 / 12; let v = latest._nw
    for (let i = 0; i < m; i++) v = v * (1 + r) + projSave
    return v
  }
  const reach = useMemo(() => {
    if (!latest) return null
    const r = projRate / 100 / 12; let v = latest._nw, m = 0
    while (v < projTarget && m < 600) { v = v * (1 + r) + projSave; m++ }
    if (m >= 600) return null
    const d = new Date(); d.setMonth(d.getMonth() + m)
    return { yr: Math.floor(m / 12), mo: m % 12, date: d.toLocaleDateString('en-CA', { month: 'long', year: 'numeric' }) }
  }, [latest, projRate, projSave, projTarget])

  if (loading) return (
    <div style={{ ...sty.page, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontFamily: 'Georgia,serif', fontSize: 24, color: C.accent, marginBottom: 12 }}>Loading…</div>
        <div style={{ fontSize: 11, color: C.muted, fontFamily: 'monospace' }}>Connecting to database</div>
      </div>
    </div>
  )

  return (
    <div style={sty.page}>
      <div style={sty.mxW}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
          <div>
            <div style={sty.h1}>Net Worth</div>
            <div style={sty.sub}>Personal Wealth Dashboard · CAD</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button style={{ ...sty.btnG, fontSize: 13 }} onClick={() => setModal('quickupdate')}>⚡ Update</button>
            <button style={sty.btn} onClick={() => setModal('snapshot')}>+ Snapshot</button>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 18, background: C.surf, padding: 4, borderRadius: 8, width: 'fit-content', border: `1px solid ${C.border}`, overflowX: 'auto' }}>
          {['overview', 'accounts', 'milestones', 'projections', 'history'].map(t => (
            <button key={t} style={sty.tab(tab === t)} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
          ))}
        </div>

        {/* Hero */}
        <div style={sty.hero}>
          <div style={{ fontFamily: 'monospace', fontSize: 10, letterSpacing: '0.25em', textTransform: 'uppercase', color: C.muted, marginBottom: 5 }}>Total Net Worth</div>
          <div style={sty.hAmt}>{latest ? fmt(latest._nw) : '$0'}</div>
          {isATH && <div style={{ ...sty.pill(C.accent), marginBottom: 10 }}><span style={{ width: 6, height: 6, borderRadius: '50%', background: C.accent, display: 'inline-block' }} />All-Time High</div>}
          <div style={{ display: 'flex', gap: 26, flexWrap: 'wrap', marginTop: 4 }}>
            {[
              { l: 'Total Assets', v: latest ? fmt(latest._assets) : '—', c: C.dim },
              { l: 'Last Updated', v: latest ? fmtD(latest.date) : '—', c: C.dim },
              { l: 'Since Jan 2022', v: latest && snaps.length > 1 ? '+' + fmtK(latest._nw - snaps[0]._nw) : '—', c: C.green },
              ...(prev ? [{ l: 'vs Last Entry', v: (latest._nw - prev._nw >= 0 ? '+' : '−') + fmt(Math.abs(latest._nw - prev._nw)), c: latest._nw >= prev._nw ? C.green : C.red }] : []),
            ].map(({ l, v, c }) => (
              <div key={l}><div style={{ fontSize: 10, color: C.muted, marginBottom: 2 }}>{l}</div><div style={{ fontFamily: 'monospace', fontSize: 13, color: c }}>{v}</div></div>
            ))}
          </div>
        </div>

        {/* ── OVERVIEW ── */}
        {tab === 'overview' && <>
          <div style={sty.g4}>
            {GROUPS.map(g => {
              const val = groupTotals[g.id] || 0
              const pct = latest && latest._assets > 0 ? val / latest._assets * 100 : 0
              return (
                <div key={g.id} style={{ ...sty.card, marginBottom: 0, borderTop: `2px solid ${GC[g.id]}` }}>
                  <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', marginBottom: g.note ? 2 : 6 }}>{g.icon} {g.label}</div>
                  {g.note && <div style={{ fontSize: 9, color: C.gold, fontFamily: 'monospace', marginBottom: 5 }}>{g.note}</div>}
                  <div style={{ fontFamily: 'Georgia,serif', fontSize: 20, color: GC[g.id], marginBottom: 6 }}>{fmtK(val)}</div>
                  <div style={{ height: 4, background: C.surf2, borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', background: GC[g.id], borderRadius: 2 }} />
                  </div>
                  <div style={{ fontSize: 9, color: C.muted, fontFamily: 'monospace', marginTop: 4 }}>{pct.toFixed(1)}% of assets</div>
                </div>
              )
            })}
          </div>

          <div style={sty.card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={sty.cT}>Net Worth History</div>
              <div style={{ display: 'flex', gap: 5 }}>
                <button style={sty.tab(cMode === 'total')} onClick={() => setCMode('total')}>Total</button>
                <button style={sty.tab(cMode === 'stacked')} onClick={() => setCMode('stacked')}>By Group</button>
              </div>
            </div>
            {cMode === 'total' ? <Spark data={allNW} h={180} labels={nwLabels} /> : <StackedBars snaps={snaps} />}
            {cMode === 'stacked' && <div style={{ display: 'flex', gap: 14, marginTop: 8, flexWrap: 'wrap' }}>
              {GROUPS.map(g => <div key={g.id} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <div style={{ width: 8, height: 8, borderRadius: 2, background: GC[g.id] }} />
                <span style={{ fontSize: 10, color: C.dim, fontFamily: 'monospace' }}>{g.label}</span>
              </div>)}
            </div>}
          </div>

          <div style={sty.card}>
            <div style={sty.cT}>All-Time Highs</div>
            <div style={sty.g3}>
              {[
                { l: 'Peak Net Worth', v: fmtK(ath), c: C.accent, sub: snaps.find(s => s._nw === ath) ? fmtD(snaps.find(s => s._nw === ath).date) : '' },
                { l: 'Peak Assets', v: fmtK(Math.max(...snaps.map(s => s._assets), 0)), c: C.blue, sub: '' },
                { l: 'vs ATH', v: isATH ? 'AT HIGH ✓' : fmtK(latest ? latest._nw - ath : 0), c: isATH ? C.accent : C.red, sub: '' },
              ].map(({ l, v, c, sub }) => (
                <div key={l} style={{ background: C.surf2, border: `1px solid ${C.border}`, borderRadius: 8, padding: 12 }}>
                  <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', marginBottom: 5 }}>{l}</div>
                  <div style={{ fontFamily: 'Georgia,serif', fontSize: 19, color: c }}>{v}</div>
                  {sub && <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', marginTop: 3 }}>{sub}</div>}
                </div>
              ))}
            </div>
          </div>
        </>}

        {/* ── ACCOUNTS ── */}
        {tab === 'accounts' && GROUPS.map(g => {
          const accts = ACCOUNT_DEFS.filter(a => a.group === g.id)
          const gVal = groupTotals[g.id] || 0
          return (
            <div key={g.id} style={sty.card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontFamily: 'monospace', fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: GC[g.id] }}>{g.icon} {g.label}</span>
                  {g.note && <span style={sty.pill(C.gold)}>{g.note}</span>}
                </div>
                <span style={{ fontFamily: 'Georgia,serif', fontSize: 17, color: GC[g.id] }}>{fmtK(gVal)}</span>
              </div>
              {accts.map(a => {
                const val = latest ? latest[a.id] || 0 : 0
                const pv = prev ? prev[a.id] || 0 : null
                const diff = pv !== null ? val - pv : null
                const histA = snaps.map(s => s[a.id] || 0)
                const acthA = Math.max(...histA, 0)
                return (
                  <div key={a.id} style={sty.aRow} onClick={() => setDrillAcct(a)}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: a.color, flexShrink: 0 }} />
                      <div>
                        <div style={{ fontSize: 13, color: C.dim }}>{a.label}</div>
                        <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace' }}>{a.desc}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      {diff !== null && val > 0 && <div style={{ fontFamily: 'monospace', fontSize: 11, color: diff >= 0 ? C.green : C.red }}>{diff >= 0 ? '+' : '−'}{fmtK(Math.abs(diff))}</div>}
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontFamily: 'monospace', fontSize: 13 }}>{val > 0 ? fmt(val) : '—'}</div>
                        {val > 0 && (val >= acthA ? <div style={{ fontSize: 9, color: C.accent, fontFamily: 'monospace' }}>ATH ✓</div> : <div style={{ fontSize: 9, color: C.muted, fontFamily: 'monospace' }}>ATH {fmtK(acthA)}</div>)}
                      </div>
                      <div style={{ fontSize: 12, color: C.muted }}>›</div>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}

        {/* ── MILESTONES ── */}
        {tab === 'milestones' && (
          <div style={sty.card}>
            <div style={sty.cT}>Wealth Milestones</div>
            {!latest ? <div style={{ color: C.muted, textAlign: 'center', padding: 20, fontSize: 12 }}>No data</div>
              : MILESTONES.map(m => {
                const pct = Math.min(100, latest._nw / m * 100)
                const ok = latest._nw >= m
                const achSnap = snaps.find(s => s._nw >= m)
                const col = ok ? C.accent : C.blue
                return (
                  <div key={m} style={{ marginBottom: 22 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                      <span style={{ fontSize: 13, color: ok ? C.accent : C.dim }}>{ok ? '✓ ' : ''}{fmt(m)}</span>
                      <span style={{ fontFamily: 'monospace', fontSize: 12, color: col }}>{pct.toFixed(1)}%</span>
                    </div>
                    <div style={{ height: 7, background: C.surf2, borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: `linear-gradient(90deg,${col},${ok ? C.green : C.blue})`, borderRadius: 4 }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                      <span style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace' }}>{ok ? `Reached ${fmtD(achSnap.date)}` : `${fmtK(m - latest._nw)} to go`}</span>
                      <span style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace' }}>{fmtK(m)}</span>
                    </div>
                  </div>
                )
              })}
          </div>
        )}

        {/* ── PROJECTIONS ── */}
        {tab === 'projections' && (
          <div style={sty.card}>
            <div style={sty.cT}>Growth Projections</div>
            <div style={{ display: 'flex', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
              {[{ l: 'Annual Return (%)', v: projRate, set: setProjRate, step: 0.5 }, { l: 'Monthly Savings ($)', v: projSave, set: setProjSave, step: 500 }, { l: 'Target ($)', v: projTarget, set: setProjTarget, step: 100000 }].map(({ l, v, set, step }) => (
                <div key={l} style={{ flex: 1, minWidth: 130 }}>
                  <label style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.12em', display: 'block', marginBottom: 3 }}>{l}</label>
                  <input style={{ width: '100%', background: C.surf2, border: `1px solid ${C.border}`, borderRadius: 6, color: C.text, padding: '8px 11px', fontFamily: 'monospace', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} type="number" value={v} step={step} onChange={e => set(parseFloat(e.target.value) || 0)} />
                </div>
              ))}
            </div>
            <div style={sty.g3}>
              {[[5, 60], [10, 120], [20, 240]].map(([yr, mo]) => (
                <div key={yr} style={{ background: C.surf2, border: `1px solid ${C.border}`, borderRadius: 8, padding: 14, textAlign: 'center' }}>
                  <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', marginBottom: 5 }}>{yr} Years</div>
                  <div style={{ fontFamily: 'Georgia,serif', fontSize: 21, color: C.blue }}>{fmtK(proj(mo))}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16, background: C.surf2, borderRadius: 8, padding: 14, fontSize: 13, color: C.dim, lineHeight: 1.8 }}>
              {!latest ? 'Loading data…' : reach
                ? <>At <b style={{ color: C.accent }}>{projRate}% annual return</b> and <b style={{ color: C.accent }}>${projSave.toLocaleString()}/mo</b> saved, you'll reach <b style={{ color: C.accent }}>{fmtK(projTarget)}</b> in <b style={{ color: C.text }}>{reach.yr}y {reach.mo}mo</b> — around <b style={{ color: C.text }}>{reach.date}</b>.</>
                : `Target of ${fmtK(projTarget)} not reachable within 50 years at these settings.`}
            </div>
          </div>
        )}

        {/* ── HISTORY ── */}
        {tab === 'history' && (
          <div style={sty.card}>
            <div style={sty.cT}>Snapshot Log — {snaps.length} entries</div>
            <div style={{ maxHeight: 600, overflowY: 'auto' }}>
              {[...snaps].reverse().map((snap, i, arr) => {
                const p2 = arr[i + 1]
                const diff = p2 ? snap._nw - p2._nw : null
                return (
                  <div key={snap.date + i} style={{ padding: '11px 6px', borderBottom: `1px solid ${C.border}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ fontSize: 14, color: C.dim }}>{fmtD(snap.date)}{snap.note ? ` · ${snap.note}` : ''}</div>
                        <div style={{ display: 'flex', gap: 10, marginTop: 5, flexWrap: 'wrap' }}>
                          {GROUPS.map(g => {
                            const val = ACCOUNT_DEFS.filter(a => a.group === g.id).reduce((t, a) => t + (snap[a.id] || 0), 0) - LIABILITY_DEFS.filter(a => a.group === g.id).reduce((t, a) => t + (snap[a.id] || 0), 0)
                            return val > 0 ? <span key={g.id} style={{ fontSize: 10, fontFamily: 'monospace', color: GC[g.id] }}>{g.icon}{fmtK(val)}</span> : null
                          })}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontFamily: 'monospace', fontSize: 15 }}>{fmt(snap._nw)}</div>
                        {diff !== null && <div style={{ fontFamily: 'monospace', fontSize: 12, color: diff >= 0 ? C.green : C.red }}>{diff >= 0 ? '+' : '−'}{fmtK(Math.abs(diff))}</div>}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

      </div>

      {/* Modals */}
      {modal === 'snapshot' && <SnapshotModal onSaved={snap => setSnaps(p => { const filtered = p.filter(s => s.date !== snap.date); return [...filtered, snap].sort((a, b) => a.date.localeCompare(b.date)) })} onClose={() => setModal(null)} />}
      {modal === 'quickupdate' && <QuickUpdateModal latestSnap={latest} onClose={() => setModal(null)} onUpdated={snap => setSnaps(p => { const filtered = p.filter(s => s.date !== snap.date); return [...filtered, snap].sort((a, b) => a.date.localeCompare(b.date)) })} />}
      {modal === 'mortgage' && <MortgageModal latestSnap={latest} snaps={snaps} onClose={() => setModal(null)} />}
      {drillAcct && <AccountDrilldown acct={drillAcct} snaps={snaps} onClose={() => setDrillAcct(null)} onMortgageClick={() => { setDrillAcct(null); setModal('mortgage') }} />}
    </div>
  )
}
