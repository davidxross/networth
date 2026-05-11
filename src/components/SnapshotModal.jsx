import { useState } from 'react'
import { ACCOUNT_DEFS, LIABILITY_DEFS, C, fmt } from '../lib/constants.js'
import { upsertSnapshot } from '../lib/db.js'

const EMPTY = () => ({
  date: new Date().toISOString().slice(0, 10), note: '',
  ...Object.fromEntries([...ACCOUNT_DEFS, ...LIABILITY_DEFS].map(a => [a.id, '']))
})

const sty = {
  over: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.87)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  mod: { background: C.surf, border: `1px solid ${C.border}`, borderTop: `2px solid ${C.accent}`, borderRadius: 12, padding: 28, width: '100%', maxWidth: 580, maxHeight: '92vh', overflowY: 'auto' },
  inp: { width: '100%', background: C.surf2, border: `1px solid ${C.border}`, borderRadius: 6, color: C.text, padding: '8px 11px', fontFamily: 'monospace', fontSize: 13, outline: 'none', boxSizing: 'border-box' },
  lbl: { fontSize: 10, color: C.muted, fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.12em', display: 'block', marginBottom: 3 },
  btn: { background: C.accent, color: C.bg, border: 'none', padding: '9px 18px', borderRadius: 7, fontWeight: 700, fontSize: 13, cursor: 'pointer' },
  btnG: { background: 'transparent', border: `1px solid ${C.border}`, color: C.dim, padding: '8px 14px', borderRadius: 7, fontSize: 12, cursor: 'pointer' },
  tab: a => ({ padding: '7px 15px', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 12, background: a ? C.accent : 'transparent', color: a ? C.bg : C.muted }),
}

// Parse a pasted row of tab-separated values from Excel/spreadsheet
// Expected order matches Financials sheet: date, total, cash, crypto, investments, tfsa, shareworks, resp, rrsp, ..., home
function parsePastedRow(text, setForm) {
  const cols = text.trim().split(/\t|\,/)
  if (cols.length < 8) { alert('Paste a full row from your spreadsheet (tab or comma separated)'); return }
  const clean = v => parseFloat(String(v).replace(/[$,\s]/g, '')) || 0
  try {
    // Try to detect date in col 0 or 1
    let dateStr = ''
    for (let i = 0; i < 3; i++) {
      const d = new Date(cols[i])
      if (!isNaN(d)) { dateStr = d.toISOString().slice(0, 10); break }
    }
    // Map to our fields — user can also manually adjust
    setForm(p => ({
      ...p,
      date: dateStr || p.date,
      rbc_bank: clean(cols[2]) || p.rbc_bank,
      crypto: clean(cols[3]) || p.crypto,
      rbc_invest: clean(cols[4]) || p.rbc_invest,
      tfsa: clean(cols[5]) || p.tfsa,
      shareworks: clean(cols[6]) || p.shareworks,
      resp: clean(cols[7]) || p.resp,
      rrsp: clean(cols[8]) || p.rrsp,
      home_equity: clean(cols[11]) || clean(cols[cols.length - 1]) || p.home_equity,
    }))
  } catch {
    alert('Could not parse pasted data. Please fill in manually.')
  }
}

