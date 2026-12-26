const formatter = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 })

export const formatNumber = (n: number) => formatter.format(n)

/** Kayan nokta artıklarını temizler: 0,1 + 0,2 = 0,3 */
export const round2 = (n: number) => Math.round(n * 100) / 100

/**
 * Türkçe sayı girişini okur: "7,5" ve "7.5" yedi buçuk, "1.250" bin iki yüz elli.
 * Sayı değilse veya negatifse null döner.
 */
export function parseNumber(text: string): number | null {
  let s = text.replace(/\s/g, '')
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.')
  else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '')
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null
  return round2(Number(s))
}

/** Giriş alanına yazılacak biçim: binlik ayracı yok, ondalık virgülle. */
export const toInput = (n: number) => String(n).replace('.', ',')
