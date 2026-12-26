import { describe, expect, it } from 'vitest'
import { EXERCISES } from '../data/exercises'
import { drawBody } from './body'
import { contactTargets, durationOf, sample, timeOfFrame, type Motion } from './motion'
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
        if (pinned.includes(c.part)) expect(dist(partOf(body, c.part), targets[i]!)).toBeLessThan(0.05)
      })
    }
  })

  it('arkadan görünümde gövde yana kaymaz, iki kol simetriktir', () => {
    if (m.view !== 'back') return
    for (const { body } of samples) {
      expect(Math.abs(body.hip.x)).toBeLessThan(0.05)
      expect(body.near.arm.elbow.x).toBeCloseTo(-body.far.arm.elbow.x, 1)
    }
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
        expect(dist(partOf(loop[i - 1]!.body, part), partOf(loop[i]!.body, part)), `${part} ${i / FPS}s`).toBeLessThan(4)
      }
    }
  })

  it('veri dosyasındaki açılar çözülen pozla uyuşur', () => {
    m.frames.forEach((f, i) => {
      const solved = anglesOf(sample(m, timeOfFrame(m, i)).body)
      for (const key of Object.keys(LIMITS) as JointKey[]) {
        if (key !== 'clavicle') expect(Math.abs(solved[key] - f.pose[key]), `kare ${i} ${key}`).toBeLessThan(3)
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
