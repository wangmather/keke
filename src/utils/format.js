export function money(value, digits = 2) {
  const num = Number(value || 0)
  return num.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function wan(value) {
  const num = Number(value || 0)
  if (Math.abs(num) >= 10000) return (num / 10000).toFixed(2) + ' 万'
  return money(num, 0)
}

export function qtyText(value) {
  const num = Number(value || 0)
  return Number.isInteger(num) ? String(num) : num.toFixed(2)
}

export function today() {
  return new Date().toISOString().slice(0, 10)
}

export function daysBetween(fromDate, toDate) {
  const a = new Date(fromDate + 'T00:00:00').getTime()
  const b = new Date(toDate + 'T00:00:00').getTime()
  return Math.round((b - a) / 86400000)
}

export function shiftDate(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00')
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export function monthKey(dateStr) {
  return String(dateStr || '').slice(0, 7)
}
