/**
 * Eller: avuç, dört parmak ve başparmak. Noktalar [bilekten uca, öne] biçimindedir;
 * arkadan ve önden görünümde ikinci eksen vücudun dışına doğrudur.
 */
import type { Pt } from './draw'

/**
 * flat: avuç yerde veya duvarda, parmaklar önde. flatBack: parmaklar ayaklara dönük (pseudo planche).
 * fist: yumruk. relaxed: serbest, yandan. edge: serbest, önden; başparmak izleyene dönük olduğu için kolun her yüksekliğinde doğru durur. grip: yandan, barı üstten saran el (paralel bar).
 * hook/hookUnder: yandan, ucundan görülen barı üstten veya alttan tutan el. over/under: arkadan, barı üstten veya alttan tutan el.
 */
export type HandKind = 'edge' | 'fist' | 'flat' | 'flatBack' | 'relaxed' | 'grip' | 'hook' | 'hookUnder' | 'over' | 'under' | 'front'

export interface HandShape {
  palm: Pt[]
  /** [kök, uç, kök yarıçapı, uç yarıçapı] */
  fingers: [Pt, Pt, number, number][]
  /** Kapalı parmakları ayıran ince çizgiler */
  creases?: [Pt, Pt][]
  /** Parmaklar avucun önünden geçiyorsa açık tonda çizilir */
  curled?: boolean
}

const flat: HandShape = {
  palm: [[-2, 3.2], [3, 3], [7.4, 1.4], [8.6, -1.2], [8, -3.6], [2, -3.9], [-3, -3.6]],
  // Uzaktaki parmak hafif yukarıda: elin üstünü biraz görürüz
  fingers: [[[6.4, 1.5], [14.6, 1.9], 1.15, 0.8], [[7.2, 0], [17, 0], 1.15, 0.85], [[7.2, -1.5], [16.2, -1.8], 1.15, 0.8], [[6.2, -2.9], [12.6, -3.4], 1, 0.7]],
  creases: [[[7.4, 0.75], [14.4, 0.95]], [[7.6, -0.75], [15.8, -0.9]], [[7, -2.2], [12.6, -2.6]]],
}

/** Ucundan görülen barı alttan saran el (avuç yüze dönük); parmaklar barın üstünden dolanıp avuca kapanır */
const hookUnder: HandShape = {
  palm: [[-1.4, 2.6], [2, 3.6], [5.4, 3.4], [8, 1.4], [8.4, -1.4], [7.4, -3.8], [3.6, -4.4], [0, -3.4], [-1.6, -2.4]],
  // Serçe parmak: kökten barın üstüne, önüne ve avuca
  fingers: [[[6.8, -3], [9.4, -0.8], 1.6, 1.55], [[9.4, -0.8], [8.8, 3.4], 1.55, 1.45], [[8.8, 3.4], [5, 5.2], 1.45, 1.35], [[5, 5.2], [2.6, 3.6], 1.35, 1.2]],
  // Boğumlar ve parmak ucunun avuca değdiği yer
  creases: [[[8, -0.4], [10.6, -1.3]], [[7.6, 2.8], [9.7, 4.4]], [[4.7, 4], [5.3, 6.4]], [[1.6, 2.2], [3.8, 2.7]]],
}

const mirror = ([u, v]: Pt): Pt => [u, -v]
/** Elin öbür yüzü */
const flip = (h: HandShape): HandShape => ({
  ...h,
  palm: h.palm.map(mirror),
  fingers: h.fingers.map(([p, q, a, b]) => [mirror(p), mirror(q), a, b]),
  creases: h.creases?.map(([p, q]) => [mirror(p), mirror(q)]),
})

