import { useMemo, useState } from 'react'
import { buildAmortizationSchedule, getMonthlyMortgageSummary, getBalanceAtDate, MORTGAGE } from '../lib/mortgage.js'
import { C, fmt, fmtK, fmtD, fmtM } from '../lib/constants.js'
import { Spark } from './Charts.jsx'

const sty = {
  over: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.87)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  mod: { background: C.surf, border: `1px solid ${C.border}`, borderTop: `2px solid ${C.red}`, borderRadius: 12, padding: 28, width: '100%', maxWidth: 700, maxHeight: '94vh', overflowY: 'auto' },
  card: { background: C.surf2, border: `1px solid ${C.border}`, borderRadius: 8, padding: 14 },
  th: { fontFamily: 'monospace', fontSize: 10, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.1em', padding: '6px 10px', textAlign: 'right', borderBottom: `1px solid ${C.border}` },
  td: { fontFamily: 'monospace', fontSize: 12, padding: '7px 10px', textAlign: 'right', borderBottom: `1px solid ${C.border}22` },
  btnG: { background: 'transparent', border: `1px solid ${C.border}`, color: C.dim, padding: '8px 14px', borderRadius: 7, fontSize: 12, cursor: 'pointer' },
  tab: a => ({ padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 12, background: a ? C.red : 'transparent', color: a ? '#fff' : C.muted }),
}

