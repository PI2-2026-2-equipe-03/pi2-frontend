import { expect, test } from '@playwright/test'

// runs in mock mode (dev:test): ADM session sees all courts. the mock state
// lives in memory, so each test starts from a fresh page load

async function signInAdm(page) {
  await page.goto('/sign-in')
  await page.getByLabel('E-mail').fill('adm@tagravado.test')
  await page.getByLabel('Senha', { exact: true }).fill('123456')
  await page.getByRole('button', { name: /entrar/i }).click()
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'))
}

async function openQuadras(page) {
  await signInAdm(page)
  await page.goto('/admin/quadras')
  await expect(
    page.getByRole('heading', { name: 'O jogo acontece aqui.' }),
  ).toBeVisible()
  // wait for the inventory to load
  await expect(page.locator('[data-slot="court-list-item"]').first()).toBeVisible()
}

// helper: get the first court button that can open the inspector
function firstCourtButton(page) {
  return page.locator('[data-slot="court-list-item"]').first().getByRole('button', { name: /quadra/i })
}

// helper: get the inspector panel title (which receives focus when open)
// in side-by-side mode (desktop) it's an h2 inside [data-slot="inspector-panel"]; in sheet mode it's the SheetTitle
function inspectorTitle(page) {
  return page.locator('[data-slot="inspector-panel"] h2').first()
}

test.describe('InspectorPanel focus return (ADM)', () => {
  test('selecting a court opens inspector; Escape closes it and focus returns to the court row', async ({
    page,
  }) => {
    await openQuadras(page)

    const courtButton = firstCourtButton(page)
    // focus the court button explicitly
    await courtButton.focus()
    await expect(courtButton).toBeFocused()

    // open the inspector by clicking
    await courtButton.click()

    // inspector opens, title receives focus
    await expect(inspectorTitle(page)).toBeVisible()
    await expect(inspectorTitle(page)).toBeFocused()

    // press Escape to close
    await page.keyboard.press('Escape')

    // inspector should close
    await expect(inspectorTitle(page)).toBeHidden()

    // focus must return to the court button, NOT the panel title
    await expect(courtButton).toBeFocused()
  })

  test('switching courts with inspector already open keeps focus on the original court row when closed', async ({
    page,
  }) => {
    await openQuadras(page)

    const courtItems = page.locator('[data-slot="court-list-item"]')
    const firstButton = courtItems.first().getByRole('button', { name: /quadra/i })
    const secondButton = courtItems.nth(1).getByRole('button', { name: /quadra/i })

    // open first court
    await firstButton.focus()
    await firstButton.click()
    await expect(inspectorTitle(page)).toBeFocused()

    // click second court (inspector stays open, content switches)
    // note: focus does NOT move to the new title when switching courts in side-by-side mode
    await secondButton.click()
    await expect(inspectorTitle(page)).toBeVisible()

    // ensure focus is back on the inspector panel before pressing Escape
    await inspectorTitle(page).focus()
    await expect(inspectorTitle(page)).toBeFocused()

    // press Escape
    await page.keyboard.press('Escape')

    // inspector closes
    await expect(inspectorTitle(page)).toBeHidden()

    // focus must return to the ORIGINAL court button (the one that opened the panel),
    // not the last clicked one - the opener is captured on panel open, not on court switch
    await expect(firstButton).toBeFocused()
  })

  test('focus returns after a fresh mount of the page, not only within one visit', async ({
    page,
  }) => {
    // NOT a mount-already-open scenario: a reload closes the inspector, so this
    // opens it the normal way afterwards. it still catches the bug, because in
    // dev StrictMode re-runs the layout effect on EVERY open, and the old code
    // recaptured the opener there — the panel title had taken focus by then.
    // mounting the panel already open has no route today, so it stays uncovered.
    await signInAdm(page)
    await page.goto('/admin/quadras')
    await expect(
      page.getByRole('heading', { name: 'O jogo acontece aqui.' }),
    ).toBeVisible()
    await expect(page.locator('[data-slot="court-list-item"]').first()).toBeVisible()

    // focus a court button
    const courtButton = firstCourtButton(page)
    await courtButton.focus()
    await expect(courtButton).toBeFocused()

    // a fresh mount of the whole page: the inspector is closed after it
    await page.reload()
    await expect(page.locator('[data-slot="court-list-item"]').first()).toBeVisible()

    // after reload, click a court to open inspector
    await courtButton.click()
    await expect(inspectorTitle(page)).toBeFocused()

    // press Escape
    await page.keyboard.press('Escape')

    // focus must return to the court button
    await expect(courtButton).toBeFocused()
  })
})