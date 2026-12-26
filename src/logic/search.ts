import type { Exercise } from '../data/exercises'

export interface Filter {
  text: string
  category: Exercise['category'] | null
  difficulty: Exercise['difficulty'] | null
  equipment: Exercise['equipment'] | null
}
export const NO_FILTER: Filter = { text: '', category: null, difficulty: null, equipment: null }

/** Türkçe karakter ve büyük/küçük harf fark etmez: "sinav" da "ŞINAV" da şınavı bulur. */
const fold = (s: string) =>
  s.toLocaleLowerCase('tr').replaceAll('ı', 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-/]/g, ' ')

export function findExercises(all: Exercise[], f: Filter): Exercise[] {
  const words = fold(f.text).split(/\s+/).filter(Boolean)
  return all.filter((e) => {
    const text = fold(`${e.name} ${e.nameEn}`)
    return words.every((w) => text.includes(w))
      && (!f.category || e.category === f.category)
      && (!f.difficulty || e.difficulty === f.difficulty)
      && (!f.equipment || e.equipment === f.equipment)
  })
}
