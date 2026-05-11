import { useState } from 'react'
import { ACCOUNT_DEFS, LIABILITY_DEFS, C, fmt } from '../lib/constants.js'
import { updateAccountValue } from '../lib/db.js'

const sty = {
  over: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.87)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  mod: { background: C.surf, border: `1px solid ${C.border}`, borderTop: `2px solid ${C.accent}`, borderRadius: 12, padding: 28, width: '100%', maxWidth: 480, maxHeight: '92vh', overflowY: 'auto' },
  inp: { width: '100%', background: C.surf2, border: `1px solid ${C.border}`, borderRadius: 6, color: C.text, padding: '9px 12px', fontFamily: 'monospace', fontSize: 14, outline: 'none', boxSizing: 'border-box' },
  btn: { background: C.accent, color: C.bg, border: 'none', padding: '9px 18px', borderRadius: 7, fontWeight: 700, fontSize: 13, cursor: 'pointer' },
  btnG: { background: 'transparent', border: `1px solid ${C.border}`, color: C.dim, padding: '8px 14px', borderRadius: 7, fontSize: 12, cursor: 'pointer' },
  row: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: `1px solid ${C.border}22` },
}

export function QuickUpdateModal({ latestSnap, onClose, onUpdated }) {
  const allAccounts = [...ACCOUNT_DEFS, ...LIABILITY_DEFS]
  const [values, setValues] = useState(
    Object.fromEntries(allAccounts.map(a => [a.id, latestSnap ? (latestSnap[a.id] || 0) : 0]))
  )
  const [saving, setSaving] = useState(null)
  const [saved, setSaved] = useState({})

  async function saveOne(acct) {
    setSaving(acct.id)
    try {
      const updated = await updateAccountValue(acct.dbCol, parseFloat(values[acct.id]) || 0)
      setSaved(p => ({ ...p, [acct.id]: true }))
      onUpdated(updated)
      setTimeout(() => setSaved(p => ({ ...p, [acct.id]: false })), 1500)
    } catch (e) {
      alert('Error saving: ' + e.message)
    } finally {
      setSaving(null)
    }
  }

  return (
    <div style={sty.over} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={sty.mod}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <div style={{ fontFamily: 'Georgia,serif', fontSize: 22 }}>Quick Update</div>
          <button style={sty.btnG} onClick={onClose}>✕</button>
        </div>
        <div style={{ fontSize: 11, color: C.muted, fontFamily: 'monospace', marginBottom: 20 }}>
          Edit any value and tap Save to update. Creates a new snapshot for today if needed.
        </div>

        {allAccounts.map(acct => {
          const isSaving = saving === acct.id
          const isSaved = saved[acct.id]
          const current = latestSnap ? (latestSnap[acct.id] || 0) : 0
          const changed = parseFloat(values[acct.id]) !== current
          return (
            <div key={acct.id} style={sty.row}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: acct.color, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, color: C.dim, marginBottom: 4 }}>{acct.label}</div>
                <input
                  style={{ ...sty.inp, borderColor: changed ? C.accent : C.border }}
                  type="number"
                  value={values[acct.id]}
                  onChange={e => setValues(p => ({ ...p, [acct.id]: e.target.value }))}
                  onFocus={e => e.target.select()}
                />
              </div>
              <button
                style={{
                  ...sty.btn,
                  background: isSaved ? C.green : changed ? C.accent : C.surf2,
                  color: changed || isSaved ? C.bg : C.muted,
                  fontSize: 12, padding: '8px 14px', flexShrink: 0,
                  cursor: changed ? 'pointer' : 'default',
                  minWidth: 56,
                }}
                onClick={() => changed && saveOne(acct)}
                disabled={isSaving || !changed}
              >
                {isSaving ? '…' : isSaved ? '✓' : 'Save'}
              </button>
            </div>
          )
        })}

        <div style={{ marginTop: 20, textAlign: 'right' }}>
          <button style={sty.btnG} onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  )
}
