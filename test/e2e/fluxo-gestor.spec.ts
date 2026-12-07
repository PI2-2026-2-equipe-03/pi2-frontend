import { expect, type Page, test } from '@playwright/test'

// runs in mock mode (dev:test). cli@tagravado.test is the CLI (gestor) seed:
// owns arena 1 "Reriutaba Vôlei" (clienteId 101), with Quadra 01 (id 101) and
// Quadra 02 (id 102), the sponsor "Posto do Zé" linked to both, and replay
// 1001 recorded on Quadra 01. everything else in src/lib/mocks.ts belongs to
// other managers and must stay out of reach.
const GESTOR_EMAIL = 'cli@tagravado.test'

// 1x1 transparent png, used to exercise ImageUpload without a real asset
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
)

async function signIn(page: Page, email: string) {
  await page.goto('/sign-in')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha', { exact: true }).fill('123456')
  await page.getByRole('button', { name: /entrar/i }).click()
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'))
}

async function signInAsGestor(page: Page) {
  // CLI lands on /app after login (only ADM is sent to /admin); the manager
  // reaches /admin through navigation, same as the Arenas link
  await signIn(page, GESTOR_EMAIL)
  await expect(page).toHaveURL(/\/app$/)
  await page.goto('/admin')
}

test.describe('fluxo do gestor (CLI)', () => {
  test('login leva ao dashboard do gestor e a atualização busca as métricas de novo', async ({
    page,
  }) => {
    await signInAsGestor(page)

    await expect(
      page.getByRole('heading', { name: 'Suas quadras, num relance.' }),
    ).toBeVisible()
    // the manager overview, not the admin one
    await expect(page.getByText('Replays por quadra')).toBeVisible()
    await expect(page.getByText('Horários de pico')).toBeVisible()

    await page.getByRole('button', { name: 'Atualizar' }).click()
    await expect(page.getByText('Dados atualizados')).toBeVisible()
  })

  test('o inventário de quadras mostra só as quadras do gestor', async ({
    page,
  }) => {
    await signInAsGestor(page)
    await page.goto('/admin/quadras')
    await expect(
      page.getByRole('heading', { name: 'O jogo acontece aqui.' }),
    ).toBeVisible()

    await expect(page.getByRole('button', { name: 'Quadra 01' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Quadra 02' })).toBeVisible()
    // courts from arenas owned by other managers never show up
    await expect(
      page.getByRole('button', { name: 'Quadra Coberta A' }),
    ).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Principal' })).toHaveCount(0)
  })

  test('cadastra, edita e exclui uma quadra', async ({ page }) => {
    await signInAsGestor(page)
    await page.goto('/admin/quadras')

    await page.getByRole('button', { name: 'Nova quadra' }).click()
    const createDialog = page.getByRole('dialog')
    await expect(createDialog).toContainText('Cadastrar quadra')
    await createDialog
      .getByRole('combobox', { name: 'Selecione a arena' })
      .click()
    await page.getByRole('option', { name: 'Reriutaba Vôlei' }).click()
    await createDialog.getByLabel('Nome').fill('Quadra E2E')
    await createDialog.getByRole('button', { name: 'Cadastrar quadra' }).click()
    await expect(page.getByText('Quadra cadastrada com sucesso')).toBeVisible()

    const novaQuadra = page.getByRole('button', { name: 'Quadra E2E' })
    await expect(novaQuadra).toBeVisible()
    await novaQuadra.click()

    await page.getByRole('button', { name: 'Editar quadra' }).click()
    const editDialog = page.getByRole('dialog')
    await expect(editDialog).toContainText('Editar Quadra E2E')
    await editDialog.getByLabel('Disponível para agendamento').click()
    await editDialog.getByRole('button', { name: 'Salvar alterações' }).click()
    await expect(
      page.getByText('Quadra atualizada com sucesso').first(),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Quadra E2E' }).click()
    await page.getByRole('button', { name: 'Excluir quadra' }).click()
    const deleteDialog = page.getByRole('alertdialog')
    await expect(deleteDialog).toContainText('Excluir Quadra E2E')
    await deleteDialog.getByRole('button', { name: 'Excluir' }).click()
    await expect(page.getByText('Quadra excluída')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Quadra E2E' })).toHaveCount(
      0,
    )
  })

  test('o formulário de patrocinador exige nome, logo e ao menos uma quadra', async ({
    page,
  }) => {
    await signInAsGestor(page)
    await page.goto('/admin/patrocinadores')
    await expect(
      page.getByRole('heading', { name: 'Patrocinadores', exact: true }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Cadastrar patrocinador' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    await dialog.getByRole('button', { name: 'Cadastrar' }).click()
    await expect(
      dialog.getByText('Informe o nome do patrocinador'),
    ).toBeVisible()

    await dialog.getByLabel('Nome').fill('Patrocinador E2E')
    await dialog.locator('#image-upload-sponsor').setInputFiles({
      name: 'logo.png',
      mimeType: 'image/png',
      buffer: PNG_1X1,
    })
    await expect(dialog.getByText(/enviando/i)).toHaveCount(0)

    // no vínculo de quadra: NOTA PARA O TIME — o esquema de validação exige
    // courtIds como z.string().uuid(), mas as quadras do mock usam ids como
    // "101" (não-uuid). Em modo mock isso bloqueia a vinculação pela tela;
    // não é testado em sucesso aqui para não mascarar o gap.
    await dialog.getByRole('button', { name: 'Cadastrar' }).click()
    await expect(dialog).toBeVisible()
  })

  test('exclui um patrocinador existente com desfazer', async ({ page }) => {
    await signInAsGestor(page)
    await page.goto('/admin/patrocinadores')

    const row = page
      .locator('[data-slot="sponsor-list-item"]')
      .filter({ hasText: 'Posto do Zé' })
    await expect(row).toBeVisible()

    await row.getByRole('button', { name: 'Excluir Posto do Zé' }).click()
    const confirmDialog = page.getByRole('alertdialog')
    await expect(confirmDialog).toContainText('Excluir Posto do Zé')
    await confirmDialog.getByRole('button', { name: 'Excluir' }).click()

    // optimistic delete: gone from the list at once, with an undo toast
    await expect(row).toHaveCount(0)
    const undoToast = page.getByText('Patrocinador excluído')
    await expect(undoToast).toBeVisible()
    await page.getByRole('button', { name: 'Desfazer' }).click()
    await expect(page.getByText('Exclusão desfeita')).toBeVisible()
    await expect(row).toBeVisible()
  })

  test('exige um motivo para excluir um replay das suas quadras', async ({
    page,
  }) => {
    await signInAsGestor(page)
    await page.goto('/app/replays?court=101')

    const card = page
      .locator('.group')
      .filter({ hasText: 'Reriutaba Vôlei · Quadra 01' })
      .first()
    await expect(card).toBeVisible()
    await card.getByRole('button', { name: /^Ações para/ }).click()
    await page.getByRole('menuitem', { name: 'Excluir' }).click()

    const dialog = page.getByRole('alertdialog')
    await expect(dialog).toContainText('Excluir replay')

    // too short: zod blocks the submit before any request goes out
    await dialog.getByPlaceholder('Informe o motivo da exclusão').fill('ok')
    await dialog.getByRole('button', { name: 'Excluir' }).click()
    await expect(
      dialog.getByText('O motivo precisa ter pelo menos 3 caracteres'),
    ).toBeVisible()

    await dialog
      .getByPlaceholder('Informe o motivo da exclusão')
      .fill('Teste automatizado de exclusão')
    await dialog.getByRole('button', { name: 'Excluir' }).click()
    await expect(dialog).toBeHidden()
    await expect(card).toHaveCount(0)
  })

  test('não acessa as solicitações de gestão (RBAC, ADM-only)', async ({
    page,
  }) => {
    await signInAsGestor(page)
    await expect(page.getByRole('link', { name: 'Solicitações' })).toHaveCount(
      0,
    )

    await page.goto('/admin/solicitacoes')
    await expect(page.getByText('Acesso não permitido')).toBeVisible()
  })

  test('sai da conta e volta para o login', async ({ page }) => {
    await signInAsGestor(page)
    await page.getByRole('button', { name: 'Menu do perfil' }).click()
    await page.getByRole('menuitem', { name: 'Sair' }).click()
    await page.waitForURL('**/sign-in*')
    await expect(page.getByRole('heading', { name: /^entrar$/i })).toBeVisible()
  })
})
