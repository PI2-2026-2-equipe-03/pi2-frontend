import { expect, type Page, test } from '@playwright/test'

// mock mode (dev:test): adm@ is the ADM seed, cli@ the CLI (gestor) seed.
// sponsors and camera framing belong to the gestor (F7-23 / B7-07).
async function signIn(page: Page, email: string) {
  await page.goto('/sign-in')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha', { exact: true }).fill('123456')
  await page.getByRole('button', { name: /entrar/i }).click()
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'))
}

test.describe('patrocinadores e enquadramento são do gestor', () => {
  test('ADM não vê o menu nem abre as duas rotas', async ({ page }) => {
    await signIn(page, 'adm@tagravado.test')
    await page.goto('/admin')
    await expect(
      page.getByRole('link', { name: 'Arenas' }).first(),
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Patrocinadores' }),
    ).toHaveCount(0)

    for (const path of [
      '/admin/patrocinadores',
      '/admin/cameras/501/enquadramento',
    ]) {
      await page.goto(path)
      await expect(page.getByText('Acesso não permitido')).toBeVisible()
    }
  })

  test('CLI vê o menu e abre as duas rotas', async ({ page }) => {
    await signIn(page, 'cli@tagravado.test')
    await page.goto('/admin')
    await expect(
      page.getByRole('link', { name: 'Patrocinadores' }).first(),
    ).toBeVisible()

    await page.goto('/admin/patrocinadores')
    await expect(
      page.getByRole('heading', { name: 'Patrocinadores', exact: true }),
    ).toBeVisible()
    await page.goto('/admin/cameras/501/enquadramento')
    await expect(page.getByText('Acesso não permitido')).toHaveCount(0)
  })

  test('o valor aceita vírgula e recusa campo vazio', async ({ page }) => {
    await signIn(page, 'cli@tagravado.test')
    await page.goto('/admin/patrocinadores')
    await page.getByRole('button', { name: 'Cadastrar patrocinador' }).click()
    const dialog = page.getByRole('dialog')
    const valor = dialog.getByLabel('Valor (R$)')

    await valor.click()
    await page.keyboard.type('1500,50')
    await dialog.getByRole('button', { name: 'Cadastrar' }).click()
    await expect(dialog.getByText('Informe um valor válido')).toHaveCount(0)

    await valor.fill('')
    await dialog.getByRole('button', { name: 'Cadastrar' }).click()
    await expect(dialog.getByText('Informe o valor')).toBeVisible()
  })
})
