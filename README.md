# Net Worth Dashboard

Personal wealth tracker — React + Vite + Supabase PWA.

## Setup

### 1. Supabase
Create a free project at [supabase.com](https://supabase.com), then run this SQL in the SQL Editor:

```sql
create table snapshots (
  id uuid default gen_random_uuid() primary key,
  date date not null unique,
  note text,
  rbc_bank numeric default 0,
  rbc_invest numeric default 0,
  ds_invest numeric default 0,
  crypto numeric default 0,
  rrsp numeric default 0,
  tfsa numeric default 0,
  resp numeric default 0,
  db_pension numeric default 0,
  shareworks numeric default 0,
  home_equity numeric default 0,
  mortgage_info numeric default 0,
  other_debt numeric default 0,
  created_at timestamptz default now()
);

alter table snapshots enable row level security;
create policy "allow all" on snapshots for all using (true);
```

### 2. Environment
Copy `.env.example` to `.env` and fill in your Supabase credentials:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Run locally
```bash
npm install
npm run dev
```

### 4. Deploy to Vercel
- Push this repo to GitHub
- Import on [vercel.com](https://vercel.com)
- Add the two env vars (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) in Vercel project settings
- Deploy — your app will be live at `https://your-project.vercel.app`

### 5. Install on phone
- **iPhone**: Open in Safari → Share → Add to Home Screen
- **Android**: Open in Chrome → ⋮ menu → Add to Home Screen

## Updating values
- **⚡ Update** — Edit any individual account value. Creates a new snapshot for today automatically.
- **+ Snapshot** — Full monthly snapshot entry. Also supports paste-from-spreadsheet.

## Mortgage drill-down
Click Home Equity in the Accounts tab → "View Full Mortgage Schedule" to see:
- Full bi-weekly amortization schedule (2021–2046)
- Annual interest vs principal breakdown
- Balance paydown and equity growth charts
- History from your actual snapshots
