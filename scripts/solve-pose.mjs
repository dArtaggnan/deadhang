// Yazım yardımcısı: el ve ayak yerlerinden eklem açılarını bulur.
// Çıkan açılar src/data/motions.ts dosyasına elle yazılır. Çalıştır: node scripts/solve-pose.mjs
import { FAR, FAR_LYING, BONE, anglesOf, ballFrom, buildBody, pose, reach } from '../src/skeleton/rig.ts'

const sin = (d) => Math.sin((d * Math.PI) / 180)
const cos = (d) => Math.cos((d * Math.PI) / 180)
const round = (o) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => Math.abs(v) > 0.04).map(([k, v]) => [k, Math.round(v * 10) / 10]))

/** farFoot null: uzak ayak tabandan açıyla verilir. hand/foot: elin ve ayağın mutlak açısı; targets: [parça, x, y] */
function solve(name, { hip, base, hand, foot, farFoot, targets, view = 'side', lying = false }) {
  let b = buildBody(pose(base), view, hip, lying ? FAR_LYING : FAR)
  for (const side of ['near', 'far']) {
    if (hand !== undefined) b[side].arm.hand = hand
    const f = side === 'far' && farFoot !== undefined ? farFoot : foot
    if (f !== undefined && f !== null) {
      b[side].leg.foot = f
      b[side].leg.ball = ballFrom(b[side].leg.ankle, f)
    }
  }
  for (const [part, x, y] of targets) b = reach(b, part, { x, y })
  console.log(name.padEnd(11), JSON.stringify(round(anglesOf(b))))
}

const zero = { x: 0, y: 0 }
const bodyLength = BONE.shin + BONE.thigh + BONE.torso

/** Düz gövdeyle yüzüstü: ayak parmağı (0,0), eller sabit. spine: sırtın hafif yuvarlanması */
const prone = (name, shoulderHeight, foot, handX, spine = 0, neck = -12) => {
  const b = ballFrom(zero, foot)
  const slope = (Math.asin((shoulderHeight - b.y) / bodyLength) * 180) / Math.PI
  const hip = { x: -b.x + 87 * cos(slope), y: -b.y - 87 * sin(slope) }
  solve(name, { hip, base: { torso: 90 - slope - spine / 2, spine, neck: neck - spine / 2, hip: -spine / 2, ankle: foot - slope }, foot, hand: 90, targets: [['hand', handX, -4], ['farHand', handX, -4]] })
}
prone('sinav-ust', 60.3, 22, 131, 5)
prone('sinav-iniş', 45, 22.5, 131, 1, -13)
prone('sinav-alt', 25, 23, 131, -3, -14)
prone('sinav-itiş', 40, 22.5, 131, -1, -10)

/** Lunge: yakın ayak adım atar. near: [parmak kökü x, yükseklik, ayak açısı]; uzak parmak kökü sabit */
const step = (name, x, y, base, near, farFoot) =>
  solve(name, { hip: { x, y: -y }, base, foot: near[2], farFoot, targets: [['ball', near[0], -near[1]], ['farBall', 17, -2]] })
const step0 = { spine: 2 }
step('0 duruş', 0, 94.8, step0, [13, 0, 90], 90)
step('1 topuk', 8, 93.2, { torso: 2, spine: 2 }, [15, 0.6, 58], 86)
step('2 savur', 27, 90.5, { torso: 4, spine: 2 }, [62, 10, 90], 66)
step('3 basış', 52, 73.5, { torso: 7, spine: 1 }, [117, 0, 90], 45)
step('4 dip', 61, 51.5, { torso: 9, spine: 0 }, [117, 0, 90], 27)
step('5 itiş', 50.5, 74.5, { torso: 9, spine: 0 }, [117, 0, 90], 46)
step('6 dönüş', 23, 91, { torso: 5, spine: 2 }, [50, 9, 92], 70)
step('7 iniş', 4, 93.8, { torso: 1, spine: 2 }, [17, 1.6, 78], 88)

/** Squat: ayaklar sabit, kalça yolu elle verilir */
const squat = (name, x, y, base) =>
  solve(name, { hip: { x, y: -y }, base, foot: 90, farFoot: 90, targets: [['ball', 13, 0], ['farBall', 17, -2]] })
