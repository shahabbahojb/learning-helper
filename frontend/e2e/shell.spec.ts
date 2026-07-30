import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/setup-status', route => route.fulfill({ json: { setupRequired: false } }))
  await page.route('**/api/auth/me', route => route.fulfill({ json: { id: 'owner', displayName: 'Shahab Developer', email: 'owner@example.test', locale: 'en', timeZone: 'Asia/Tehran' } }))
  await page.route('**/api/topics?**', route => route.fulfill({ json: { items: [{
    id: '019faecc-cfe3-7742-a2c3-e63abc7d6425', title: 'PostgreSQL index selectivity', slug: 'postgresql-index-selectivity', icon: '🐘',
    status: 'Learning', priority: 'High', confidence: 2, updatedAt: new Date().toISOString(), categoryName: 'Databases', tags: [], version: 2,
  }], page: 1, pageSize: 6, totalCount: 1 } }))
})

test('shows a useful private dashboard and topic navigation', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Welcome back, Shahab/i })).toBeVisible()
  await expect(page.getByText('PostgreSQL index selectivity')).toBeVisible()
  await expect(page.getByRole('link', { name: /New topic/i }).first()).toBeVisible()
})

test('keeps navigation touch-accessible on iPad', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'ipad')
  await page.goto('/')
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible()
  await expect(page.getByRole('button', { name: /New topic/i }).first()).toBeVisible()
})
