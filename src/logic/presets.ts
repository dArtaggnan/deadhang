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
}

export const GOAL_PRESETS: GoalPreset[] = [
  { key: 'water', label: 'Su', kind: 'water', name: 'Su', unit: 'ml', target: 2000, quickAdds: [250, 500] },
  { key: 'steps', label: 'Yürüyüş (adım)', kind: 'steps', name: 'Yürüyüş', unit: 'adım', target: 8000, quickAdds: [1000, 2500] },
  { key: 'walk', label: 'Yürüyüş (dakika)', kind: 'walk', name: 'Yürüyüş', unit: 'dk', target: 30, quickAdds: [10, 15] },
  { key: 'calories', label: 'Kalori', kind: 'calories', name: 'Kalori', unit: 'kcal', target: null, quickAdds: [100, 250] },
  { key: 'sleep', label: 'Uyku', kind: 'sleep', name: 'Uyku', unit: 'saat', target: 8, quickAdds: [7, 0.5] },
  { key: 'pushup', label: 'Şınav', kind: 'movement', name: 'Şınav', unit: 'tekrar', target: 50, quickAdds: [10, 5] },
  { key: 'pullup', label: 'Barfiks', kind: 'movement', name: 'Barfiks', unit: 'tekrar', target: 20, quickAdds: [5, 1] },
  { key: 'movement', label: 'Başka hareket', kind: 'movement', name: '', unit: 'tekrar', target: null, quickAdds: [10] },
  { key: 'custom', label: 'Kendi hedefim', kind: 'custom', name: '', unit: '', target: null, quickAdds: [1] },
]