squat('sq-üst', 0, 94.8, { spine: 2 })
squat('sq-iniş', -13, 76, { torso: 28, spine: -3 })
squat('sq-dip', -22, 47, { torso: 41, spine: -4 })
squat('sq-çıkış', -17, 67, { torso: 38, spine: -4 })

const hang = (name, drop, clavicle, legs = 1, x = 40) =>
  solve(name, {
    hip: { x: 0, y: drop + 49 + BONE.clavicle * sin(clavicle) }, view: 'back', hand: 180,
    base: { clavicle, shoulder: 150, elbow: 20, hip: legs }, targets: [['hand', x, 0], ['farHand', -x, 0]],
  })
hang('bar-asılı', 51.6, 24)
hang('bar-kürek', 49.5, 12)
hang('bar-orta', 34, 2)
hang('bar-üst', 14, -4)
hang('bar-iniş', 33, 6)

// --- 4. aşama, 1. grup ---
/** İki çemberin kesişimi: a'dan ra, b'den rb uzaktaki nokta (y yukarı doğru küçük olanı) */
const meet = (a, ra, b, rb) => {
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const d = Math.hypot(dx, dy)
  if (d > ra + rb || d < Math.abs(ra - rb)) throw new Error(`kesişmiyor: ${d} / ${ra} ${rb}`)
  const u = (ra * ra - rb * rb + d * d) / (2 * d)
  const h = Math.sqrt(ra * ra - u * u)
  const m = { x: a.x + (dx * u) / d, y: a.y + (dy * u) / d }
  const p = [{ x: m.x + (dy * h) / d, y: m.y - (dx * h) / d }, { x: m.x - (dy * h) / d, y: m.y + (dx * h) / d }]
  return p[0].y < p[1].y ? p[0] : p[1]
}
const deg = (v) => (v * 180) / Math.PI

/** Düz gövdeyle şınav: ayak veya diz `base`te, el `h`de, omuz ile el arası `arm` */
const press = (name, { base = zero, h, arm, foot, hand = 90, spine = 0, neck = -12 }) => {
  const off = ballFrom(zero, foot)
  const ankle = { x: base.x - off.x, y: base.y - off.y }
  const s = meet(ankle, bodyLength, h, arm)
  const slope = deg(Math.atan2(ankle.y - s.y, s.x - ankle.x))
  const hip = { x: ankle.x + 87 * cos(slope), y: ankle.y - 87 * sin(slope) }
  solve(name, { hip, base: { torso: 90 - slope - spine / 2, spine, neck: neck - spine / 2, hip: -spine / 2 }, foot, hand, targets: [['hand', h.x, h.y], ['farHand', h.x, h.y]] })
}
const wall = { h: { x: 66, y: -134 }, hand: 180 }
press('duvar-0', { ...wall, arm: 56, foot: 90, spine: 4, neck: -4 })
press('duvar-1', { ...wall, arm: 41, foot: 88, spine: 1, neck: -5 })
press('duvar-2', { ...wall, arm: 25, foot: 84, spine: -2, neck: -6 })
press('duvar-3', { ...wall, arm: 38, foot: 87, spine: 0, neck: -4 })
const bench = { h: { x: 127, y: -46 } }
press('egim-0', { ...bench, arm: 56.3, foot: 42, spine: 5 })
press('egim-1', { ...bench, arm: 41, foot: 41, spine: 1, neck: -13 })
press('egim-2', { ...bench, arm: 22.5, foot: 39, spine: -3, neck: -14 })
press('egim-3', { ...bench, arm: 37, foot: 41, spine: -1, neck: -10 })
const high = { base: { x: 0, y: -40 }, h: { x: 138, y: -4 } }
press('dec-0', { ...high, arm: 56, foot: 4, spine: 5, neck: -16 })
press('dec-1', { ...high, arm: 41, foot: 0, spine: 1, neck: -17 })
press('dec-2', { ...high, arm: 24, foot: -5, spine: -3, neck: -18 })
press('dec-3', { ...high, arm: 37, foot: -1, spine: -1, neck: -14 })

