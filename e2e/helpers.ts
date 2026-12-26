import type { Page } from '@playwright/test'

/** Hazır bir türden hedef ekler ve Bugün ekranına döner; target verilirse hedef sayısını değiştirir. */
export async function addGoal(page: Page, preset: string, target?: string) {
  await page.goto('#/hedefler/yeni')
  await page.getByRole('link', { name: preset, exact: true }).click()
  if (target) await page.getByLabel('Günlük hedef').fill(target)
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await page.getByRole('link', { name: 'Hedef ekle' }).waitFor()
  await page.goto('#/')
  await page.getByRole('heading', { name: 'Hedefler' }).waitFor()
}

/** Haftalık hazır programı uygular. */
export async function useTemplate(page: Page, name: string) {
  await page.goto('#/program/hazir')
  await page.getByRole('button', { name: `${name} programını kullan` }).click()
  await page.getByRole('heading', { name: 'Program', exact: true }).waitFor()
}
