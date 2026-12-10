// Past tournaments stay marked in the calendars: picking their day must show them, closed to registration.
import { randomUUID } from 'node:crypto'
import { registerUser } from './auth.mjs'
import { seedDoc } from './emulator.mjs'
import { expect, test } from './fixtures.mjs'

// Long ago, so it never shows up in the months other tests display.
const DAY = '2001-03-15'
const seedPastEvent = (title) =>
  seedDoc('events', { title: { stringValue: title }, location: { stringValue: 'MEVA' }, startDate: { stringValue: DAY } })

for (const { name, path, list, item } of [
  { name: 'calendar page', path: '/calendrier', list: '#events-list', item: 'a' },
  { name: 'home page', path: '/', list: '#events-grid', item: ':scope > div' },
]) {
  test(`${name} shows a past tournament only once its day is picked`, async ({ page }) => {
    const title = `Tournoi passé e2e ${randomUUID()}`
    await seedPastEvent(title)
    // A few days after the tournament, so the calendar opens on its month.
    await page.clock.setFixedTime(new Date(2001, 2, 20))
    await page.goto(path)
    const day = page.locator(`button[data-date="${DAY}"]`)
    await expect(day).toBeVisible()
    await expect(page.locator(list)).not.toContainText('Chargement')
    await expect(page.locator(list)).not.toContainText(title)

    await day.click()

    await expect(page.locator(list).locator(item).filter({ hasText: title })).toContainText('Terminé')
  })
}

test('the page of a past tournament does not offer to register', async ({ page }) => {
  await registerUser(page)
  const eventId = await seedPastEvent(`Tournoi passé e2e ${randomUUID()}`)

  await page.goto(`/evenement?id=${eventId}`)

  await expect(page.getByRole('button', { name: 'Tournoi terminé' })).toBeDisabled()
  await expect(page.locator('#btn-participate')).toHaveCount(0)
})

test('the profile does not offer to unregister from a past tournament', async ({ page }) => {
  const uid = await registerUser(page)
  const eventId = await seedPastEvent(`Tournoi passé e2e ${randomUUID()}`)
  await seedDoc('registrations', { eventId: { stringValue: eventId }, userId: { stringValue: uid } }, `${eventId}_${uid}`)

  await page.goto('/profil')

  await expect(page.locator('#my-tournaments-list')).toContainText('Terminé')
  await expect(page.locator('.btn-cancel-reg')).toHaveCount(0)
})