/** Diz şınavı: diz sabit, bilekler havada */
const knee = (name, arm, spine, neck = -12) => {
  const k = { x: 0, y: -5.9 }
  const s = meet(k, BONE.thigh + BONE.torso, { x: 84, y: -4 }, arm)
  const slope = deg(Math.atan2(k.y - s.y, s.x - k.x))
  const hip = { x: 44 * cos(slope), y: k.y - 44 * sin(slope) }
  const torso = 90 - slope - spine / 2
  solve(name, { hip, base: { torso, spine, neck: neck - spine / 2, hip: -spine / 2, knee: 125 - (90 - slope), ankle: -28 }, hand: 90, targets: [['hand', 84, -4], ['farHand', 84, -4]] })
}
knee('diz-0', 56.3, 5); knee('diz-1', 41, 1, -13); knee('diz-2', 22.5, -3, -14); knee('diz-3', 37, -1, -10)

/** Pike: kalça yukarıda, bacaklar düz, baş ellerin önüne iner */
const pike = (name, hipX, sh, foot, spine, neck) => {
  const off = ballFrom(zero, foot)
  const ankle = { x: -off.x, y: -off.y }
  const hip = { x: hipX, y: ankle.y - Math.sqrt(86.8 ** 2 - (hipX - ankle.x) ** 2) }
  const torso = 90 + deg(Math.asin((sh - -hip.y) / -50)) - spine / 2
  solve(name, { hip, base: { torso, spine, neck }, foot, hand: 90, farFoot: foot, targets: [['hand', 95, -4], ['farHand', 95, -4], ['ball', 0, 0], ['farBall', 4, 0]] })
}
pike('pike-0', 37, 51, 40, 0, -6); pike('pike-1', 48, 43, 37, 0, -10); pike('pike-2', 60, 34, 34, 0, -16); pike('pike-3', 50, 42.5, 36, 0, -10)

/** Dip: el sabit; omuz konumu ve gövde eğimi verilir. feet: ayak parmağının x'i (yoksa bacaklar havada) */
const dip = (name, s, torso, h, { feet, ...base }, hand) => {
  const hip = { x: s.x - 50 * sin(torso), y: s.y + 50 * cos(torso) }
  const legs = feet === undefined ? [] : [['ball', feet, 0], ['farBall', feet + 4, 0]]
  solve(name, { hip, base: { torso, ...base }, hand, foot: feet === undefined ? undefined : 90, targets: [['hand', h.x, h.y], ['farHand', h.x, h.y], ...legs] })
}
const edge = { x: -10, y: -48 }
dip('bench-0', { x: 2, y: -102.6 }, -10, edge, { feet: 82, neck: 4 }, 90)
dip('bench-1', { x: 5, y: -95 }, -9, edge, { feet: 82, neck: 4 }, 90)
dip('bench-2', { x: 10, y: -86.5 }, -7, edge, { feet: 82, neck: 2 }, 90)
dip('bench-3', { x: 6, y: -93 }, -9, edge, { feet: 82, neck: 4 }, 90)
dip('dip-0', { x: 4, y: -56 }, 7, zero, { neck: -4, hip: 12, knee: 78, ankle: -25 }, 0)
dip('dip-1', { x: 10, y: -44 }, 17, zero, { neck: -10, hip: 16, knee: 82, ankle: -25 }, 0)
dip('dip-2', { x: 16, y: -30 }, 25, zero, { neck: -16, hip: 20, knee: 86, ankle: -25 }, 0)
dip('dip-3', { x: 12, y: -42 }, 20, zero, { neck: -10, hip: 17, knee: 82, ankle: -25 }, 0)

/** Önden görünüm: omuz yüksekliğinden gövde eğimi, yana kaymadan sway */
const front = (name, height, x = 0) => {
  const sway = deg(Math.asin(x / bodyLength))
  console.log(name.padEnd(11), JSON.stringify(round({ torso: 90 - deg(Math.asin((height - 15) / (bodyLength * cos(sway)))), sway })))
}
front('genis-0', 54.6); front('genis-1', 41); front('genis-2', 25); front('genis-3', 38)
front('elmas-0', 57); front('elmas-1', 43); front('elmas-2', 27); front('elmas-3', 40)
front('archer-0', 50.5); front('archer-1', 38, 11); front('archer-2', 24.5, 21.5); front('archer-3', 36, 12)