export function MortgageModal({ latestSnap, snaps, onClose }) {
  const [view, setView] = useState('summary') // summary | schedule | history
  const [scheduleYear, setScheduleYear] = useState(new Date().getFullYear())

  const schedule = useMemo(() => buildAmortizationSchedule(), [])
  const monthly = useMemo(() => getMonthlyMortgageSummary(schedule), [schedule])

  const today = new Date().toISOString().slice(0, 10)
  const currentRow = useMemo(() => getBalanceAtDate(schedule, today), [schedule, today])
  const payoffRow = schedule[schedule.length - 1]
  const payoffYear = payoffRow.date.slice(0, 4)

  // Equity history from snapshots
  const equityHistory = snaps.map(s => s.home_equity || 0)
  const mortgageHistory = snaps.map(s => s.mortgage_info || 0)
  const snapLabels = snaps.map(s => fmtM(s.date))

  // Years available in schedule
  const years = [...new Set(schedule.map(r => r.date.slice(0, 4)))].sort()
  const scheduleForYear = schedule.filter(r => r.date.startsWith(String(scheduleYear)))

  // Annual interest paid per year
  const annualInterest = {}
  for (const row of schedule) {
    const y = row.date.slice(0, 4)
    annualInterest[y] = (annualInterest[y] || 0) + row.interest
  }

  return (
    <div style={sty.over} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={sty.mod}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
          <div>
            <div style={{ fontFamily: 'Georgia,serif', fontSize: 22, marginBottom: 4 }}>Mortgage</div>
            <div style={{ fontSize: 11, color: C.muted, fontFamily: 'monospace' }}>
              $1,567,000 purchase · Apr 2021 · 25yr amortization · biweekly payments
            </div>
          </div>
          <button style={sty.btnG} onClick={onClose}>✕</button>
        </div>

        {/* Key stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, marginBottom: 20 }}>
          {[
            { l: 'Current Balance', v: fmt(currentRow.balance), c: C.red },
            { l: 'Home Equity', v: fmt(latestSnap?.home_equity || 0), c: C.green },
            { l: 'Interest Paid (YTD)', v: fmtK(annualInterest[String(new Date().getFullYear())] || 0), c: C.gold },
            { l: 'Payoff Date', v: payoffYear, c: C.accent },
          ].map(({ l, v, c }) => (
            <div key={l} style={sty.card}>
              <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', marginBottom: 4 }}>{l}</div>
              <div style={{ fontFamily: 'Georgia,serif', fontSize: 18, color: c }}>{v}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 18, background: C.surf2, padding: 4, borderRadius: 8, width: 'fit-content' }}>
          {['summary', 'schedule', 'history'].map(t => (
            <button key={t} style={sty.tab(view === t)} onClick={() => setView(t)}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* ── SUMMARY ── */}
        {view === 'summary' && <>
          {/* Balance paydown chart */}
          <div style={{ ...sty.card, marginBottom: 16 }}>
            <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 10 }}>
              Mortgage Balance Paydown (2021 → {payoffYear})
            </div>
            <Spark data={monthly.map(r => r.balance)} color={C.red} h={130} labels={monthly.map(r => r.date.slice(0, 4))} />
          </div>

          {/* Equity build chart */}
          <div style={{ ...sty.card, marginBottom: 16 }}>
            <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 10 }}>
              Equity Growth (2021 → {payoffYear})
            </div>
            <Spark data={monthly.map(r => r.equity)} color={C.green} h={130} labels={monthly.map(r => r.date.slice(0, 4))} />
          </div>

          {/* P&I split over time — annual breakdown */}
          <div style={sty.card}>
            <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 10 }}>
              Annual Interest vs Principal
            </div>
            <div style={{ maxHeight: 220, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    {['Year', 'Interest', 'Principal', 'Total Paid', 'Balance End'].map(h => (
                      <td key={h} style={sty.th}>{h}</td>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {years.map(yr => {
                    const rows = schedule.filter(r => r.date.startsWith(yr))
                    if (!rows.length) return null
                    const interest = rows.reduce((t, r) => t + r.interest, 0)
                    const principal = rows.reduce((t, r) => t + r.principal, 0)
                    const endBal = rows[rows.length - 1].balance
                    const isPast = parseInt(yr) < new Date().getFullYear()
                    const isCurrent = yr === String(new Date().getFullYear())
                    return (
                      <tr key={yr} style={{ opacity: isPast ? 0.6 : 1 }}>
                        <td style={{ ...sty.td, textAlign: 'left', color: isCurrent ? C.accent : C.dim, fontWeight: isCurrent ? 700 : 400 }}>{yr}{isCurrent ? ' ←' : ''}</td>
                        <td style={{ ...sty.td, color: C.red }}>{fmtK(interest)}</td>
                        <td style={{ ...sty.td, color: C.green }}>{fmtK(principal)}</td>
                        <td style={{ ...sty.td, color: C.dim }}>{fmtK(interest + principal)}</td>
                        <td style={{ ...sty.td, color: C.text }}>{fmtK(endBal)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>}

        {/* ── SCHEDULE ── */}
        {view === 'schedule' && <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <button style={sty.btnG} onClick={() => setScheduleYear(y => Math.max(parseInt(years[0]), y - 1))}>←</button>
            <span style={{ fontFamily: 'monospace', fontSize: 14, color: C.text, minWidth: 50, textAlign: 'center' }}>{scheduleYear}</span>
            <button style={sty.btnG} onClick={() => setScheduleYear(y => Math.min(parseInt(years[years.length - 1]), y + 1))}>→</button>
            <span style={{ fontSize: 11, color: C.muted, fontFamily: 'monospace' }}>{scheduleForYear.length} payments</span>
          </div>
          <div style={{ ...sty.card, padding: 0, overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['Date', 'Payment', 'Principal', 'Interest', 'Balance', 'Cum. Interest'].map(h => (
                    <td key={h} style={sty.th}>{h}</td>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scheduleForYear.map((row, i) => {
                  const isPast = row.date < today
                  return (
                    <tr key={i} style={{ opacity: isPast ? 0.55 : 1, background: row.date === currentRow.date ? `${C.accent}11` : 'transparent' }}>
                      <td style={{ ...sty.td, textAlign: 'left', color: C.dim, fontFamily: 'monospace', fontSize: 11 }}>{row.date}</td>
                      <td style={{ ...sty.td, color: C.text }}>${row.payment.toLocaleString('en-CA', { minimumFractionDigits: 2 })}</td>
                      <td style={{ ...sty.td, color: C.green }}>${row.principal.toLocaleString('en-CA', { minimumFractionDigits: 2 })}</td>
                      <td style={{ ...sty.td, color: C.red }}>${row.interest.toLocaleString('en-CA', { minimumFractionDigits: 2 })}</td>
                      <td style={{ ...sty.td, color: C.text }}>${Math.round(row.balance).toLocaleString('en-CA')}</td>
                      <td style={{ ...sty.td, color: C.muted }}>{fmtK(row.cumInterest)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>}

        {/* ── HISTORY (from your actual snapshots) ── */}
        {view === 'history' && <>
          <div style={{ ...sty.card, marginBottom: 16 }}>
            <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 10 }}>
              Mortgage Balance History (from snapshots)
            </div>
            <Spark data={mortgageHistory} color={C.red} h={120} labels={snapLabels} />
          </div>
          <div style={{ ...sty.card, marginBottom: 16 }}>
            <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 10 }}>
              Home Equity History (from snapshots)
            </div>
            <Spark data={equityHistory} color={C.green} h={120} labels={snapLabels} />
          </div>
          <div style={sty.card}>
            <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 10 }}>Snapshot Log</div>
            <div style={{ maxHeight: 280, overflowY: 'auto' }}>
              {[...snaps].reverse().map((s, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 4px', borderBottom: `1px solid ${C.border}` }}>
                  <span style={{ fontSize: 12, color: C.dim }}>{fmtD(s.date)}</span>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: 'monospace', fontSize: 12, color: C.red }}>Balance: {fmt(s.mortgage_info)}</div>
                    <div style={{ fontFamily: 'monospace', fontSize: 11, color: C.green }}>Equity: {fmt(s.home_equity)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>}

      </div>
    </div>
  )
}
