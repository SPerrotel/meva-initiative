// What a player types (pseudo, e-mail) is displayed as text wherever other people read it, never as HTML.
import { randomUUID } from 'node:crypto'
import { expect, test } from './admin.mjs'
import { seedDoc, seedEvent } from './emulator.mjs'

const markup = () => `<b data-injected>${randomUUID().slice(0, 6)}</b>`

// A player registered to a new event, both written straight to the emulator.
async function seedRegisteredPlayer() {
  const pseudo = markup()
  const email = `${markup()}@example.test`
  const uid = await seedDoc('users', { pseudo: { stringValue: pseudo }, email: { stringValue: email } })
  const eventId = await seedEvent(`Tournoi e2e ${randomUUID()}`, [uid])
  await seedDoc(
    'registrations',
    { eventId: { stringValue: eventId }, userId: { stringValue: uid }, seats: { integerValue: '1' } },
    `${eventId}_${uid}`,
  )
  return { pseudo, email, uid, eventId }
}

test('the event page shows a registered pseudo as text', async ({ page }) => {
  const { pseudo, eventId } = await seedRegisteredPlayer()

  await page.goto(`/evenement?id=${eventId}`)

  await expect(page.getByRole('listitem').filter({ hasText: pseudo })).toBeVisible()
  await expect(page.locator('[data-injected]')).toHaveCount(0)
})

test('the hall of fame shows a player name as text', async ({ page }) => {
  const name = markup()
  await seedDoc('league_scores', {
    store: { stringValue: 'SoukoGames' },
    playerName: { stringValue: name },
    weekNumber: { integerValue: '1' },
    games: { integerValue: '1' },
    wins: { integerValue: '0' },
    total: { integerValue: '1' },
  })

  await page.goto('/hall-of-fame')

  await expect(page.locator('#leaderboard-body')).toContainText(name)
  await expect(page.locator('[data-injected]')).toHaveCount(0)
})

test('the admin dashboard shows pseudos and e-mails as text', async ({ page, admin }) => {
  const { pseudo, email, uid, eventId } = await seedRegisteredPlayer()

  await page.goto('/admin/dashboard')
  await page.locator(`.view-parts-ev[data-id="${eventId}"]`).click()
  const players = page.locator(`#parts-container-${eventId}`)
  await expect(players).toContainText(pseudo)
  await expect(players).toContainText(email)
  await expect(players.locator(`option[value="${uid}"]`)).toHaveText(pseudo)

  await page.locator('#btn-tab-members').click()
  const members = page.locator('#members-table-body')
  await expect(members).toContainText(pseudo)
  await expect(members).toContainText(email)

  await expect(page.locator('[data-injected]')).toHaveCount(0)
})