// --- 4. aşama, 2. grup ---
console.log('\n2. grup')
/** Pseudo planche: eller bel hizasında, parmaklar ayaklara dönük; omuz ellerin çok önünde kalır */
const lean = (name, height, foot, spine, neck) => {
  const h = { x: 103, y: -4 }
  const off = ballFrom(zero, foot)
  const s = { x: -off.x + Math.sqrt(bodyLength ** 2 - (height + off.y) ** 2), y: -height }
  press(name, { h, hand: -90, foot, spine, neck, arm: Math.hypot(s.x - h.x, s.y - h.y) })
}
lean('pseudo-0', 57, 22, 6, -12); lean('pseudo-1', 46, 20, 3, -13); lean('pseudo-2', 32, 18, 0, -14); lean('pseudo-3', 43, 20, 2, -10)

/** Amuda duruş: el sabit, topuklar duvarda */
const stand = (name, spine) => {
  const s = { x: 4, y: -4 - 56.7 }
  const torso = 183 - spine / 2
  const c = 183 * Math.PI / 180
  const hip = { x: s.x - 50 * Math.sin(c), y: s.y + 50 * Math.cos(c) }
  solve(name, { hip, base: { torso, spine, neck: -22 }, hand: 90, foot: -118, farFoot: -118, targets: [['hand', 0, -4], ['farHand', 4, -4], ['ankle', 12, -198.2], ['farAnkle', 16, -198.2]] })
}
stand('amuda-0', -5); stand('amuda-1', -2)

/** Kollar düz: yükselme yalnızca kürek kemiklerinden */
const shrug = (name, clavicle, x = 32, arm = 56.85) =>
  hang(name, Math.sqrt(arm ** 2 - (x - BONE.clavicle * cos(clavicle)) ** 2), clavicle, 1, x)
shrug('dead-0', 28, 27); shrug('dead-1', 25, 27)
shrug('scap-0', 30); shrug('scap-1', 14); shrug('scap-2', -8); shrug('scap-3', 12)
for (const [n, d, c] of [['0', 40.6, 22], ['1', 36.5, 10], ['2', 27, 2], ['3', 13, -4], ['4', 27, 5]]) hang('genis-b' + n, d, c, 1, 57)

/** Yandan asılma: bilek (0,0), omuz ve gövde eğimi elle */
const up = (name, x, y, torso, neck, legs) => dip(name, { x, y }, torso, zero, { neck, ...legs }, 180)
const chinLegs = { hip: 6, knee: 24, ankle: -28 }
up('chin-0', -2, 56.2, 2, -4, chinLegs)
up('chin-1', -7, 44, -4, -2, { hip: 8, knee: 28, ankle: -28 })
up('chin-2', -13, 28, -10, 2, { hip: 12, knee: 34, ankle: -28 })
up('chin-3', -16.5, 12, -12, 4, { hip: 14, knee: 36, ankle: -28 })
up('chin-4', -13, 29, -9, 0, { hip: 12, knee: 32, ankle: -28 })
const l = (torso, drop = 0) => ({ hip: 90 + torso - drop, knee: 3, ankle: -30 })
up('lsit-0', -6, 55.9, -4, -2, l(-4, 4))
up('lsit-1', -9, 44, -8, 0, l(-8, 1))
up('lsit-2', -14, 28, -12, 4, l(-12))
up('lsit-3', -17, 13, -14, 6, l(-14))
up('lsit-4', -14, 29, -12, 3, l(-12, 1))

/** Avustralya barfiksi: topuk pivot, gövde düz; omuz-bilek uzaklığı verilir */
const heel = { x: 0, y: -8.7 }
const at = (t, u, v = 0) => ({ x: heel.x - u * cos(t) + v * sin(t), y: heel.y - u * sin(t) - v * cos(t) })
const rail = at(33.5, 126, 15.5)
const grip = { x: rail.x - 0.6, y: rail.y + 5.2 }
console.log('bar', rail)
const row = (name, t, arm) => {
  if (arm) { let [a, b] = [2, 33]; for (let i = 0; i < 50; i++) { t = (a + b) / 2; const s = at(t, 137); if (Math.hypot(s.x - grip.x, s.y - grip.y) > arm) a = t; else b = t } }
  solve(name, { hip: at(t, 87), base: { torso: t - 90, neck: 6 }, foot: 150, hand: 180, targets: [['hand', grip.x, grip.y], ['farHand', grip.x, grip.y]] })
}
row('row-0', 0, 56.2); row('row-1', 0, 41); row('row-2', 33.5); row('row-3', 0, 38)