export function SnapshotModal({ onSaved, onClose }) {
  const [form, setForm] = useState(EMPTY())
  const [mode, setMode] = useState('manual') // manual | paste
  const [pasteText, setPasteText] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (id, val) => setForm(p => ({ ...p, [id]: val }))

  const fv = id => parseFloat(form[id]) || 0
  const totalA = ACCOUNT_DEFS.reduce((t, a) => t + fv(a.id), 0)
  const totalL = LIABILITY_DEFS.reduce((t, a) => t + fv(a.id), 0)
  const nw = totalA - totalL

  async function save() {
    if (!form.date) { alert('Please enter a date'); return }
    setSaving(true)
    try {
      const snap = { date: form.date, note: form.note || '', mortgage_info: 0 }
      ;[...ACCOUNT_DEFS, ...LIABILITY_DEFS].forEach(a => { snap[a.id] = parseFloat(form[a.id]) || 0 })
      const saved = await upsertSnapshot(snap)
      onSaved(saved)
      onClose()
    } catch (e) {
      alert('Error saving: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={sty.over} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={sty.mod}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <div style={{ fontFamily: 'Georgia,serif', fontSize: 22 }}>New Snapshot</div>
          <button style={sty.btnG} onClick={onClose}>✕</button>
        </div>

        {/* Mode toggle */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: C.surf2, padding: 4, borderRadius: 8, width: 'fit-content' }}>
          <button style={sty.tab(mode === 'manual')} onClick={() => setMode('manual')}>Manual Entry</button>
          <button style={sty.tab(mode === 'paste')} onClick={() => setMode('paste')}>Paste from Spreadsheet</button>
        </div>

        {/* Paste mode */}
        {mode === 'paste' && (
          <div style={{ marginBottom: 20 }}>
            <label style={sty.lbl}>Paste a row from your Financials spreadsheet tab</label>
            <textarea
              style={{ ...sty.inp, height: 80, resize: 'vertical', fontFamily: 'monospace', fontSize: 11 }}
              placeholder="Copy a row from Excel and paste here (tab or comma separated)..."
              value={pasteText}
              onChange={e => setPasteText(e.target.value)}
            />
            <button
              style={{ ...sty.btn, marginTop: 8, fontSize: 12 }}
              onClick={() => { parsePastedRow(pasteText, setForm); setMode('manual') }}
            >
              Parse → Review & Save
            </button>
            <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', marginTop: 6 }}>
              Expected columns: Date, Total, Cash, Crypto, Investments, TFSA, Shareworks, RESP, RRSP, …, Home Equity
            </div>
          </div>
        )}

        {/* Manual / review form */}
        {mode === 'manual' && <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
            <div><label style={sty.lbl}>Date</label><input style={sty.inp} type="date" value={form.date} onChange={e => set('date', e.target.value)} /></div>
            <div><label style={sty.lbl}>Note</label><input style={sty.inp} type="text" placeholder="optional" value={form.note} onChange={e => set('note', e.target.value)} /></div>
          </div>

          {[
            { label: '💧 Liquid Assets', color: '#3b8bff', ids: ['rbc_bank', 'rbc_invest', 'ds_invest', 'crypto'] },
            { label: '🏛 Registered', color: '#9b6dff', ids: ['rrsp', 'tfsa', 'resp', 'db_pension'] },
            { label: '🔒 Shareworks', color: '#f5a623', ids: ['shareworks'] },
            { label: '🏠 Real Estate — enter home equity (property value minus mortgage balance)', color: '#34d399', ids: ['home_equity'] },
            { label: 'Other Debt', color: '#ff6b8a', ids: ['other_debt'] },
          ].map(({ label, color, ids }) => (
            <div key={label} style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 10, color, fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8, paddingBottom: 5, borderBottom: `1px solid ${color}33` }}>{label}</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {ids.map(id => {
                  const def = [...ACCOUNT_DEFS, ...LIABILITY_DEFS].find(a => a.id === id)
                  return (
                    <div key={id}>
                      <label style={sty.lbl}><span style={{ width: 6, height: 6, borderRadius: '50%', background: def?.color, display: 'inline-block', marginRight: 6 }} />{def?.label}</label>
                      <input style={sty.inp} type="number" placeholder="0" min="0" value={form[id]} onChange={e => set(id, e.target.value)} />
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </>}

        {/* Live total */}
        <div style={{ background: C.surf2, borderRadius: 8, padding: 14, textAlign: 'center', marginBottom: 18, border: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 10, color: C.muted, fontFamily: 'monospace', marginBottom: 4 }}>SNAPSHOT NET WORTH</div>
          <div style={{ fontFamily: 'Georgia,serif', fontSize: 28, color: nw >= 0 ? '#00d4aa' : '#ff4d6d' }}>{fmt(nw)}</div>
          <div style={{ display: 'flex', gap: 20, justifyContent: 'center', marginTop: 6 }}>
            <span style={{ fontSize: 11, color: '#7a9dbf', fontFamily: 'monospace' }}>Assets {fmt(totalA)}</span>
            <span style={{ fontSize: 11, color: '#ff4d6d', fontFamily: 'monospace' }}>Liabilities {fmt(totalL)}</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button style={sty.btnG} onClick={onClose}>Cancel</button>
          <button style={sty.btn} onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save Snapshot'}</button>
        </div>
      </div>
    </div>
  )
}
