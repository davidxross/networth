import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)

// ── Palette ───────────────────────────────────────────────────────────────────
export const C = {
  bg:'#07090f', surf:'#0e1520', surf2:'#141e2d', border:'#1a2840',
  accent:'#00d4aa', blue:'#3b8bff', gold:'#f5a623', purple:'#9b6dff',
  red:'#ff4d6d', text:'#ddeeff', dim:'#7a9dbf', muted:'#3d5a7a', green:'#00c896',
}

// ── Account definitions ───────────────────────────────────────────────────────
export const ACCOUNT_DEFS = [
  {id:'rbc_bank',    label:'RBC Banking',      group:'liquid',     color:'#3b8bff', desc:'Chequing & savings',                    dbCol:'rbc_bank'},
  {id:'rbc_invest',  label:'RBC / MooMoo',      group:'liquid',     color:'#0077ee', desc:'Non-registered investments',            dbCol:'rbc_invest'},
  {id:'ds_invest',   label:'DS (Full-Service)', group:'liquid',     color:'#00d4aa', desc:'Dividend & income portfolio',           dbCol:'ds_invest'},
  {id:'crypto',      label:'Crypto',            group:'liquid',     color:'#f7931a', desc:'Digital assets',                       dbCol:'crypto'},
  {id:'rrsp',        label:'RRSP',              group:'registered', color:'#9b6dff', desc:'Registered Retirement Savings',         dbCol:'rrsp'},
  {id:'tfsa',        label:'TFSA',              group:'registered', color:'#c084fc', desc:'Tax-Free Savings Account',              dbCol:'tfsa'},
  {id:'resp',        label:'RESP',              group:'registered', color:'#e879f9', desc:'Education savings (Matthew & Sophie)',  dbCol:'resp'},
  {id:'db_pension',  label:'DB Pension',        group:'registered', color:'#818cf8', desc:'Defined benefit — present value',      dbCol:'db_pension'},
  {id:'shareworks',  label:'Shareworks',        group:'shareworks', color:'#f5a623', desc:'Employer stock plan — 3yr lock-up',    dbCol:'shareworks'},
  {id:'home_equity', label:'Home Equity',       group:'realestate', color:'#34d399', desc:'$1.567M property net of mortgage',     dbCol:'home_equity'},
]

export const LIABILITY_DEFS = [
  {id:'other_debt', label:'Other Debt', group:'liquid', color:'#ff6b8a', dbCol:'other_debt'},
]

export const GROUPS = [
  {id:'liquid',     label:'Liquid Assets', color:'#3b8bff', icon:'💧'},
  {id:'registered', label:'Registered',   color:'#9b6dff', icon:'🏛'},
  {id:'shareworks', label:'Shareworks',   color:'#f5a623', icon:'🔒', note:'3yr lock-up'},
  {id:'realestate', label:'Real Estate',  color:'#34d399', icon:'🏠'},
]

export const GC = {liquid:'#3b8bff', registered:'#9b6dff', shareworks:'#f5a623', realestate:'#34d399'}

export const MILESTONES = [500000,750000,1000000,1250000,1500000,1750000,2000000,2500000,3000000,5000000]

// ── Helpers ───────────────────────────────────────────────────────────────────
export const fmt  = n => n==null ? '—' : '$'+Math.round(Math.abs(n)).toLocaleString('en-CA')
export const fmtK = n => { const a=Math.abs(n); if(a>=1e6) return '$'+(a/1e6).toFixed(2)+'M'; if(a>=1e3) return '$'+Math.round(a/1e3)+'K'; return '$'+Math.round(a) }
export const fmtD = s => new Date(s+'T12:00:00').toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric'})
export const fmtM = s => new Date(s+'T12:00:00').toLocaleDateString('en-CA',{month:'short',year:'2-digit'})

export function calcSnap(s) {
  const assets = ACCOUNT_DEFS.reduce((t,a)=>t+(s[a.id]||0),0)
  const liabs  = LIABILITY_DEFS.reduce((t,a)=>t+(s[a.id]||0),0)
  return {...s, _assets:assets, _liabs:liabs, _nw:assets-liabs}
}

// ── DB row → app object ───────────────────────────────────────────────────────
export function rowToSnap(row) {
  const s = { date: row.date, note: row.note||'', id: row.id, mortgage_info: row.mortgage_info||0 }
  ACCOUNT_DEFS.forEach(a => { s[a.id] = row[a.dbCol] || 0 })
  LIABILITY_DEFS.forEach(a => { s[a.id] = row[a.dbCol] || 0 })
  return calcSnap(s)
}