/** Archer: bir kol çeker, öbürü düz kalır. cx: gövdenin yana kayması */
const bow = (name, cx, drop, clavicle, legs) => {
  const G = 54
  solve(name, { hip: { x: cx, y: drop + 49 + BONE.clavicle * sin(clavicle) }, view: 'back', hand: 180, base: { clavicle, shoulder: 150, elbow: 20, ...legs }, targets: [['hand', G, 0], ['farHand', -G, 0]] })
}
bow('bow-0', 0, 44, 20, { hip: 1 }); bow('bow-1', 11, 33, 6, { hip: 1.5 }); bow('bow-2', 20, 14.5, -3, { hip: 2 }); bow('bow-3', 12.4, 31, 4, { hip: 1.5 })

// --- 4. aşama, 3. grup ---
console.log('\n3. grup')
/** Ayakta tek adım: yakın ayak (13,0) parmak kökünde sabit; uzak ayak [x, yükseklik, açı] */
const leg = (name, x, y, base, foot, far) =>
  solve(name, { hip: { x, y: -y }, base, foot, farFoot: far?.[2], targets: [['ball', 13, 0], ...(far ? [['farBall', far[0], -far[1]]] : [])] })
leg('jump-0', 0, 94.8, { spine: 2 }, 90)
leg('jump-1', -13, 74, { torso: 30, spine: -2 }, 90)
leg('jump-2', -21, 52, { torso: 42, spine: -3 }, 90)
leg('jump-3', -10, 78, { torso: 27, spine: -2 }, 84)
leg('jump-4', 4, 100, { torso: 8 }, 48)
leg('jump-5', 6, 101, { torso: 3, spine: -2 }, 36)
leg('jump-6', 1, 95, { torso: 10 }, 62)
leg('jump-7', -15, 68, { torso: 33, spine: -2 }, 90)
leg('geri-0', 0, 94.8, { spine: 2 }, 90, [17, 2, 90])
leg('geri-1', 0, 94, { torso: 2, spine: 2 }, 90, [8, 2.5, 68])
leg('geri-2', -7, 91, { torso: 5, spine: 1 }, 90, [-30, 9, 48])
leg('geri-3', -29, 73, { torso: 8 }, 90, [-74, 2, 42])
leg('geri-4', -40, 51.5, { torso: 10 }, 90, [-74, 2, 27])
leg('geri-5', -30, 71, { torso: 11 }, 90, [-74, 2, 44])
leg('geri-6', -6, 91.5, { torso: 6, spine: 1 }, 90, [-28, 8, 58])
leg('geri-7', 0, 94.2, { torso: 2, spine: 2 }, 90, [13, 3, 80])
/** Bulgarian: arka ayağın üstü sehpada */
const split = (name, x, y, torso) =>
  solve(name, { hip: { x, y: -y }, base: { torso, neck: -torso / 2 }, foot: 90, farFoot: -48, targets: [['ball', 13, 0], ['farAnkle', -72, -50]] })
