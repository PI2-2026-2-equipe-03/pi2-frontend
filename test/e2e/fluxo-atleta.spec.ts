import { expect, type Page, test } from '@playwright/test'

// runs in mock mode (dev:test). usr@tagravado.test is the USR (atleta) seed:
// no arena of its own, sees every arena/quadra/replay in src/lib/mocks.ts but
// can only read — recording, deleting a replay and the whole /admin area stay
// out of reach. Quadra 01 (id 101, arena "Reriutaba Vôlei") has replay 1001.
const ATLETA_EMAIL = 'usr@tagravado.test'

async function signIn(page: Page, email: string) {
  await page.goto('/sign-in')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha', { exact: true }).fill('123456')
  await page.getByRole('button', { name: /entrar/i }).click()
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'))
}

async function signInAsAtleta(page: Page) {
  await signIn(page, ATLETA_EMAIL)
  await expect(page).toHaveURL(/\/app$/)
}

test.describe('fluxo do atleta (USR)', () => {
  test('login leva à home e a busca encontra arenas por cidade', async ({
    page,
  }) => {
    await signInAsAtleta(page)
    await expect(
      page.getByRole('heading', { name: 'Reviva seus melhores lances' }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Arenas' })).toBeVisible()
    // the manager-only "Gestão" link never shows up for an USR ("Gestão"
    // without `exact` would also match "Solicitar gestão", which does)
    await expect(
      page.getByRole('link', { name: 'Gestão', exact: true }),
    ).toHaveCount(0)

    await page
      .getByPlaceholder('Qual cidade ou arena você procura?')
      .fill('Reriutaba')
    await page.getByRole('option', { name: /Reriutaba Vôlei/ }).click()
    await expect(page).toHaveURL(/\/app\/quadras\?arena=1&from=arena/)
    await expect(
      page.getByRole('heading', { name: 'Quadras de Reriutaba Vôlei' }),
    ).toBeVisible()
  })

  test('abre uma quadra, vê os últimos replays e segue até a lista completa', async ({
    page,
  }) => {
    await signInAsAtleta(page)
    await page.goto('/app/quadras?arena=1&from=arena')

    await page.getByText('Quadra 01', { exact: true }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('Últimos replays')
    await expect(dialog.getByText('Reriutaba Vôlei')).toBeVisible()

    await dialog
      .getByRole('link', { name: 'Ver todos os replays desta quadra' })
      .click()
    await expect(page).toHaveURL(/\/app\/replays\?court=101/)
    await expect(
      page.getByRole('heading', { name: 'Replays', exact: true }),
    ).toBeVisible()
  })

  test('baixa um replay e não vê opção de excluir (RBAC)', async ({ page }) => {
    await signInAsAtleta(page)
    await page.goto('/app/replays?court=101')

    const card = page
      .locator('.group')
      .filter({ hasText: 'Reriutaba Vôlei · Quadra 01' })
      .first()
    await expect(card).toBeVisible()

    // only CLI/ADM get the "⋮" actions menu with the delete option
    await expect(card.getByRole('button', { name: /^Ações para/ })).toHaveCount(
      0,
    )

    await card.getByRole('button', { name: /^Baixar replay de/ }).click()
    await expect(page.getByText('Seu download vai começar')).toBeVisible()
  })

  test('replay-detail não oferece excluir, só baixar e compartilhar', async ({
    page,
  }) => {
    await signInAsAtleta(page)
    await page.goto('/app/replays/1001')

    await expect(page.getByRole('heading', { name: 'Quadra 01' })).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Baixar replay' }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Excluir replay' }),
    ).toHaveCount(0)
  })

  test('não acessa a área de gestão (RBAC)', async ({ page }) => {
    await signInAsAtleta(page)
    await page.goto('/admin')
    await expect(page.getByText('Acesso não permitido')).toBeVisible()
  })

  test('solicita a gestão de uma arena e é bloqueado ao repetir', async ({
    page,
  }) => {
    await signInAsAtleta(page)
    await page.goto('/app/solicitar-gestor')
    await expect(
      page.getByRole('heading', { name: 'Solicitar gestão de arena' }),
    ).toBeVisible()

    const form = page.getByRole('form', {
      name: 'Formulário de solicitação de gestão',
    })

    // too short a CPF is rejected before anything is sent
    await form.getByLabel('CPF').fill('123')
    await page.getByRole('button', { name: 'Enviar solicitação' }).click()
    await expect(
      form.getByText('O CPF deve ter 11 dígitos, como 000.000.000-00'),
    ).toBeVisible()

    await form.getByLabel('CPF').fill('12345678901')
    await form.getByLabel('Razão social').fill('Arena E2E Ltda')
    await form.getByLabel('Quantidade de quadras').fill('3')
    await form.getByLabel('CEP').fill('60000000')
    await form.getByLabel('Rua').fill('Rua de Teste')
    await form.getByLabel('Bairro').fill('Centro')
    await form.getByLabel('Cidade').fill('Fortaleza')
    await form.getByLabel('UF').fill('CE')

    await page.getByRole('button', { name: 'Enviar solicitação' }).click()
    await expect(
      page.getByText('Solicitação enviada', { exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Solicitação recebida' }),
    ).toBeVisible()

    // client-side navigation on purpose: a full page.goto reload would also
    // reset the mock's in-memory "already pending" flag, since it lives in a
    // module scope that a fresh page load re-creates from zero
    await page.getByRole('link', { name: 'Voltar para o início' }).click()
    await page.getByRole('link', { name: 'Solicitar gestão' }).click()

    const retryForm = page.getByRole('form', {
      name: 'Formulário de solicitação de gestão',
    })
    await retryForm.getByLabel('CPF').fill('12345678901')
    await retryForm.getByLabel('Razão social').fill('Arena E2E Ltda')
    await retryForm.getByLabel('Quantidade de quadras').fill('3')
    await retryForm.getByLabel('CEP').fill('60000000')
    await retryForm.getByLabel('Rua').fill('Rua de Teste')
    await retryForm.getByLabel('Bairro').fill('Centro')
    await retryForm.getByLabel('Cidade').fill('Fortaleza')
    await retryForm.getByLabel('UF').fill('CE')
    await page.getByRole('button', { name: 'Enviar solicitação' }).click()

    await expect(
      page.getByText('Você já possui uma solicitação pendente'),
    ).toBeVisible()
  })

  test('sai da conta e volta para o login', async ({ page }) => {
    await signInAsAtleta(page)
    await page.getByRole('button', { name: 'Menu do perfil' }).click()
    await page.getByRole('menuitem', { name: 'Sair' }).click()
    await page.waitForURL('**/sign-in*')
    await expect(page.getByRole('heading', { name: /^entrar$/i })).toBeVisible()
  })
})
