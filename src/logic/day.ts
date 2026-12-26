/** Cihazın yerel tarihine göre YYYY-MM-DD. */
export type Day = string

const pad = (n: number) => String(n).padStart(2, '0')

export function toDay(date: Date): Day {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Öğlen saati kullanılır; yaz saati geçişlerinde gün kaymaz. */
export function fromDay(day: Day): Date {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}

export function addDays(day: Day, by: number): Day {
  const date = fromDay(day)
  date.setDate(date.getDate() + by)
  return toDay(date)
}

/** 0 = Pazartesi ... 6 = Pazar */
export function weekdayOf(day: Day): number {
  return (fromDay(day).getDay() + 6) % 7
}

export function msUntilNextDay(now: Date): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime()
}

export const WEEKDAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']
export const WEEKDAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']
