import { describe, expect, it } from 'vitest'
import { EXERCISES } from '../data/exercises'
import { drawBody } from './body'
import { centerOfMass, contactTargets, durationOf, sample, timeOfFrame, type Motion } from './motion'
import { anglesOf, BONE, buildBody, dist, LIMITS, partOf, pose, reach, spinePoint, type Body, type JointKey } from './rig'

const FPS = 60
const times = (m: Motion) => Array.from({ length: Math.ceil(durationOf(m) * FPS) }, (_, i) => i / FPS)
const sides = (b: Body) => [b.near, b.far]

describe.each(EXERCISES.map((e) => [e.name, e.motion] as const))('%s', (_name, m) => {
  const samples = times(m).map((t) => sample(m, t))

  it('uzuv boyları her karede sabit', () => {
    for (const { body } of samples) {
      for (const { arm, leg } of sides(body)) {
        expect(dist(arm.shoulder, arm.elbow)).toBeCloseTo(BONE.upperArm, 6)
        expect(dist(arm.elbow, arm.wrist)).toBeCloseTo(BONE.forearm, 6)
        expect(dist(leg.hip, leg.knee)).toBeCloseTo(BONE.thigh, 6)
        expect(dist(leg.knee, leg.ankle)).toBeCloseTo(BONE.shin, 6)
      }
    }
  })

  it('temas eden el ve ayak kaymaz', () => {
    const targets = contactTargets(m)
    for (const { body, pinned } of samples) {
      expect(dist(partOf(body, m.root.part), m.root.at)).toBeLessThan(0.01)
      m.contacts?.forEach((c, i) => {
        // Aynı ayak turun farklı anlarında farklı yere basabilir: en yakın temas noktasına bak
        const spots = targets.filter((_, k) => m.contacts![k]!.part === c.part)
        if (pinned.includes(c.part) && spots[0] !== undefined && c === m.contacts!.find((o) => o.part === c.part))
          expect(Math.min(...spots.map((s) => dist(partOf(body, c.part), s))), `temas ${i}`).toBeLessThan(0.05)
      })
    }
  })

  it('arkadan görünümde çizimin sol yarısı sağın birebir aynasıdır', () => {
    if (m.view !== 'back') return
    for (const { body } of samples.filter((_, i) => i % 6 === 0)) {
      expect(body.hip.x).toBeCloseTo(m.root.at.x, 6)
      const points = drawBody(body).flatMap((g) => g.shapes).flatMap(({ d }) => {
        const n = d.match(/-?\d+\.\d+/g)!.map(Number)
        if (d.includes('a')) return [[n[0]! + n[2]!, n[1]!]] // daire: merkezi
        return Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i]!, n[2 * i + 1]!])
      })
      for (const [x, y] of points) {
        const twin = points.some(([a, b]) => Math.abs(a! + x!) < 0.021 && Math.abs(b! - y!) < 0.021)
        expect(twin, `(${x}, ${y}) noktasının aynası yok`).toBe(true)
      }
    }
  })

  it('tekrarın ortasında durmaz: yalnızca başta ve en zor pozda yavaşlar', () => {
    if (m.still) return
    const speed = samples.map(({ body }, i) => {
      const next = samples[(i + 1) % samples.length]!.body
      return Math.max(...(['hip', 'hand', 'elbow', 'ball', 'farHand', 'farBall'] as const)
        .map((part) => dist(partOf(body, part), partOf(next, part))))
    })
    const slow = speed.map((v) => v < Math.max(...speed) * 0.1)
    const stops = slow.filter((v, i) => v && !slow[(i - 1 + slow.length) % slow.length]).length
    expect(stops).toBeLessThanOrEqual(2)
    expect(slow.filter(Boolean).length / FPS, 'duran süre').toBeLessThan(0.75)
  })

  it('eklemler sınırların dışına çıkmaz, ters bükülmez', () => {
    for (const { body } of samples) {
      const angles = anglesOf(body)
      for (const key of Object.keys(LIMITS) as JointKey[]) {
        const [min, max] = LIMITS[key]
        expect(angles[key], key).toBeGreaterThanOrEqual(min - 0.01)
        expect(angles[key], key).toBeLessThanOrEqual(max + 0.01)
      }
    }
  })

  it('hiçbir eklem zemine batmaz', () => {
    if (!m.ground) return
    for (const { body } of samples) {
      for (const { arm, leg } of sides(body)) {
        for (const p of [arm.elbow, arm.wrist, leg.knee, leg.ankle]) expect(p.y).toBeLessThan(-2.4)
        expect(leg.ball.y).toBeLessThan(0.05)
      }
    }
  })

  it('kareler arasında sıçrama yok, döngü başa yumuşak döner', () => {
    const loop = [...samples, samples[0]!]
    for (let i = 1; i < loop.length; i++) {
      for (const part of ['hip', 'hand', 'elbow', 'ball', 'farBall', 'farHand'] as const) {
        expect(dist(partOf(loop[i - 1]!.body, part), partOf(loop[i]!.body, part)), `${part} ${i / FPS}s`)
          // Adım atan ayak gerçekte de 3-4 m/sn'ye çıkar; diğerleri çok daha yavaştır
          .toBeLessThan(part === 'ball' ? 6.5 : 4)
      }
    }
  })

  // Yumuşatma ve kolların gecikmesi birkaç derece fark bırakır; fazlası yanlış yazılmış açı demektir.
  it('veri dosyasındaki açılar çözülen pozla uyuşur', () => {
    m.frames.forEach((f, i) => {
      const solved = anglesOf(sample(m, timeOfFrame(m, i) + (f.hold ?? 0) / 2).body)
      for (const key of Object.keys(LIMITS) as JointKey[]) {
        if (key !== 'clavicle') expect(Math.abs(solved[key] - f.pose[key]), `kare ${i} ${key}`).toBeLessThan(6)
      }
    })
  })

  it('parça sayısı ve sırası her karede aynı, yollar geçerli', () => {
    const shape = (b: Body) => drawBody(b).map((g) => [g.id, g.shapes.map((s) => s.tone + (s.muscle ?? ''))])
    const first = shape(samples[0]!.body)
    for (const { body } of samples) {
      expect(shape(body)).toEqual(first)
      for (const g of drawBody(body)) for (const s of g.shapes) expect(s.d).not.toMatch(/NaN|Infinity/)
    }
  })
})

