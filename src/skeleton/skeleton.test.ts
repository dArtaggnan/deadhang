import { describe, expect, it } from 'vitest'
import { EXERCISES } from '../data/exercises'
import { FRAMES } from '../data/frames'
import { drawBody } from './body'
import { measureBox } from './Figure'
import { HANDS } from './hands'
import { centerOfMass, contactTargets, durationOf, mirrored, sample, timeOfFrame, type Motion } from './motion'
import { along, anglesOf, BONE, buildBody, dist, floorUnder, FOOT, HEEL, LIMITS, partOf, pose, reach, seeFront, spinePoint, type Arm, type Body, type JointKey, type Leg } from './rig'

const FPS = 60
const times = (m: Motion) => Array.from({ length: Math.ceil(durationOf(m) * FPS) }, (_, i) => i / FPS)
/** Önden görünümde kemikler ekranda kısalır; gerçek boy derinlikle birlikte ölçülür. */
const boneLengths = ({ shoulder, elbow, wrist, deep }: Arm) => {
  const [s, e, w] = deep?.z ?? [0, 0, 0]
  return [Math.hypot(dist(shoulder, elbow), e - s), Math.hypot(dist(elbow, wrist), w - e)] as const
}
const legLengths = ({ hip, knee, ankle, deep }: Leg) => {
  const [h, k, a] = deep?.z ?? [0, 0, 0]
  return [Math.hypot(dist(hip, knee), k - h), Math.hypot(dist(knee, ankle), a - k)] as const
}
/** İzleyene doğru hareket de harekettir */
const depth = (b: Body, part: string) => (part === 'elbow' ? b.near.arm.deep?.z[1] : part === 'hand' ? b.near.arm.deep?.z[2] : 0) ?? 0
const back = (b: Body) => spinePoint(b.hip, b.torso, b.spine, 25, 0)
const sides = (b: Body) => [b.near, b.far]