split('bulg-0', -9, 92, 6); split('bulg-1', -21, 74, 11); split('bulg-2', -35, 51, 15); split('bulg-3', -23, 71, 14)
/** Köprü: omuz ve ayak sabit; kalça yükselir. free: uzak bacak havada */
const bridge = (name, t, spine, free) => {
  const r = Math.PI / 180, s = { x: -50, y: -12.6 }, c = (t + spine / 2) * r
  const hip = { x: s.x - 50 * Math.sin(c), y: s.y + 50 * Math.cos(c) }
  solve(name, { hip, base: { torso: t, spine, neck: -84 - t - spine, shoulder: 83 + t + spine, elbow: 7, wrist: 4 }, foot: 90, targets: [['ball', 51, 0], ...(free ? [] : [['farBall', 55, 0]])] })
}
bridge('kop-0', -89, -1); bridge('kop-1', -99, 2); bridge('kop-2', -114, 1); bridge('kop-3', -101, 3)
/** Topuk kaldırma: parmak kökü basamağın kenarında */
const heelUp = (name, x, foot, knee) => {
  const off = ballFrom(zero, foot), ankle = { x: 13 - off.x, y: -14 - off.y }
  const hip = { x, y: ankle.y - Math.sqrt((87 - knee) ** 2 - (x - ankle.x) ** 2) }
  solve(name, { hip, base: { torso: 1, spine: 2, neck: -2 }, foot, targets: [['ball', 13, -14], ['farBall', 17, -16]] })
}
heelUp('calf-0', 9, 106, 0.25); heelUp('calf-1', 10.5, 78, 0.2); heelUp('calf-2', 11.5, 46, 0.15); heelUp('calf-3', 10.5, 74, 0.2)
/** Destekli pistol: tutunan el sabit, uzak bacak önde düz */
const pistol = (name, x, y, torso, farLeg) =>
  solve(name, { hip: { x, y: -y }, base: { torso, neck: -torso * 0.6, far: { hip: farLeg + torso, knee: 4, ankle: 8 } }, foot: 90, farFoot: null, hand: 95, targets: [['ball', 13, 0], ['hand', 43, -108], ['farHand', 43, -108]] })
pistol('pis-0', 0, 94.5, 1, 24); pistol('pis-1', -11, 73, 12, 48); pistol('pis-2', -21, 41, 22, 82); pistol('pis-3', -13, 68, 17, 56)

// --- 4. aşama, 4. grup ---
console.log('\n4. grup')
/** Pistol: tutunmadan; uzak bacak önde düz, kollar denge için önde */
const free = (name, x, y, torso, farLeg) =>
  solve(name, { hip: { x, y: -y }, base: { torso, neck: -torso * 0.55, far: { hip: farLeg + torso, knee: 3, ankle: 6 } }, foot: 90, farFoot: null, targets: [['ball', 13, 0]] })
free('pistol-0', 0, 94.5, 1, 22); free('pistol-1', -11, 72, 24, 50); free('pistol-2', -19, 40, 40, 88); free('pistol-3', -12, 66, 34, 60)
/** Nordic: diz sabit, dizden omza düz; sonunda eller yeri yakalar */
const nordic = (name, lean, hand, base) => {
  const hip = { x: 44 * sin(lean), y: -5.9 - 44 * cos(lean) }
  solve(name, { lying: true, hip, base: { torso: lean, neck: -lean * 0.12, knee: 90 - lean, ankle: -60, ...base }, ...(hand ? { hand: 90, targets: [['hand', 98, -4], ['farHand', 98, -4]] } : { targets: [] }) })
}
nordic('nordic-3', 73, true); nordic('nordic-4', 63, true)
/** Emekleme duruşu: diz kalçanın altında */
solve('dort', { lying: true, hip: { x: 0, y: -49.9 }, base: { torso: 80, neck: -10, hip: 80, knee: 90, ankle: -60 }, hand: 90, targets: [['hand', 60, -4], ['farHand', 60, -4]] })
/** Crunch: kalça ve ayak sabit */
solve('crunch', { lying: true, hip: { x: 0, y: -11 }, base: { torso: -90 }, foot: 90, targets: [['ball', 50, 0], ['farBall', 54, 0]] })
/** Asılı: el (0,0), omuz ve gövde elle; spine bel kıvrılması */
const hangSide = (name, x, y, torso, spine, neck) => {
  const c = torso + spine / 2, hip = { x: x - 50 * sin(c), y: y + 50 * cos(c) }
  solve(name, { hip, base: { torso, spine, neck }, hand: 180, targets: [['hand', 0, 0], ['farHand', 0, 0]] })
}
hangSide('as-0', -2, 56.2, 2, 0, -3); hangSide('as-1', -4, 56, -5, 5, -1); hangSide('as-2', -7, 55.6, -15, 15, 2); hangSide('as-3', -5, 55.9, -7, 7, 0)
