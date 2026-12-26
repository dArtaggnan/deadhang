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
const prone = (name, shoulderHeight, foot, handX) => {
  const b = ballFrom(zero, foot)
  const slope = (Math.asin((shoulderHeight - b.y) / bodyLength) * 180) / Math.PI
  const hip = { x: -b.x + 87 * cos(slope), y: -b.y - 87 * sin(slope) }
  solve(name, { hip, base: { torso: 90 - slope, neck: -12, ankle: foot - slope }, foot, hand: 90, targets: [['hand', handX, -4], ['farHand', handX + 4, -6]] })
}
prone('sinav-ust', 60.3, 22, 131)
prone('sinav-alt', 26, 22, 131)
prone('plank', 34.4, 24, 150)

const step = (name, x, y, torso, footX, foot, lift, farFoot) => {
  const n = ballFrom({ x: footX, y: -8 - lift }, foot)
  solve(name, { hip: { x, y: -y }, base: { torso }, foot, farFoot, targets: [['ball', n.x, n.y], ['farBall', 17, -2]] })
}
step('hamle-ust', 0, 94.9, 0, 0, 90, 0, 90)
step('hamle-adim', 26, 91.5, 2, 58, 86, 13, 62)
step('hamle-bas', 54, 74, 4, 104, 90, 0, 36)
step('hamle-dip', 60, 52, 5, 104, 90, 0, 27)

const hang = (name, drop, clavicle) =>
  solve(name, {
    hip: { x: 0, y: drop + 49 + BONE.clavicle * sin(clavicle) }, view: 'back', hand: 180,
    base: { clavicle, shoulder: 150, elbow: 20 }, targets: [['hand', 40, 0], ['farHand', -40, 0]],
  })
hang('barfiks-alt', 52, 22)
hang('barfiks-ust', 15, -2)