describe.each(EXERCISES.map((e) => [e.name, e.motion] as const))('%s', (_name, m) => {
  const samples = times(m).map((t) => sample(m, t))

  it('uzuv boyları her karede sabit', () => {
    for (const { body } of samples) {
      for (const { arm, leg } of sides(body)) {
        const [upper, fore] = boneLengths(arm)
        expect(upper).toBeCloseTo(BONE.upperArm, 6)
        expect(fore).toBeCloseTo(BONE.forearm, 6)
        if (body.view === 'front') continue // bacaklar arkada, gövde çizgisi üzerinde
        const [thigh, shin] = legLengths(leg)
        expect(thigh).toBeCloseTo(BONE.thigh, 6)
        expect(shin).toBeCloseTo(BONE.shin, 6)
      }
    }
  })

  it('temas eden el ve ayak kaymaz', () => {
    const targets = contactTargets(m)
    for (const { body, pinned, lift, root } of samples) {
      if (!m.travel) expect(dist(root, { x: m.root.at.x, y: m.root.at.y - lift })).toBeLessThan(1e-9)
      expect(dist(partOf(body, m.root.part), root)).toBeLessThan(0.01)
      m.contacts?.forEach((c, i) => {
        // Aynı ayak turun farklı anlarında farklı yere basabilir: en yakın temas noktasına bak
        const spots = targets.filter((_, k) => m.contacts![k]!.part === c.part)
        if (pinned.includes(c.part) && spots[0] !== undefined && c === m.contacts!.find((o) => o.part === c.part))
          expect(Math.min(...spots.map((s) => dist(partOf(body, c.part), s))), `temas ${i}`).toBeLessThan(0.05)
      })
    }
  })

  it('ayakta önden görünümde yere basan ayak kaymaz', () => {
    if (m.view !== 'stand') return
    /** Ayakların bastığı yerler: zıplamada kapalı ve açık duruş */
    const spots = m.frames.filter((f) => f.pose.rise <= HEEL).map((f) => f.pose.step)
    for (const { body } of samples) {
      const { step, rise } = body.path!
      if (m.quick) {
        if (rise <= HEEL) expect(Math.min(...spots.map((s) => Math.abs(s - step)))).toBeLessThan(1)
        continue
      }
      expect([step, rise]).toEqual([0, 0])
      for (const [side, foot] of [[body.near, m.stance!.near], [body.far, m.stance!.far]] as const) {
        expect(dist(side.leg.ankle, { x: foot.x, y: -FOOT.sole })).toBeLessThan(0.05)
        expect(Math.abs(side.leg.deep!.z[2])).toBeLessThan(0.05)
      }
    }
  })

  it('önden görünümde eller verilen yerden ayrılmaz', () => {
    if (m.view !== 'front') return
    for (const { body } of samples) {
      for (const [side, grip] of [[body.near, m.grips!.near], [body.far, m.grips!.far]] as const) {
        const [x, y, z] = seeFront([grip.x, -4, grip.z])
        expect(dist(side.arm.wrist, { x, y })).toBeLessThan(0.3)
        expect(Math.abs(side.arm.deep!.z[2] - z)).toBeLessThan(0.3)
      }
    }
  })

  it('el ve ayak duvarın veya sehpanın içine girmez', () => {
    for (const p of m.props ?? []) {
      for (const { body } of samples) {
        for (const q of [body.near.arm.elbow, body.near.arm.wrist, body.near.leg.knee, body.near.leg.ball, body.hip]) {
          if (p.kind === 'wall') expect(p.left ? p.x - q.x : q.x - p.x).toBeLessThan(-2)
          if (p.kind === 'bench' && q.x > p.x && q.x < p.x + p.w) expect(q.y).toBeLessThanOrEqual(-p.top + 0.05)
        }
      }
    }
  })

  it('arkadan ve ayakta görünümde çizimin sol yarısı sağın birebir aynasıdır', () => {
    if (!mirrored(m) || m.view === 'front') return
    for (const { body } of samples.filter((_, i) => i % 6 === 0)) {
      expect(body.hip.x).toBeCloseTo(0, 6)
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

  it('tekrarın ortasında durmaz: yalnızca bekleme yazılan dönüşlerde yavaşlar', () => {
    if (m.still) return
    const speed = samples.map(({ body }, i) => {
      const next = samples[(i + 1) % samples.length]!.body
      return Math.max(...(['hip', 'hand', 'elbow', 'ball', 'farHand', 'farBall'] as const)
        .map((part) => Math.hypot(dist(partOf(body, part), partOf(next, part)), depth(body, part) - depth(next, part))),
        // Yalnızca omurganın kıvrıldığı hareket (kedi-deve): sırtın ortası
        body.view === 'side' ? dist(back(body), back(next)) : 0)
    })
    // Turun son karesi 1/60 saniyeden kısa olabilir
    speed[speed.length - 1]! /= durationOf(m) * FPS - (speed.length - 1)
    if (m.quick) {
      // Hızlı harekette tepe hız çok yüksektir; dinlenik an mutlak hıza göre sayılır
      expect(speed.filter((v) => v < 0.25).length / speed.length, 'duran oran').toBeLessThan(0.25)
      return
    }
    const slow = speed.map((v) => v < Math.max(...speed) * 0.1)
    const stops = slow.filter((v, i) => v && !slow[(i - 1 + slow.length) % slow.length]).length
    const turns = m.frames.filter((f) => f.hold).length
    expect(turns).toBeLessThanOrEqual(m.twoSided ? 4 : m.jump ? 3 : 2) // iki yana çalışan harekette iki tur, zıplamada bir de iniş
    expect(stops).toBeLessThanOrEqual(turns + (m.jump ? 1 : 0)) // zıplamanın tepesinde beden kısa bir an asılı kalır
    expect(slow.filter(Boolean).length / FPS, 'duran süre').toBeLessThan(0.375 * turns + 0.001)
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
      // Çaprazdan görünümde yükseklik, noktanın altındaki zemine göre ölçülür
      if (body.solid) {
        for (const { elbow, wrist, knee, ankle } of [body.solid.near, body.solid.far])
          for (const q of [elbow, wrist, knee, ankle]) expect(q[1] - floorUnder(q)[1]).toBeLessThan(-2.4)
        continue
      }
      for (const { arm, leg } of sides(body)) {
        for (const p of [arm.elbow, arm.wrist, leg.knee, leg.ankle]) expect(p.y).toBeLessThan(-2.4)
        expect(leg.ball.y).toBeLessThan(0.1)
      }
    }
  })

  it('kareler arasında sıçrama yok, döngü başa yumuşak döner', () => {
    const loop = [...samples, samples[0]!]
    for (let i = 1; i < loop.length; i++) {
      for (const part of ['hip', 'hand', 'elbow', 'ball', 'farBall', 'farHand'] as const) {
        expect(dist(partOf(loop[i - 1]!.body, part), partOf(loop[i]!.body, part)), `${part} ${i / FPS}s`)
          // Zıplarken kollar 6-7 m/sn ile savrulur. Adım atan ayak gerçekte de 3-4 m/sn'ye çıkar; diğerleri çok daha yavaştır
          .toBeLessThan(m.quick ? 13 : part === 'ball' ? 6.5 : m.jump ? 12 : part === 'farBall' ? 6.5 : 4)
      }
    }
  })

  // Yumuşatma ve kolların gecikmesi birkaç derece fark bırakır (hızlı zıplamada daha çok); fazlası yanlış yazılmış açı demektir.
  it('veri dosyasındaki açılar çözülen pozla uyuşur', () => {
    m.frames.forEach((f, i) => {
      const solved = anglesOf(sample(m, timeOfFrame(m, i) + (f.hold ?? 0) / 2).body)
      const keys = m.view === 'front' ? (['torso', 'sway'] as const) : m.view === 'stand' ? (['torso', 'sway', 'shift', 'drop', 'depth', 'step', 'rise'] as const) : m.view === 'sit' ? (['torso', 'twist'] as const) : m.view === 'tilt' ? (['sway', 'neck'] as const) : m.view === 'quarter' ? (['torso', 'neck'] as const) : (Object.keys(LIMITS) as JointKey[])
      for (const key of keys) {
        if (m.travel && (key === 'shift' || key === 'drop')) continue // kök noktanın yolu; ayrı denetlenir
        if (key !== 'clavicle') expect(Math.abs(solved[key] - f.pose[key]), `kare ${i} ${key}`).toBeLessThan(m.jump || m.quick ? (/houlder|lbow/.test(key) ? 18 : 8) : 6)
      }
    })
  })

  it('barı üstten tutan elin başparmağı içe, öbür ele bakar', () => {
    if (m.view !== 'back') return
    expect(m.hand).toBe('over')
    // Başparmak, dört parmaktan sonra gelen son parmaktır
    const [, tip] = HANDS.over.fingers.at(-1)!
    for (const { near, far } of samples.map((s) => s.body)) {
      const thumbs = [near.arm, far.arm].map((a) => along(a.wrist, a.hand, tip[0], tip[1], a.s))
      expect(dist(thumbs[0]!, thumbs[1]!)).toBeLessThan(dist(near.arm.wrist, far.arm.wrist) - 4)
    }
  })

  it('kaslar bir kareden diğerine yer değiştirmez', () => {
    if (!samples[0]!.body.solid) return
    const area = (p: number[][]) => Math.abs(p.reduce((sum, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]!; return sum + x! * b! - a! * y! }, 0)) / 2
    const read = (b: Body) => drawBody(b).flatMap((g) => g.shapes.filter((s) => s.muscle).map((s) => {
      const n = s.d.match(/-?\d+\.\d+/g)!.map(Number)
      const points = Array.from({ length: Math.floor((n.length - 2) / 6) }, (_, i) => [n[6 * i + 6]!, n[6 * i + 7]!])
      return { key: `${g.id} ${s.muscle}`, size: points.length ? area(points) : 0, x: points.reduce((v, p) => v + p[0]!, 0) / points.length, y: points.reduce((v, p) => v + p[1]!, 0) / points.length }
    }))
    let last = read(samples.at(-1)!.body)
    for (const { body } of samples) {
      const now = read(body)
      now.forEach((q, i) => {
        const p = last[i]!
        // Köşeden dönüp kaybolan ince parçalar sayılmaz
        if (q.size > 6 && p.size > 6) expect(Math.hypot(q.x - p.x, q.y - p.y), q.key).toBeLessThan(6)
      })
      last = now
    }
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

// Kaldıysa: npm run frames
it.each(EXERCISES.map((e) => [e.id, e.motion] as const))('%s: önceden hesaplanan çerçeve güncel', (id, m) => {
  const { x, y, w, h } = measureBox(m)
  ;[x, y, w, h].forEach((v, i) => expect(FRAMES[id]![i]).toBeCloseTo(v, 1))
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

describe('jump squat', () => {
  const m = EXERCISES.find((e) => e.id === 'jump-squat')!.motion
  it('ayaklar yerden kesilir ve yere geri basar', () => {
    const lifts = times(m).map((t) => sample(m, t).lift)
    expect(Math.max(...lifts)).toBeGreaterThan(10)
    expect(lifts.filter((l) => l === 0).length / lifts.length).toBeGreaterThan(0.6)
  })
  it('kalkışta ve inişte kalçanın hızı sıçramaz', () => {
    const hip = times(m).map((t) => sample(m, t).body.hip.y)
    const speed = hip.map((y, i) => y - hip[(i - 1 + hip.length) % hip.length]!)
    speed.forEach((v, i) => expect(Math.abs(v - speed[(i - 1 + speed.length) % speed.length]!), `${i / FPS}s`).toBeLessThan(1.4))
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
