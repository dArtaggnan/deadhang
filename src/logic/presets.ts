import { EXERCISES } from '../data/exercises'
import type { GoalKind } from './goals'

export interface GoalPreset {
  key: string
  label: string
  kind: GoalKind
  name: string
  unit: string
  /** null: sayıyı kullanıcı belirler, öneri gösterilmez */
  target: number | null
  quickAdds: number[]
  /** Antrenmandan sayılmak üzere hazır işaretli gelen hareketler */
  exerciseIds?: string[]
}

/** Hedefin birimine uyan hareketler: tekrar hedefine saniye, saniye hedefine tekrar karışmasın. */
export const countableFor = (unit: string) =>
  EXERCISES.filter((e) => e.measure === (/^(sn|saniye)/i.test(unit.trim()) ? 'seconds' : 'reps'))

/** 1. sürümde açılmış hareket hedeflerini adından tanıyıp antrenmana bağlar. */
export const linkByName = (name: string) =>
  EXERCISES.filter((e) => e.name.toLocaleLowerCase('tr') === name.trim().toLocaleLowerCase('tr')).map((e) => e.id)

export const GOAL_PRESETS: GoalPreset[] = [
  { key: 'water', label: 'Su', kind: 'water', name: 'Su', unit: 'ml', target: 2000, quickAdds: [250, 500] },
  { key: 'steps', label: 'Yürüyüş (adım)', kind: 'steps', name: 'Yürüyüş', unit: 'adım', target: 8000, quickAdds: [1000, 2500] },
  { key: 'walk', label: 'Yürüyüş (dakika)', kind: 'walk', name: 'Yürüyüş', unit: 'dk', target: 30, quickAdds: [10, 15] },
  { key: 'calories', label: 'Kalori', kind: 'calories', name: 'Kalori', unit: 'kcal', target: null, quickAdds: [100, 250] },
  { key: 'sleep', label: 'Uyku', kind: 'sleep', name: 'Uyku', unit: 'saat', target: 8, quickAdds: [7, 0.5] },
  // Yerde tam gövdeyle yapılan şınavlar; duvar, eğimli, diz ve pike isteyene kalır
  { key: 'pushup', label: 'Şınav', kind: 'movement', name: 'Şınav', unit: 'tekrar', target: 50, quickAdds: [10, 5],
    exerciseIds: ['sinav', 'genis-sinav', 'elmas-sinav', 'decline-sinav', 'archer-sinav'] },
  { key: 'pullup', label: 'Barfiks', kind: 'movement', name: 'Barfiks', unit: 'tekrar', target: 20, quickAdds: [5, 1],
    exerciseIds: ['barfiks', 'chin-up', 'genis-barfiks', 'l-sit-barfiks', 'archer-barfiks'] },
  { key: 'movement', label: 'Başka hareket', kind: 'movement', name: '', unit: 'tekrar', target: null, quickAdds: [10] },
  { key: 'custom', label: 'Kendi hedefim', kind: 'custom', name: '', unit: '', target: null, quickAdds: [1] },
]
