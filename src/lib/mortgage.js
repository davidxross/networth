// Mortgage details from Bank_2026.xlsx
export const MORTGAGE = {
  purchasePrice: 1567000,
  originalBalance: 925000,
  startDate: '2021-04-01',
  annualRate: 0.0199,      // ~1.99% (approximate from spreadsheet payoff trajectory)
  paymentFrequency: 26,    // bi-weekly
  amortizationYears: 25,
}

/**
 * Generate full amortization schedule from origination
 * Returns array of { date, payment, principal, interest, balance, equity }
 */
export function buildAmortizationSchedule(mortgage = MORTGAGE) {
  const { originalBalance, startDate, annualRate, paymentFrequency, amortizationYears, purchasePrice } = mortgage
  const ratePerPeriod = annualRate / paymentFrequency
  const totalPayments = amortizationYears * paymentFrequency

  // Calculate fixed payment
  const payment = originalBalance * (ratePerPeriod * Math.pow(1 + ratePerPeriod, totalPayments))
    / (Math.pow(1 + ratePerPeriod, totalPayments) - 1)

  const schedule = []
  let balance = originalBalance
  const start = new Date(startDate)

  for (let i = 0; i < totalPayments; i++) {
    const date = new Date(start)
    date.setDate(date.getDate() + (i * 14)) // bi-weekly
    const interest = balance * ratePerPeriod
    const principal = payment - interest
    balance = Math.max(0, balance - principal)

    schedule.push({
      period: i + 1,
      date: date.toISOString().slice(0, 10),
      payment: Math.round(payment * 100) / 100,
      principal: Math.round(principal * 100) / 100,
      interest: Math.round(interest * 100) / 100,
      balance: Math.round(balance * 100) / 100,
      equity: Math.round((purchasePrice - balance) * 100) / 100,
      cumInterest: 0, // filled below
    })

    if (balance === 0) break
  }

  // Calculate cumulative interest
  let cumInterest = 0
  for (const row of schedule) {
    cumInterest += row.interest
    row.cumInterest = Math.round(cumInterest * 100) / 100
  }

  return schedule
}

/**
 * Get monthly summary (first payment of each month) for charting
 */
export function getMonthlyMortgageSummary(schedule) {
  const seen = new Set()
  return schedule.filter(row => {
    const ym = row.date.slice(0, 7)
    if (seen.has(ym)) return false
    seen.add(ym)
    return true
  })
}

/**
 * Find the schedule row closest to a given date
 */
export function getBalanceAtDate(schedule, dateStr) {
  const target = new Date(dateStr)
  let closest = schedule[0]
  for (const row of schedule) {
    if (new Date(row.date) <= target) closest = row
    else break
  }
  return closest
}
