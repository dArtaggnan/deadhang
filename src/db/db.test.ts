import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createBackup, parseBackup, restoreBackup } from './backup'
import { addEntry, createGoal, db, removeEntry, updateGoal, type GoalDraft } from './db'

const draft: GoalDraft = {
  kind: 'water', name: 'Su', unit: 'ml', quickAdds: [250], target: 2000, weekdays: [0, 1, 2, 3, 4, 5, 6],
}
beforeEach(() => Promise.all(db.tables.map((t) => t.clear())))

describe('hedef sürümleri', () => {
  it('aynı gün düzenleme yeni sürüm açmaz, sonraki gün açar', async () => {
    const id = await createGoal(draft, '2026-12-01')
    await updateGoal(id, { ...draft, target: 2500 }, '2026-12-01')
    expect(await db.goalVersions.toArray()).toMatchObject([{ from: '2026-12-01', target: 2500 }])
    await updateGoal(id, { ...draft, target: 3000 }, '2026-12-05')
    expect(await db.goalVersions.count()).toBe(2)
  })
  it('yalnızca ad değişirse sürüm açmaz', async () => {
    const id = await createGoal(draft, '2026-12-01')
    await updateGoal(id, { ...draft, name: 'İçme suyu' }, '2026-12-05')
    expect(await db.goalVersions.count()).toBe(1)
    expect((await db.goals.get(id))?.name).toBe('İçme suyu')
  })
})

describe('yedek', () => {
  it('dışa ve içe aktarma veriyi aynen geri getirir, sonradan eklenenin yerine geçer', async () => {
    const id = await createGoal(draft, '2026-12-01')
    await addEntry(id, '2026-12-01', 250)
    const text = JSON.stringify(await createBackup())
    const extra = await addEntry(id, '2026-12-02', 999)
    await createGoal({ ...draft, name: 'Fazla' }, '2026-12-02')
    await restoreBackup(parseBackup(text))
    expect((await createBackup()).data).toEqual(JSON.parse(text).data)
    await removeEntry(extra)
    expect(await db.entries.count()).toBe(1)
  })
  it.each([
    ['bozuk metin', 'abc', /okunamadı/],
    ['başka uygulama', '{"app":"x"}', /yedeği değil/],
    ['yeni sürüm', '{"app":"deadhang","format":99,"data":{}}', /güncelle/],
    ['eksik alan', '{"app":"deadhang","format":1,"data":{"goals":[{"id":"a"}],"goalVersions":[],"entries":[]}}', /bozuk/],
  ])('reddeder: %s', (_ad, text, message) => expect(() => parseBackup(text)).toThrow(message))
})
