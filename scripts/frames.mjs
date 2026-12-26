// Her hareketin çerçevesini (viewBox) hesaplayıp src/data/frames.ts dosyasına yazar.
// Hareketler ekranı açılırken hesaplamak telefonda belirgin bir takılma yapıyordu.
// Poz veya gövde çizimi değişince çalıştır: npm run frames (test eskimiş dosyayı yakalar)
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'

const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' })
const { MOTIONS } = await vite.ssrLoadModule('/src/data/motions.ts')
const { measureBox } = await vite.ssrLoadModule('/src/skeleton/Figure.tsx')
const lines = Object.entries(MOTIONS).map(([id, m]) => {
  const { x, y, w, h } = measureBox(m)
  return `  '${id}': [${[x, y, w, h].map((v) => +v.toFixed(2)).join(', ')}],`
})
writeFileSync('src/data/frames.ts', `/** Kendiliğinden üretilir: npm run frames. Elle değiştirme. Hareketin çerçevesi: [x, y, en, boy] */
export const FRAMES: Record<string, readonly [number, number, number, number]> = {
${lines.join('\n')}
}
`)
await vite.close()
