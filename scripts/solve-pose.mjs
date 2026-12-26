// Yazım yardımcısı: el ve ayak yerlerinden eklem açılarını bulur.
// Çıkan açılar src/data/motions.ts dosyasına elle yazılır. Çalıştır: node scripts/solve-pose.mjs
import { BONE, anglesOf, ballFrom, buildBody, pose, reach } from '../src/skeleton/rig.ts'

const sin = (d) => Math.sin((d * Math.PI) / 180)
const cos = (d) => Math.cos((d * Math.PI) / 180)
const round = (o) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => Math.abs(v) > 0.04).map(([k, v]) => [k, Math.round(v * 10) / 10]))

/** hand/foot: elin ve ayağın mutlak açısı; targets: [parça, x, y] */
function solve(name, { hip, base, hand, foot, farFoot, targets, view = 'side' }) {
  let b = buildBody(pose(base), view, hip)
  for (const side of ['near', 'far']) {
    if (hand !== undefined) b[side].arm.hand = hand
    const f = side === 'far' ? (farFoot ?? foot) : foot
    if (f !== undefined) {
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

const hang = (name, drop, clavicle, legs = 1) =>
  solve(name, {
    hip: { x: 0, y: drop + 49 + BONE.clavicle * sin(clavicle) }, view: 'back', hand: 180,
    base: { clavicle, shoulder: 150, elbow: 20, hip: legs }, targets: [['hand', 40, 0], ['farHand', -40, 0]],
  })
hang('bar-asılı', 51.6, 24)
hang('bar-kürek', 49.5, 12)
hang('bar-orta', 34, 2)
hang('bar-üst', 14, -4)
hang('bar-iniş', 33, 6)