// ── App object → DB row ───────────────────────────────────────────────────────
export function snapToRow(s) {
  const row = { date: s.date, note: s.note||'', mortgage_info: s.mortgage_info||0 }
  ACCOUNT_DEFS.forEach(a => { row[a.dbCol] = s[a.id] || 0 })
  LIABILITY_DEFS.forEach(a => { row[a.dbCol] = s[a.id] || 0 })
  return row
}

// ── Historical seed data (Jan 2022 – May 2026 from Bank_2026.xlsx) ─────────────
export const SEED_DATA = [
  {date:'2022-01-31',note:'',rbc_bank:43556.1,rbc_invest:50937.58,ds_invest:0,crypto:18859.35,rrsp:178153.79,tfsa:181681.45,resp:50888,db_pension:0,shareworks:32751,home_equity:661432.53,mortgage_info:903504.76,other_debt:0},
  {date:'2022-02-28',note:'',rbc_bank:35057.87,rbc_invest:49942.31,ds_invest:0,crypto:14962.51,rrsp:176495.78,tfsa:174263.25,resp:49279,db_pension:0,shareworks:63247,home_equity:665560.09,mortgage_info:901439.91,other_debt:0},
  {date:'2022-03-31',note:'',rbc_bank:45059.23,rbc_invest:52734,ds_invest:0,crypto:18009,rrsp:180413,tfsa:181960,resp:49796,db_pension:0,shareworks:60598,home_equity:667497.49,mortgage_info:899502.51,other_debt:0},
  {date:'2022-04-30',note:'',rbc_bank:46262.88,rbc_invest:51860.7,ds_invest:0,crypto:15478,rrsp:173121.6,tfsa:171669.64,resp:48227,db_pension:0,shareworks:58450,home_equity:669542.51,mortgage_info:897457.49,other_debt:0},
  {date:'2022-05-31',note:'',rbc_bank:27020.92,rbc_invest:51601.1,ds_invest:0,crypto:12010.25,rrsp:169553.47,tfsa:171989.25,resp:48377,db_pension:0,shareworks:58740,home_equity:669662.71,mortgage_info:897337.29,other_debt:0},
  {date:'2022-06-30',note:'',rbc_bank:16528.71,rbc_invest:49231.29,ds_invest:0,crypto:7905.64,rrsp:162521.55,tfsa:160519.04,resp:46036,db_pension:0,shareworks:55860,home_equity:670449.48,mortgage_info:896550.52,other_debt:0},
  {date:'2022-07-31',note:'',rbc_bank:0,rbc_invest:50536.22,ds_invest:0,crypto:10165.43,rrsp:167507.61,tfsa:167220.39,resp:46815,db_pension:0,shareworks:55016,home_equity:671618.45,mortgage_info:895381.55,other_debt:0},
  {date:'2022-08-31',note:'',rbc_bank:0,rbc_invest:49300.9,ds_invest:0,crypto:8567.28,rrsp:169079.63,tfsa:167435.22,resp:47551,db_pension:0,shareworks:84617,home_equity:672446.3,mortgage_info:894553.7,other_debt:0},
  {date:'2022-09-30',note:'',rbc_bank:0,rbc_invest:47461.76,ds_invest:0,crypto:7644.72,rrsp:168095.94,tfsa:164346.81,resp:46781,db_pension:0,shareworks:84865,home_equity:672861.08,mortgage_info:894138.92,other_debt:0},
  {date:'2022-10-31',note:'',rbc_bank:0,rbc_invest:47477.66,ds_invest:0,crypto:10223.23,rrsp:171240.95,tfsa:169627.19,resp:48279,db_pension:0,shareworks:86357,home_equity:673336.27,mortgage_info:893663.73,other_debt:0},
  {date:'2022-11-30',note:'',rbc_bank:0,rbc_invest:50332.71,ds_invest:0,crypto:4563.05,rrsp:177762.64,tfsa:174702.59,resp:50994,db_pension:0,shareworks:92885,home_equity:673411.19,mortgage_info:893588.81,other_debt:0},
  {date:'2022-12-31',note:'Year-end',rbc_bank:20000,rbc_invest:47842.99,ds_invest:0,crypto:4488.77,rrsp:172622.44,tfsa:167307,resp:50334,db_pension:0,shareworks:88386,home_equity:673499.35,mortgage_info:893500.65,other_debt:0},
  {date:'2023-01-31',note:'',rbc_bank:21000,rbc_invest:45944.62,ds_invest:0,crypto:5788.39,rrsp:181106.17,tfsa:182991.46,resp:53482,db_pension:0,shareworks:136222,home_equity:673500.32,mortgage_info:893499.68,other_debt:0},
  {date:'2023-02-28',note:'',rbc_bank:25000,rbc_invest:44404.73,ds_invest:0,crypto:5779.05,rrsp:179121.14,tfsa:180838.5,resp:52990,db_pension:0,shareworks:138264,home_equity:673501.95,mortgage_info:893498.05,other_debt:0},
  {date:'2023-03-31',note:'',rbc_bank:25500,rbc_invest:48686,ds_invest:0,crypto:6089.89,rrsp:178962.27,tfsa:182819,resp:53839,db_pension:0,shareworks:130233,home_equity:673503.58,mortgage_info:893496.42,other_debt:0},
  {date:'2023-04-30',note:'',rbc_bank:15000,rbc_invest:48700,ds_invest:0,crypto:5970.67,rrsp:181936,tfsa:182704,resp:55087,db_pension:0,shareworks:132077,home_equity:673505.22,mortgage_info:893494.78,other_debt:0},
  {date:'2023-05-31',note:'',rbc_bank:17000,rbc_invest:50202.86,ds_invest:0,crypto:5778.73,rrsp:182171.86,tfsa:183169.18,resp:54943,db_pension:0,shareworks:125829,home_equity:673508,mortgage_info:893493.13,other_debt:0},
  {date:'2023-06-30',note:'',rbc_bank:10100,rbc_invest:51537.74,ds_invest:0,crypto:5883.82,rrsp:186904.66,tfsa:189900.14,resp:56251,db_pension:0,shareworks:128802,home_equity:673523,mortgage_info:893447,other_debt:0},
  {date:'2023-07-31',note:'',rbc_bank:26101.07,rbc_invest:38817.27,ds_invest:0,crypto:5702.3,rrsp:190095.22,tfsa:191383.88,resp:58375,db_pension:0,shareworks:130563,home_equity:673553,mortgage_info:893444.24,other_debt:0},
  {date:'2023-08-31',note:'',rbc_bank:21107.22,rbc_invest:38396.9,ds_invest:0,crypto:5263.35,rrsp:190578.3,tfsa:193335.02,resp:58880,db_pension:0,shareworks:111000,home_equity:673559,mortgage_info:893441.06,other_debt:0},
  {date:'2023-09-30',note:'',rbc_bank:21119.8,rbc_invest:36731.49,ds_invest:0,crypto:5304.89,rrsp:185657.86,tfsa:182368.29,resp:56994,db_pension:0,shareworks:106160,home_equity:673558.94,mortgage_info:893437.87,other_debt:0},
  {date:'2023-10-31',note:'',rbc_bank:21134.22,rbc_invest:35955.98,ds_invest:0,crypto:6097.06,rrsp:183504.6,tfsa:176309.24,resp:56088,db_pension:0,shareworks:99662,home_equity:673557.98,mortgage_info:893434.67,other_debt:0},
  {date:'2023-11-30',note:'',rbc_bank:19149.08,rbc_invest:39659.3,ds_invest:0,crypto:6686.13,rrsp:197658.35,tfsa:190376.84,resp:60052,db_pension:0,shareworks:111045,home_equity:673568.55,mortgage_info:893429.83,other_debt:0},
  {date:'2023-12-31',note:'Year-end',rbc_bank:53162.79,rbc_invest:41069.67,ds_invest:0,crypto:7624.99,rrsp:207230.5,tfsa:198132.96,resp:62500,db_pension:0,shareworks:87249,home_equity:693571.78,mortgage_info:873379.8,other_debt:0},
  {date:'2024-01-31',note:'',rbc_bank:35193.34,rbc_invest:38692.37,ds_invest:0,crypto:7302.91,rrsp:208018.86,tfsa:230239.02,resp:63936,db_pension:0,shareworks:134620,home_equity:693672.72,mortgage_info:873273.04,other_debt:0},
  {date:'2024-02-29',note:'',rbc_bank:47233.42,rbc_invest:39685.64,ds_invest:0,crypto:12172.44,rrsp:214026.07,tfsa:239066.83,resp:66941,db_pension:0,shareworks:134850.94,home_equity:695927.81,mortgage_info:871072.19,other_debt:0},
  {date:'2024-03-31',note:'',rbc_bank:20270.29,rbc_invest:67125.61,ds_invest:0,crypto:11915.23,rrsp:215921.1,tfsa:244394.73,resp:69874,db_pension:0,shareworks:139787.5,home_equity:700235.83,mortgage_info:866764.17,other_debt:0},
  {date:'2024-04-30',note:'',rbc_bank:16288.84,rbc_invest:66617.24,ds_invest:0,crypto:11574.18,rrsp:214668.74,tfsa:237796.7,resp:69048,db_pension:0,shareworks:138734.78,home_equity:702397.38,mortgage_info:862528.03,other_debt:0},
  {date:'2024-05-31',note:'',rbc_bank:10298.62,rbc_invest:67548.82,ds_invest:0,crypto:13221.6,rrsp:222497.6,tfsa:244663.57,resp:71020,db_pension:0,shareworks:153720.32,home_equity:704631.02,mortgage_info:862289.17,other_debt:0},
  {date:'2024-06-30',note:'',rbc_bank:11450.72,rbc_invest:68130.93,ds_invest:0,crypto:12094.93,rrsp:226747.95,tfsa:246607.11,resp:72263,db_pension:0,shareworks:150284.36,home_equity:704710.83,mortgage_info:862005.23,other_debt:0},
  {date:'2024-07-31',note:'',rbc_bank:10157.62,rbc_invest:67946.08,ds_invest:0,crypto:11542.74,rrsp:232531,tfsa:252689.29,resp:73643,db_pension:0,shareworks:159096.09,home_equity:705321.31,mortgage_info:861678.69,other_debt:0},
  {date:'2024-08-31',note:'',rbc_bank:10157.62,rbc_invest:67563.74,ds_invest:0,crypto:8329.35,rrsp:237289.32,tfsa:254670.37,resp:75431,db_pension:0,shareworks:148617.85,home_equity:705814.28,mortgage_info:861185.72,other_debt:0},
  {date:'2024-09-30',note:'',rbc_bank:15161.58,rbc_invest:70984,ds_invest:0,crypto:8934.76,rrsp:243910.85,tfsa:259801.08,resp:78013,db_pension:0,shareworks:151280.54,home_equity:706391.69,mortgage_info:860608.31,other_debt:0},
  {date:'2024-10-31',note:'',rbc_bank:12004.96,rbc_invest:70917.09,ds_invest:0,crypto:9108.16,rrsp:249677.12,tfsa:266158.31,resp:79518,db_pension:0,shareworks:157143.91,home_equity:707468,mortgage_info:859531.62,other_debt:0},
  {date:'2024-11-30',note:'',rbc_bank:14004.41,rbc_invest:70736.65,ds_invest:0,crypto:12599.06,rrsp:260379.97,tfsa:276063.41,resp:81942,db_pension:0,shareworks:161963.39,home_equity:708464.11,mortgage_info:858535.89,other_debt:0},
  {date:'2024-12-31',note:'Year-end',rbc_bank:65005.96,rbc_invest:71141.83,ds_invest:0,crypto:12680.31,rrsp:261159.29,tfsa:272434.64,resp:82280,db_pension:0,shareworks:121831.8,home_equity:709627.65,mortgage_info:857372.35,other_debt:0},
  {date:'2025-01-31',note:'',rbc_bank:48022.29,rbc_invest:70068.74,ds_invest:0,crypto:12509.32,rrsp:263899.97,tfsa:305592.7,resp:84595,db_pension:0,shareworks:170804.53,home_equity:710290.8,mortgage_info:856046.61,other_debt:0},
  {date:'2025-02-28',note:'',rbc_bank:47560.58,rbc_invest:73681.16,ds_invest:0,crypto:10001.97,rrsp:273573.87,tfsa:303059.32,resp:84439,db_pension:0,shareworks:164875.48,home_equity:712405.01,mortgage_info:854594.99,other_debt:0},
  {date:'2025-03-31',note:'',rbc_bank:46564,rbc_invest:62613,ds_invest:0,crypto:7624.39,rrsp:266944.89,tfsa:290475,resp:82034,db_pension:0,shareworks:160160.07,home_equity:713943.25,mortgage_info:853056.75,other_debt:0},
  {date:'2025-04-30',note:'',rbc_bank:45568.84,rbc_invest:61360.31,ds_invest:0,crypto:7378.34,rrsp:261989.34,tfsa:283483.72,resp:80727,db_pension:0,shareworks:157469.68,home_equity:715609.04,mortgage_info:851390.96,other_debt:0},
  {date:'2025-05-31',note:'',rbc_bank:45571.93,rbc_invest:65275.19,ds_invest:0,crypto:9886.52,rrsp:273581.72,tfsa:301256.76,resp:85603,db_pension:0,shareworks:169147.31,home_equity:718116.96,mortgage_info:848883.04,other_debt:0},
  {date:'2025-06-30',note:'',rbc_bank:40575.27,rbc_invest:68115.39,ds_invest:0,crypto:9278.25,rrsp:281217.18,tfsa:308580.76,resp:88958,db_pension:0,shareworks:172803.71,home_equity:719795.09,mortgage_info:847204.91,other_debt:0},
  {date:'2025-07-31',note:'',rbc_bank:43576.86,rbc_invest:71246.95,ds_invest:0,crypto:13281.23,rrsp:290279.91,tfsa:315446.49,resp:90803,db_pension:0,shareworks:172589.77,home_equity:721478.17,mortgage_info:845521.83,other_debt:0},
  {date:'2025-08-31',note:'',rbc_bank:46078.13,rbc_invest:74815.56,ds_invest:0,crypto:14666.93,rrsp:295847.33,tfsa:317935.07,resp:92591,db_pension:0,shareworks:195662.74,home_equity:723166.23,mortgage_info:843833.77,other_debt:0},
  {date:'2025-09-30',note:'',rbc_bank:48079.9,rbc_invest:81554.22,ds_invest:0,crypto:15770.32,rrsp:307504.01,tfsa:326452.87,resp:96576,db_pension:0,shareworks:199878.34,home_equity:724859.28,mortgage_info:842140.72,other_debt:0},
  {date:'2025-10-31',note:'',rbc_bank:53082.99,rbc_invest:77764.44,ds_invest:0,crypto:15746.31,rrsp:315265.83,tfsa:331762.8,resp:98229,db_pension:0,shareworks:201280.27,home_equity:727650.6,mortgage_info:839349.4,other_debt:0},
  {date:'2025-11-30',note:'',rbc_bank:53087.35,rbc_invest:81647.66,ds_invest:0,crypto:11359.54,rrsp:321894.71,tfsa:334719.19,resp:100223,db_pension:0,shareworks:213461.78,home_equity:729678.89,mortgage_info:837321.11,other_debt:0},
  {date:'2025-12-31',note:'Year-end',rbc_bank:87092.84,rbc_invest:87819.5,ds_invest:0,crypto:10691.13,rrsp:334065.91,tfsa:341429.68,resp:101174,db_pension:0,shareworks:151793.5,home_equity:761723.4,mortgage_info:805276.6,other_debt:0},
  {date:'2026-01-31',note:'',rbc_bank:76606.16,rbc_invest:90079.63,ds_invest:0,crypto:11082.31,rrsp:334934.52,tfsa:344528.73,resp:102892,db_pension:0,shareworks:216363.76,home_equity:763839.31,mortgage_info:803160.69,other_debt:0},
  {date:'2026-02-28',note:'',rbc_bank:78630.32,rbc_invest:87300.79,ds_invest:0,crypto:8225.04,rrsp:341415.5,tfsa:359819.19,resp:103387,db_pension:0,shareworks:219178.92,home_equity:765960.66,mortgage_info:801039.34,other_debt:0},
  {date:'2026-03-31',note:'',rbc_bank:48649,rbc_invest:92581,ds_invest:0,crypto:8794.75,rrsp:320732.18,tfsa:348125,resp:103947,db_pension:0,shareworks:216113.28,home_equity:799258.09,mortgage_info:798912.54,other_debt:0},
  {date:'2026-04-30',note:'',rbc_bank:43664.17,rbc_invest:96433,ds_invest:0,crypto:9277.81,rrsp:344613.27,tfsa:364744,resp:104830,db_pension:0,shareworks:234785.82,home_equity:801154.18,mortgage_info:765845.82,other_debt:0},
  {date:'2026-05-31',note:'Latest',rbc_bank:43668.84,rbc_invest:100111,ds_invest:0,crypto:9663.29,rrsp:356358.93,tfsa:373970,resp:108493,db_pension:0,shareworks:239091.17,home_equity:802552.54,mortgage_info:763047.09,other_debt:0},
]
