import { supabase, rowToSnap, snapToRow, SEED_DATA } from './constants.js'

// ── Seed historical data on first load ───────────────────────────────────────
export async function seedIfEmpty() {
  const { count } = await supabase.from('snapshots').select('*', { count: 'exact', head: true })
  if (count > 0) return
  const rows = SEED_DATA.map(snapToRow)
  await supabase.from('snapshots').insert(rows)
}

// ── Fetch all snapshots ordered by date ──────────────────────────────────────
export async function fetchSnapshots() {
  const { data, error } = await supabase
    .from('snapshots')
    .select('*')
    .order('date', { ascending: true })
  if (error) throw error
  return data.map(rowToSnap)
}

// ── Upsert a snapshot (insert or update by date) ─────────────────────────────
export async function upsertSnapshot(snap) {
  const row = snapToRow(snap)
  const { data, error } = await supabase
    .from('snapshots')
    .upsert(row, { onConflict: 'date' })
    .select()
    .single()
  if (error) throw error
  return rowToSnap(data)
}

// ── Update a single account value on the most recent snapshot ────────────────
export async function updateAccountValue(accountDbCol, value) {
  // Get most recent snapshot
  const { data: latest, error: fetchErr } = await supabase
    .from('snapshots')
    .select('*')
    .order('date', { ascending: false })
    .limit(1)
    .single()
  if (fetchErr) throw fetchErr

  const today = new Date().toISOString().slice(0, 10)
  const latestDate = latest.date

  if (latestDate === today) {
    // Update today's existing snapshot
    const { data, error } = await supabase
      .from('snapshots')
      .update({ [accountDbCol]: value })
      .eq('date', today)
      .select()
      .single()
    if (error) throw error
    return rowToSnap(data)
  } else {
    // Create a new snapshot for today based on latest values
    const newRow = { ...latest, id: undefined, date: today, note: 'Quick update', [accountDbCol]: value }
    const { data, error } = await supabase
      .from('snapshots')
      .insert(newRow)
      .select()
      .single()
    if (error) throw error
    return rowToSnap(data)
  }
}

// ── Delete a snapshot ─────────────────────────────────────────────────────────
export async function deleteSnapshot(date) {
  const { error } = await supabase.from('snapshots').delete().eq('date', date)
  if (error) throw error
}

// ── Subscribe to real-time changes ───────────────────────────────────────────
export function subscribeToSnapshots(callback) {
  return supabase
    .channel('snapshots-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'snapshots' }, callback)
    .subscribe()
}
