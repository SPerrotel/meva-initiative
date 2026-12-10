// The "online" badge, fed by the Realtime Database /status entries.
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { logout, registerUser } from './auth.mjs'
import { expect, test } from './fixtures.mjs'

const { emulators } = JSON.parse(readFileSync('firebase.json', 'utf8'))
const { projects } = JSON.parse(readFileSync('.firebaserc', 'utf8'))

// Straight to the emulator, bypassing the security rules (`Bearer owner`).
async function statusRequest(uid, options = {}) {
  const url = `http://localhost:${emulators.database.port}/status/${uid}.json?ns=${projects.dev}-default-rtdb`
  const response = await fetch(url, { ...options, headers: { Authorization: 'Bearer owner' } })
  expect(response.ok).toBe(true)
  return response.json()
}

const seedStatus = (pseudo, lastSeen) =>
  statusRequest(`e2e-${randomUUID()}`, { method: 'PUT', body: JSON.stringify({ online: true, pseudo, lastSeen }) })

test('the badge ignores a status left online long ago', async ({ page }) => {
  const fresh = `Present-${randomUUID().slice(0, 6)}`
  const stale = `Parti-${randomUUID().slice(0, 6)}`
  await seedStatus(stale, Date.now() - 20 * 24 * 60 * 60 * 1000)
  await seedStatus(fresh, Date.now())

  await page.goto('/')

  await expect(page.locator('#presence-user-list')).toContainText(fresh)
  await expect(page.locator('#presence-user-list')).not.toContainText(stale)
})

test('an open page keeps refreshing its presence status', async ({ page }) => {
  await page.clock.install()
  const uid = await registerUser(page)
  await expect.poll(async () => (await statusRequest(uid))?.online).toBe(true)
  const { lastSeen } = await statusRequest(uid)

  await page.clock.fastForward('05:00')

  await expect.poll(async () => (await statusRequest(uid)).lastSeen).toBeGreaterThan(lastSeen)
})

test('signing out sets the presence status offline', async ({ page }) => {
  const uid = await registerUser(page)
  await expect.poll(async () => (await statusRequest(uid))?.online).toBe(true)

  await logout(page)

  await expect.poll(async () => (await statusRequest(uid)).online).toBe(false)
})

test('the badge shows a pseudo containing markup as text', async ({ page }) => {
  const pseudo = `<b data-injected>${randomUUID().slice(0, 6)}</b>`
  await seedStatus(pseudo, Date.now())

  await page.goto('/')

  await expect(page.locator('#presence-user-list')).toContainText(pseudo)
  await expect(page.locator('#presence-user-list [data-injected]')).toHaveCount(0)
})
