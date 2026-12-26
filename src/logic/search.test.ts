import { expect, it } from 'vitest'
import { EXERCISES } from '../data/exercises'
import { findExercises, NO_FILTER } from './search'

const find = (f: Partial<typeof NO_FILTER>) => findExercises(EXERCISES, { ...NO_FILTER, ...f }).map((e) => e.id)

it('boş aramada hepsi gelir', () => expect(find({})).toHaveLength(EXERCISES.length))
it.each(['elmas şınav', 'ELMAS ŞINAV', 'elmas sinav', 'Diamond push up', 'şınav elmas'])('"%s" elmas şınavı bulur', (text) =>
  expect(find({ text })).toEqual(['elmas-sinav']))
it('büyük I ve İ doğru eşleşir', () => {
  expect(find({ text: 'EĞİMLİ' })).toEqual(['egimli-sinav'])
  expect(find({ text: 'SINAV' }).length).toBeGreaterThan(5)
})
it('süzgeçler birlikte çalışır', () => {
  expect(find({ category: 'push', equipment: 'parallel' })).toEqual(['paralel-dip'])
  expect(find({ text: 'şınav', difficulty: 1 })).toEqual(['duvar-sinavi', 'egimli-sinav', 'diz-sinavi'])
  expect(find({ category: 'legs', equipment: 'bar' })).toEqual([])
})
