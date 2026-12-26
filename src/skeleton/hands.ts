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

/**
 * Yere basan el, serçe parmak yanından: elin sırtı parmaklara doğru alçalır, parmaklar yere yatıktır.
 * Parmaklar yandan bakınca birbirini örter; arkadakilerin yalnızca ucu ve üst kenarı görünür.
 */
const flatPalm: Pt[] = [[-3, 1.6], [-1, 3.3], [2.6, 3.4], [5.8, 2.3], [8.4, 0.9], [9.2, -0.9], [8.2, -3.2], [6, -3.9], [2.6, -3.5], [-1.4, -3.9], [-3.5, -2.6]]
const flat: HandShape = {
  palm: flatPalm,
  // Parmaklar orta boğumda hafif yükselir, uçları yere basar
  fingers: [
    [[7.6, -0.2], [12.4, 0], 1.25, 1.15], [[12.4, 0], [16.6, -2.9], 1.15, 0.85],
    [[7.8, -0.9], [12.8, -0.9], 1.25, 1.15], [[12.8, -0.9], [17.8, -3.1], 1.15, 0.85],
    [[6.8, -2], [10.6, -1.5], 1.35, 1.2], [[10.6, -1.5], [14, -3], 1.2, 0.85],
  ],
  creases: [[[6.6, -0.6], [10.8, -0.2]], [[10.8, -0.2], [14.4, -1.8]]],
}
/** Aynı el, parmaklar ayaklara dönükken: kol dışa döndüğü için başparmak izleyenin tarafındadır */
const flatOut: HandShape = {
  palm: flatPalm,
  fingers: [
    [[7.6, -0.2], [12.6, -0.1], 1.25, 1.15], [[12.6, -0.1], [17.8, -3], 1.15, 0.85],
    [[7.2, -1], [11.8, -1], 1.35, 1.2], [[11.8, -1], [16, -3], 1.2, 0.85],
    [[1.4, -1.2], [5, -2.5], 1.8, 1.4], [[5, -2.5], [8.6, -3], 1.4, 0.95],
  ],
  creases: [[[2.2, 0.6], [5.6, -1.05]], [[5.6, -1.05], [9, -1.95]], [[8.4, 0.3], [12, 0.25]], [[12, 0.25], [16.2, -1.8]]],
}

/** Ucundan görülen barı alttan saran el (avuç yüze dönük): kapalı yumruk, serçe parmak barın üstünden dolanıp avuca kapanır */
const hookUnder: HandShape = {
  palm: [[-1.6, 2.5], [1, 3.4], [2.6, 5], [5.2, 6], [8.2, 5.8], [10.4, 4.2], [11.1, 1.2], [10.4, -2], [8.2, -4.2], [4.4, -4.8], [0.8, -3.7], [-1.6, -2.5]],
  fingers: [[[6.6, 4.4], [3.6, 4.3], 1.45, 1.3]],
  // Parmak ucunun avuca değdiği yer ve orta boğumun kıvrımı
  creases: [[[1.6, 3.4], [3, 2.7]], [[3, 2.7], [4.2, 3.2]], [[8.1, 2.9], [9.3, 4.1]]],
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
  flatBack: flip(flatOut),
  // Gevşek el: parmaklar bitişik, ortadaki en uzun; başparmak işaret parmağının yanında
  relaxed: {
    palm: [[-1.4, 2.5], [2, 3.1], [6.8, 3.4], [8.8, 2.2], [9, -1], [7.4, -3.2], [3, -3.2], [-1.4, -2.5]],
    fingers: [
      [[7.4, 2.2], [11.4, 2.2], 1.25, 1.15], [[11.4, 2.2], [14.6, 1.6], 1.15, 0.9],
      [[7.8, 0.6], [12.2, 0.5], 1.25, 1.15], [[12.2, 0.5], [15.8, -0.1], 1.15, 0.9],
      [[7.6, -1], [11.6, -1.2], 1.25, 1.1], [[11.6, -1.2], [14.8, -1.7], 1.1, 0.85],
      [[6.8, -2.3], [10, -2.7], 1.1, 1], [[10, -2.7], [12.4, -3.1], 1, 0.8],
      [[1.4, 1.9], [5, 3.9], 1.7, 1.35], [[5, 3.9], [8.8, 4.1], 1.35, 0.95],
    ],
    creases: [[[9, 1.4], [14, 0.9]], [[9, -0.25], [14, -0.8]], [[8.6, -1.85], [12, -2.2]], [[4.4, 2.5], [8.2, 3.05]]],
  },
  edge: {
    palm: [[-1.4, 2.5], [2, 3.1], [6.8, 3.3], [8.9, 2], [9, -1.8], [7.2, -3.3], [3, -3.2], [-1.4, -2.5]],
    fingers: [
      [[7, 2.4], [12.8, 2.5], 1.15, 0.85], [[7.8, 0.8], [15, 0.9], 1.25, 0.9], [[7.8, -0.8], [15.6, -0.9], 1.25, 0.9], [[7.2, -2.3], [14, -2.6], 1.2, 0.85],
      [[1.6, -1], [7.4, 0.1], 1.5, 1],
    ],
    creases: [[[9, 1.6], [12.8, 1.7]], [[9, 0], [14.4, 0]], [[9, -1.6], [14, -1.75]], [[3.4, 0.85], [8, 1.4]], [[3.4, -2.2], [8.4, -1.1]]],
  },
  // Yumruk: elin sırtı görünür, parmaklar boğumdan içe kıvrılır; başparmak üstte
  fist: {
    palm: [[-1.4, 2.6], [2, 3.5], [6.6, 3.9], [9, 3.2], [9.9, 1], [9.7, -1.6], [8.4, -3.7], [5, -4.1], [1.6, -3.5], [-1.4, -2.6]],
    fingers: [
      [[8, 2.5], [9.2, 2.3], 1.35, 1.25], [[8.4, 0.6], [9.5, 0.5], 1.35, 1.25], [[8.2, -1.3], [9.2, -1.3], 1.35, 1.2], [[7.4, -2.9], [8.3, -2.8], 1.25, 1.15],
      [[2.2, 2.9], [5.4, 4], 1.6, 1.3], [[5.4, 4], [8.4, 3.7], 1.3, 1.05],
    ],
    creases: [[[8.8, 1.5], [10.3, 1.4]], [[8.9, -0.4], [10.3, -0.4]], [[8.4, -2.2], [9.8, -2.1]], [[4.8, 2.7], [8.2, 2.75]]],
  },
  grip: {
    palm: [[-1.4, 2.7], [1, 4], [4.4, 4.5], [5.6, 0], [4.4, -4.5], [1, -3.9], [-1.4, -2.7]],
    fingers: [
      [[3, 3.2], [8.3, 3.2], 1.35, 1.2], [[3.4, 1.05], [9, 1.1], 1.35, 1.2], [[3.4, -1.1], [8.8, -1.05], 1.35, 1.2], [[3, -3.2], [7.8, -3.1], 1.3, 1.1],
    ],
    creases: [[[4, 2.15], [8.6, 2.2]], [[4, 0], [8.9, 0.05]], [[4, -2.2], [8.2, -2.1]]],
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