export const HANDS: Record<HandKind, HandShape> = {
  flat,
  flatBack: flip(flat),
  relaxed: {
    palm: [[-1, 2.7], [3, 3.4], [7.6, 3.4], [8.6, 0], [7.8, -3.2], [3, -3.2], [-1, -2.6]],
    fingers: [
      [[1.6, 2.4], [7.6, 5.6], 1.4, 0.95],
      [[7.2, 2.5], [14.2, 2.7], 1.05, 0.8], [[7.8, 0.8], [15.8, 1], 1.05, 0.8], [[7.6, -0.9], [15, -0.8], 1.05, 0.8], [[7, -2.4], [12.6, -2.5], 0.95, 0.7],
    ],
  },
  edge: {
    palm: [[-1, 2.6], [3, 3.3], [7.6, 3.3], [8.6, 0], [7.8, -3.2], [3, -3.3], [-1, -2.6]],
    fingers: [
      [[7.2, 2.5], [13.4, 3], 1.05, 0.8], [[7.8, 0.8], [15.4, 1.1], 1.05, 0.8], [[7.8, -0.9], [15.8, -0.9], 1.05, 0.8], [[7.2, -2.4], [14, -2.8], 1.05, 0.8],
      [[1.6, -0.8], [7.6, 0.3], 1.4, 1],
    ],
    creases: [[[3.4, 1.05], [8.2, 1.6]], [[3.4, -2], [8.6, -0.95]]],
  },
  fist: {
    palm: [[-1, 2.9], [3, 4], [7, 3.8], [8.4, 2], [8.4, -2.6], [7, -4.1], [3, -4], [-1, -2.7]],
    fingers: [
      [[2.4, 3.6], [7.4, 4.7], 1.3, 1.05],
      [[6.6, 2.7], [8.6, 2.7], 1.3, 1.2], [[6.8, 0.6], [9, 0.6], 1.3, 1.2], [[6.6, -1.5], [8.7, -1.5], 1.3, 1.2], [[6.2, -3.3], [7.9, -3.3], 1.15, 1.05],
    ],
    creases: [[[5.6, 1.65], [9.6, 1.65]], [[5.8, -0.45], [9.7, -0.45]], [[5.4, -2.45], [9, -2.45]]],
  },
  grip: {
    palm: [[-1.4, 2.8], [1, 4.4], [4, 4.8], [4.8, 0], [4, -4.8], [1, -4.2], [-1.4, -2.8]],
    fingers: [
      [[2.6, 3.7], [8.2, 3.9], 1.35, 1.15], [[2.8, 1.3], [8.9, 1.4], 1.35, 1.15], [[2.8, -1.1], [8.7, -1.1], 1.35, 1.15], [[2.6, -3.4], [7.7, -3.6], 1.25, 1.05],
    ],
    creases: [[[2.2, 2.5], [8, 2.65]], [[2.2, 0.1], [8.2, 0.15]], [[2.2, -2.25], [7.6, -2.35]]],
  },
  hook: flip(hookUnder),
  hookUnder,
  // Avuç karşıya bakar: başparmaklar içe, birbirine dönüktür
  over: flip({
    palm: [[-2, 2.9], [1.6, 4.2], [5.4, 4.5], [6.2, 0], [5.4, -4.5], [1.6, -4], [-2, -2.8]],
    fingers: [
      [[4.4, 3.4], [7.2, 3.4], 1.25, 1.15], [[4.6, 1.15], [8, 1.15], 1.25, 1.15], [[4.6, -1.1], [8.1, -1.1], 1.25, 1.15], [[4.4, -3.35], [7.6, -3.35], 1.25, 1.15],
      [[0.8, -3.4], [4.2, -5.3], 1.25, 0.95],
    ],
    creases: [[[3.8, 2.3], [8.4, 2.3]], [[3.8, 0], [8.9, 0]], [[3.8, -2.25], [8.7, -2.25]]],
  }),
  under: {
    palm: [[-2, 2.9], [1.6, 4.4], [6.4, 4.4], [7.6, 0], [6.4, -4.4], [1.6, -4.2], [-2, -2.8]],
    fingers: [
      [[7, 3.3], [2.6, 3.1], 1.2, 1], [[7.4, 1.1], [2, 1], 1.2, 1], [[7.4, -1.1], [2.1, -1], 1.2, 1], [[7, -3.3], [2.8, -3], 1.2, 1],
    ],
    curled: true,
  },
  // Yerdeki ele parmak ucundan bakış: [yerden yukarı, dışa]
  front: {
    palm: [[2.2, 4.6], [5, 3.4], [6.6, 0], [5, -3.4], [2.2, -4.6], [1.4, 0]],
    fingers: [
      [[3.6, 3], [1, 6], 1.2, 1], [[3.4, 1.3], [1, 3], 1.25, 1.02], [[3.4, -0.3], [1, 0.1], 1.25, 1.02], [[3.4, -1.9], [1, -2.8], 1.25, 1.02],
      [[4, -2.8], [1.5, -6], 1.2, 1],
    ],
  },
}