describe('squat', () => {
  it('ağırlık merkezi hep ayağın üstünde kalır', () => {
    const m = EXERCISES.find((e) => e.id === 'squat')!.motion
    for (const t of times(m)) {
      const { body } = sample(m, t)
      const x = centerOfMass(body).x - body.near.leg.ankle.x
      expect(x, `${t}s`).toBeGreaterThan(0) // topuğun değil, ayak ortasının üstünde
      expect(x, `${t}s`).toBeLessThan(13)
    }
  })
})

describe('lunge', () => {
  it('ayak her savruluşta tek seferde hızlanıp yavaşlar, havada takılmaz', () => {
    const m = EXERCISES.find((e) => e.id === 'lunge')!.motion
    const feet = times(m).map((t) => partOf(sample(m, t).body, 'ball'))
    const speed = feet.map((p, i) => dist(p, feet[(i + 1) % feet.length]!))
    const air = speed.map((v) => v > 1.2)
    const swings = air.filter((v, i) => v && !air[(i - 1 + air.length) % air.length]).length
    expect(swings).toBe(2) // ileri ve geri
  })
})

describe('iskelet', () => {
  it('bel bükülünce gövde boyu yay üzerinde korunur', () => {
    let length = 0
    let prev = spinePoint({ x: 0, y: 0 }, 10, 50, 0, 0)
    for (let u = 0.5; u <= BONE.torso; u += 0.5) {
      const p = spinePoint({ x: 0, y: 0 }, 10, 50, u, 0)
      length += dist(prev, p)
      prev = p
    }
    expect(length).toBeCloseTo(BONE.torso, 1)
  })
  it('erişilemeyen hedefte kemik uzamaz', () => {
    const b = reach(buildBody(pose({}), 'side'), 'hand', { x: 500, y: 0 })
    expect(dist(b.near.arm.shoulder, b.near.arm.wrist)).toBeLessThanOrEqual(BONE.upperArm + BONE.forearm)
  })
})

describe('hareket verisi', () => {
  it.each(EXERCISES.map((e) => [e.name, e] as const))('%s eksiksiz', (_n, e) => {
    expect(e.steps.length).toBeGreaterThanOrEqual(3)
    expect(e.steps.length).toBeLessThanOrEqual(4)
    expect(e.primary.length).toBeGreaterThan(0)
    // Vurgulanan ana kaslardan en az biri seçilen görünümde çizilir
    const drawn = drawBody(sample(e.motion, 0).body).filter((g) => !g.far).flatMap((g) => g.shapes.map((s) => s.muscle))
    expect(e.primary.some((p) => drawn.includes(p))).toBe(true)
  })
})
