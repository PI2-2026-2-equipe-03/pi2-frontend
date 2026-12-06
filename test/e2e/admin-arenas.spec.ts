import { expect, type Page, test } from '@playwright/test'

// runs in mock mode (dev:test): the mock arenas 1 (Reriutaba Vôlei) and
// 2 (Vila Sport) start with an agent, the others without one. the mock state
// lives in memory, so each test starts from a fresh page load

async function signIn(page: Page, email: string) {
  await page.goto('/sign-in')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha', { exact: true }).fill('123456')
  await page.getByRole('button', { name: /entrar/i }).click()
  // each role lands somewhere else (ADM goes to /admin), so wait to leave
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'))
}

async function openArenas(page: Page) {
  await signIn(page, 'adm@tagravado.test')
  await page.goto('/admin/arenas')
  await expect(
    page.getByRole('heading', { name: 'Arenas e agentes' }),
  ).toBeVisible()
}

function row(page: Page, arena: string) {
  return page.getByTestId('arena-agent-row').filter({ hasText: arena })
}

test.describe('admin arenas: agent token (ADM)', () => {
  test('lists the arenas with code and never the token value', async ({
    page,
  }) => {
    await openArenas(page)
    const reriutaba = row(page, 'Reriutaba Vôlei')
    await expect(reriutaba).toContainText('ARENA-A1B2')
    await expect(reriutaba).toContainText('Ativo')
    await expect(page.getByText(/mock-agent-token/)).toHaveCount(0)
  })

  test('shows one button without token and two with token', async ({
    page,
  }) => {
    await openArenas(page)

    const withToken = row(page, 'Reriutaba Vôlei')
    await expect(
      withToken.getByRole('button', { name: /^gerar novo token/i }),
    ).toBeVisible()
    await expect(
      withToken.getByRole('button', { name: /^excluir token/i }),
    ).toBeVisible()
    await expect(
      withToken.getByRole('button', { name: /^gerar token/i }),
    ).toHaveCount(0)

    const withoutToken = row(page, 'Arena Charito')
    await expect(
      withoutToken.getByRole('button', { name: /^gerar token/i }),
    ).toBeVisible()
    await expect(
      withoutToken.getByRole('button', { name: /^gerar novo token/i }),
    ).toHaveCount(0)
    await expect(
      withoutToken.getByRole('button', { name: /^excluir token/i }),
    ).toHaveCount(0)
  })

  test('issues a token shown only once in the modal', async ({ page }) => {
    await openArenas(page)
    const charito = row(page, 'Arena Charito')
    await charito.getByRole('button', { name: /^gerar token/i }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('uma única vez')
    await dialog.getByRole('button', { name: 'Gerar token' }).click()

    await expect(dialog).toContainText('não será exibido novamente')
    const token = dialog.getByLabel('Token do agente')
    await expect(token).toHaveValue(/^mock-agent-token-/)

    // the token step does not close by accident
    await page.keyboard.press('Escape')
    await expect(dialog).toBeVisible()

    await dialog.getByRole('button', { name: 'Já copiei o token' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByText(/mock-agent-token/)).toHaveCount(0)

    await expect(
      charito.getByRole('button', { name: /^gerar novo token/i }),
    ).toBeVisible()
    await expect(
      charito.getByRole('button', { name: /^excluir token/i }),
    ).toBeVisible()
  })

  test('reissuing warns that the current token stops working', async ({
    page,
  }) => {
    await openArenas(page)
    await row(page, 'Reriutaba Vôlei')
      .getByRole('button', { name: /^gerar novo token/i })
      .click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('O token atual deixa de funcionar')
    await dialog.getByRole('button', { name: 'Gerar novo token' }).click()
    await expect(dialog).toContainText('O token anterior foi revogado.')
  })

  test('revoking requires typing the arena code', async ({ page }) => {
    await openArenas(page)
    const reriutaba = row(page, 'Reriutaba Vôlei')
    await reriutaba.getByRole('button', { name: /^excluir token/i }).click()

    const dialog = page.getByRole('alertdialog')
    await expect(dialog).toContainText('para de funcionar')
    await expect(dialog).toContainText(
      'Para confirmar a exclusão, escreva ARENA-A1B2 abaixo',
    )

    const confirm = dialog.getByRole('button', { name: 'Excluir token' })
    const input = dialog.getByLabel(/para confirmar a exclusão/i)
    await expect(confirm).toBeDisabled()
    await input.fill('ARENA-C3D4')
    await expect(confirm).toBeDisabled()
    await input.fill('ARENA-A1B2')
    await expect(confirm).toBeEnabled()

    await confirm.click()
    await expect(dialog).toBeHidden()
    await expect(reriutaba).toContainText('Sem token')
    await expect(
      reriutaba.getByRole('button', { name: /^gerar token/i }),
    ).toBeVisible()
    await expect(
      reriutaba.getByRole('button', { name: /^excluir token/i }),
    ).toHaveCount(0)
  })

  test('mobile shows cards without horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openArenas(page)
    await expect(page.getByTestId('arena-agent-card').first()).toBeVisible()
    await expect(page.getByTestId('arena-agent-row').first()).toBeHidden()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })
})

test('a manager sees the Arenas link, accesses the page, but has no token actions', async ({
  page,
}) => {
  await signIn(page, 'cli@tagravado.test')
  await page.goto('/admin')
  await expect(
    page.getByRole('link', { name: 'Quadras' }).first(),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Arenas' })).toBeVisible()

  await page.goto('/admin/arenas')
  await expect(
    page.getByRole('heading', { name: 'Arenas e agentes' }),
  ).toBeVisible()

  // manager sees only their own arenas (Reriutaba Vôlei has clienteId 101)
  await expect(row(page, 'Reriutaba Vôlei')).toBeVisible()
  // arenas owned by other managers are not shown
  await expect(row(page, 'Vila Sport')).toHaveCount(0)
  await expect(row(page, 'Arena Charito')).toHaveCount(0)
  await expect(row(page, 'Campo Central')).toHaveCount(0)

  // but no agent token buttons at all — those are ADM-only inside the screen
  await expect(
    page.getByRole('button', { name: /^gerar token/i }),
  ).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: /^gerar novo token/i }),
  ).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: /^excluir token/i }),
  ).toHaveCount(0)
})

// ADM-only page still enforced by RequireRole on the route
test('manager requests page is ADM-only', async ({ page }) => {
  await signIn(page, 'cli@tagravado.test')
  await page.goto('/admin/solicitacoes')
  await expect(page.getByText('Acesso não permitido')).toBeVisible()
})
