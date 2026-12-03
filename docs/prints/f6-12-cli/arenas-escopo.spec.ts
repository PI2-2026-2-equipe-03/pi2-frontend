import { expect, test, type Page } from '@playwright/test'
import { writeFileSync } from 'node:fs'

const EVID = '/home/kaik/Documentos/www/pi2/evidencias-sprint6/f6-12-cli'
const DOCS =
  '/home/kaik/orca/workspaces/pi2-frontend/f6-12-libera-cli/docs/prints/f6-12-cli'

const ACCOUNTS = {
  adm: { email: 'adm@tagravado.test', password: 'Adm@Tagravado2026' },
  cli: { email: 'cli@tagravado.test', password: 'Cli@Tagravado2026' },
  usr: { email: 'usr@tagravado.test', password: 'Usr@Tagravado2026' },
}

async function signIn(page: Page, who: keyof typeof ACCOUNTS) {
  await page.goto('/sign-in')
  await page.getByLabel('E-mail').fill(ACCOUNTS[who].email)
  await page.locator('input[type="password"]').fill(ACCOUNTS[who].password)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await page.waitForURL(/\/(app|admin)/)
}

async function shot(page: Page, name: string) {
  // let route transitions and image fades settle before capturing
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${EVID}/${name}.png`, fullPage: true })
  await page.screenshot({ path: `${DOCS}/${name}.png`, fullPage: true })
}

test.use({ viewport: { width: 1280, height: 900 } })

// the screen pages by 10: adm gets 10 rows on page 1 and total 11
for (const [who, total, rows] of [
  ['cli', 1, 1],
  ['adm', 11, 10],
] as const) {
  test(`${who} vê ${total} arena(s) em /admin/arenas`, async ({ page }) => {
    await signIn(page, who)
    const responsePromise = page.waitForResponse(
      (r) => r.url().includes('/api/arenas/mine') && r.request().method() === 'GET',
    )
    await page.goto('/admin/arenas')
    const response = await responsePromise
    expect(response.status()).toBe(200)
    const body = await response.json()
    writeFileSync(
      `${DOCS}/arenas-mine-${who}.json`,
      JSON.stringify(body, null, 2) + '\n',
    )
    expect(body.pagination.total).toBe(total)
    expect(body.data).toHaveLength(rows)
    await expect(page.getByTestId('arena-agent-row')).toHaveCount(rows)
    await shot(page, `admin-arenas-${who}`)
  })
}

test('cli não dispara GET /arenas (vitrine) na gestão', async ({ page }) => {
  await signIn(page, 'cli')
  const urls: string[] = []
  page.on('request', (r) => {
    if (/\/api\/arenas(\?|$)/.test(r.url())) urls.push(r.url())
  })
  await page.goto('/admin/arenas')
  await expect(page.getByTestId('arena-agent-row')).toHaveCount(1)
  expect(urls).toEqual([])
})

test('usr não alcança /admin/arenas', async ({ page }) => {
  await signIn(page, 'usr')
  await page.goto('/admin/arenas')
  await page.waitForLoadState('networkidle')
  // RequireRole renders the 403 screen in place of the admin layout
  await expect(
    page.getByRole('heading', { name: 'Acesso não permitido' }),
  ).toBeVisible()
  await expect(page.getByTestId('arena-agent-row')).toHaveCount(0)
  await shot(page, 'admin-arenas-usr')
  // and the route itself refuses USR
  const status = await page.evaluate(async () => {
    const r = await fetch('/api/arenas/mine?page=1&limit=20', {
      credentials: 'include',
    })
    return r.status
  })
  expect(status).toBe(403)
})

test('vitrine /app/arenas segue mostrando todas para o cli', async ({
  page,
}) => {
  await signIn(page, 'cli')
  const responsePromise = page.waitForResponse(
    (r) => /\/api\/arenas(\?|$)/.test(r.url()) && r.request().method() === 'GET',
  )
  await page.goto('/app/arenas')
  const response = await responsePromise
  const body = await response.json()
  expect(body.pagination.total).toBe(11)
  await expect(page.getByText('11 de 11')).toBeVisible()
  await shot(page, 'app-arenas-cli')
})
