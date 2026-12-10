// The local copy (offline fallback) is a bonus: Safari's localStorage quota is small, and event images are stored as
// data URIs in Firestore. Failing to keep the copy must never lose the data just read.
import { randomUUID } from 'node:crypto'
import { seedDoc } from './emulator.mjs'
import { expect, test } from './fixtures.mjs'

const IMAGE = `data:image/jpeg;base64,${'A'.repeat(1000)}`

// Far in the future, so it never shows up in the months other tests display.
const seedEvent = (title) =>
  seedDoc('events', {
    title: { stringValue: title },
    location: { stringValue: 'MEVA' },
    startDate: { stringValue: '2099-12-31' },
    imageUrl: { stringValue: IMAGE },
  })

test('calendar shows the events when the local copy exceeds the storage quota', async ({ page }) => {
  const title = `Tournoi e2e ${randomUUID()}`
  await seedEvent(title)
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('meva_')) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError')
      setItem.call(this, key, value)
    }
  })
  await page.goto('/calendrier')

  await expect(page.locator('#events-list')).toContainText(title)
})

test('local copy of the events leaves out their embedded images', async ({ page }) => {
  const title = `Tournoi e2e ${randomUUID()}`
  const id = await seedEvent(title)
  await page.goto('/calendrier')
  await expect(page.locator('#events-list')).toContainText(title)

  const copy = await page.evaluate((id) => JSON.parse(localStorage.getItem('meva_events')).find((e) => e.id === id), id)
  expect(copy).toMatchObject({ title, imageUrl: '' })
})
