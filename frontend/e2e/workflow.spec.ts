import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { env } from 'node:process'

const backend = env.FLOWFORGE_E2E_API
const frontendOrigin = 'http://localhost:' + (env.FLOWFORGE_E2E_PORT ?? '5173')
const fixture = () => ({ fullName: 'Demo Member', email: randomUUID() + '@example.test', password: 'Trial-42!' + randomUUID() })
const follow = (token: string) => ({ Authorization: 'Bearer ' + token })

test.beforeAll(() => {
  if (!backend) throw new Error('Set FLOWFORGE_E2E_API to a backend connected to an isolated test database.')
})

async function login(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.locator('#email').fill(email)
  await page.locator('#login-password').fill(password)
  await page.locator('form button[type=submit]').click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

async function register(request: APIRequestContext, account: ReturnType<typeof fixture>) {
  const response = await request.post(backend + '/api/auth/register', { data: account })
  expect(response.status()).toBe(201)
  return (await response.json()).accessToken as string
}

async function screenshot(page: Page, name: string) {
  if (!env.FLOWFORGE_SCREENSHOTS_DIR) return
  await mkdir(env.FLOWFORGE_SCREENSHOTS_DIR, { recursive: true })
  await page.screenshot({ path: join(env.FLOWFORGE_SCREENSHOTS_DIR, name + '.png'), fullPage: true, animations: 'disabled' })
}

test('auth screens show validation and handle expiry, unauthorized reload, and server logout', async ({ page, request }) => {
  const account = fixture()
  await page.goto('/projects')
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/register')
  await page.locator('#fullName').fill(account.fullName)
  await page.locator('#register-email').fill(account.email)
  await page.locator('#register-password').fill(account.password)
  await page.locator('#confirm-password').fill(account.password)
  await page.locator('form button[type=submit]').click()
  await expect(page.getByText('Account created successfully!')).toBeVisible()
  await page.goto('/login')
  await page.locator('#email').fill(account.email)
  await page.locator('#login-password').fill('invalid-fixture')
  await page.locator('form button[type=submit]').click()
  await expect(page.getByText('Invalid email address or password.')).toBeVisible()

  await login(page, account.email, account.password)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await page.evaluate(() => {
    const original = Date.now
    Date.now = () => original() + 2_147_483_647
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.getByRole('status').filter({ hasText: 'Your session has expired.' })).toBeVisible()

  await login(page, account.email, account.password)
  await page.evaluate(() => {
    const session = JSON.parse(sessionStorage.getItem('flowforge-auth')!)
    session.state.accessToken = 'invalid-test-token'
    sessionStorage.setItem('flowforge-auth', JSON.stringify(session))
  })
  await page.reload()
  await expect(page.getByRole('status').filter({ hasText: 'Your session has expired.' })).toBeVisible()

  await login(page, account.email, account.password)
  const token: string = await page.evaluate(() => JSON.parse(sessionStorage.getItem('flowforge-auth')!).state.accessToken)
  await page.getByRole('button', { name: 'Open user profile' }).click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/login$/)
  const revoked = await request.get(backend + '/api/auth/me', { headers: follow(token) })
  expect(revoked.status()).toBe(401)
})

test('welcome screen creates a private demo and supports account settings', async ({ page, request }) => {
  const account = fixture()
  await register(request, account)
  await login(page, account.email, account.password)
  await expect(page.getByRole('heading', { name: 'Welcome to FlowForge' })).toBeVisible()
  await screenshot(page, 'welcome')
  await page.getByRole('button', { name: 'Open private demo workspace' }).click()
  await expect(page.getByRole('heading', { name: 'Upcoming deadlines' })).toBeVisible()
  await expect(page.getByText('Sample projects and tasks are isolated to your account.', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Projects', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Customer Portal Launch' })).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Task progress' })).toHaveCount(2)
  await screenshot(page, 'projects')
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Full name').fill('Portfolio Reviewer')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByText('Profile updated')).toBeVisible()
  const nav = page.getByRole('navigation', { name: 'Workspace navigation' })
  await nav.getByRole('link', { name: 'Teams' }).click()
  const create = page.locator('form').filter({ has: page.getByRole('button', { name: 'Create workspace' }) })
  await create.getByLabel('Workspace name').fill('Review Working Group')
  await create.getByRole('button', { name: 'Create workspace' }).click()
  await expect(page.getByRole('heading', { name: 'Review Working Group' })).toBeVisible()
  const rename = page.locator('form').filter({ has: page.getByRole('button', { name: 'Rename' }) })
  await rename.getByLabel('Workspace name').fill('Renamed Working Group')
  await rename.getByRole('button', { name: 'Rename' }).click()
  await expect(page.getByRole('heading', { name: 'Renamed Working Group' })).toBeVisible()
  await page.locator('#workspace-navigation').getByRole('combobox').selectOption({ label: 'Demo Workspace' })
  await expect(page.getByRole('heading', { name: 'Demo Workspace' })).toBeVisible()
})

test('workspace, project and task changes reach a teammate and drive live reporting', async ({ browser, page, request }) => {
  const owner = fixture()
  const teammate = { ...fixture(), fullName: 'Demo Teammate' }
  const ownerToken = await register(request, owner)
  await register(request, teammate)
  await login(page, owner.email, owner.password)
  await page.getByRole('navigation', { name: 'Workspace navigation' }).getByRole('link', { name: 'Teams' }).click()
  await page.getByLabel('Workspace name').fill('Product delivery')
  await page.getByRole('button', { name: 'Create workspace' }).click()
  await expect(page.getByRole('heading', { name: 'Product delivery' })).toBeVisible()
  await page.getByRole('link', { name: 'Projects' }).click()
  await page.getByRole('button', { name: 'New project' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Customer portal')
  await page.getByLabel('Description').fill('Prepare the launch of the customer self-service portal.')
  const now = new Date()
  const deadline = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 15)).toISOString().slice(0, 10)
  await page.getByLabel('Deadline').fill(deadline)
  await page.getByRole('button', { name: 'Save project' }).click()
  await expect(page.getByRole('heading', { name: 'Customer portal' })).toBeVisible()

  const workspaces = await request.get(backend + '/api/workspaces', { headers: follow(ownerToken) })
  expect(workspaces.ok()).toBeTruthy()
  const workspace = (await workspaces.json())[0].id as string
  const path = backend + '/api/workspaces/' + workspace
  const invitation = await request.post(path + '/invitations', {
    headers: follow(ownerToken), data: { email: teammate.email, role: 'MEMBER' },
  })
  expect(invitation.status()).toBe(201)
  const code = (await invitation.json()).code as string

  const memberContext = await browser.newContext({ baseURL: frontendOrigin })
  try {
    const member = await memberContext.newPage()
    await login(member, teammate.email, teammate.password)
    await member.getByRole('navigation', { name: 'Workspace navigation' }).getByRole('link', { name: 'Teams' }).click()
    await member.getByLabel('Invitation code').fill(code)
    await member.getByRole('button', { name: 'Join workspace' }).click()
    await expect(member.getByRole('heading', { name: 'Product delivery' })).toBeVisible()
    await page.getByRole('navigation', { name: 'Workspace navigation' }).getByRole('link', { name: 'Teams' }).click()
    await page.getByLabel('Email', { exact: true }).fill(teammate.email)
    await page.getByRole('button', { name: 'Create invitation' }).click()
    await expect(page.getByRole('alert')).toContainText('This email already belongs to a member of this workspace.')
    const stream = member.waitForResponse(response => response.url() === path + '/events' && response.status() === 200)
    await member.reload()
    await member.getByRole('link', { name: 'Tasks', exact: true }).click()
    await expect(member.getByRole('button', { name: 'New task' })).toBeVisible()
    await stream

    await page.getByRole('link', { name: 'Tasks', exact: true }).click()
    await page.getByRole('button', { name: 'New task' }).click()
    await page.getByLabel('Title', { exact: true }).fill('Review release checklist')
    await page.getByLabel('Assignee').selectOption({ label: 'Demo Teammate' })
    await page.getByRole('button', { name: 'Save task' }).click()
    await expect(page.getByRole('button', { name: 'Review release checklist', exact: true })).toBeVisible()
    await expect(member.getByRole('button', { name: 'Review release checklist', exact: true })).toBeVisible()

    const drag = page.getByRole('button', { name: 'Drag Review release checklist' })
    const review = page.locator('section').filter({ has: page.getByRole('heading', { name: /^Review/ }) }).last()
    const origin = await drag.boundingBox()
    const destination = await review.boundingBox()
    expect(origin).not.toBeNull()
    expect(destination).not.toBeNull()
    await page.mouse.move(origin!.x + origin!.width / 2, origin!.y + origin!.height / 2)
    await page.mouse.down()
    await page.mouse.move(destination!.x + destination!.width / 2, destination!.y + destination!.height / 2, { steps: 15 })
    await page.mouse.up()
    await expect(page.getByLabel('Move Review release checklist')).toHaveValue('REVIEW')

    await page.getByRole('button', { name: 'Review release checklist', exact: true }).click()
    await page.getByLabel('Subtask title').fill('Verify staging links')
    await page.getByRole('button', { name: 'Add subtask' }).click()
    await page.getByRole('checkbox', { name: 'Verify staging links' }).click()
    await expect(page.getByRole('checkbox', { name: 'Verify staging links' })).toBeChecked()
    await page.getByLabel('New comment').fill('Review the checklist before launch.')
    await page.getByRole('button', { name: 'Post comment' }).click()
    await expect(page.getByText('Review the checklist before launch.')).toBeVisible()
    await page.getByRole('button', { name: 'Close', exact: true }).click()

    const listing = await request.get(path + '/projects', { headers: follow(ownerToken) })
    expect(listing.ok()).toBeTruthy()
    const project = (await listing.json()).items[0].id as string
    for (const [title, state] of [['Confirm launch scope', 'DONE'], ['Publish release notes', 'IN_PROGRESS'], ['Verify reporting', 'TODO']]) {
      expect((await request.post(path + '/projects/' + project + '/tasks', {
        headers: follow(ownerToken), data: { title, state, priority: 'MEDIUM', deadline },
      })).status()).toBe(201)
    }
    await page.reload()
    await expect(page.getByLabel('Move Review release checklist')).toHaveValue('REVIEW')
    await expect(page.getByRole('button', { name: 'Confirm launch scope', exact: true })).toBeVisible()
    await screenshot(page, 'kanban')

    await page.getByRole('link', { name: 'Dashboard' }).click()
    await expect(page.getByRole('heading', { name: 'Project Progress' })).toBeVisible()
    await expect(page.getByText('1 / 4 tasks completed')).toBeVisible()
    await expect(page.locator('.recharts-pie-sector').first()).toBeVisible()
    await screenshot(page, 'dashboard')

    await page.getByRole('link', { name: 'Calendar', exact: true }).click()
    await expect(page.getByRole('link', { name: 'Customer portal' })).toBeVisible()
    const search = page.getByRole('searchbox', { name: 'Search all workspaces' })
    await search.fill('release checklist')
    await search.press('Enter')
    await expect(page.getByRole('link', { name: 'Review release checklist' })).toBeVisible()
    await page.getByRole('link', { name: 'Review release checklist' }).click()
    await expect(page.getByRole('region', { name: 'Task details' })).toBeVisible()
    await page.getByRole('button', { name: 'Close', exact: true }).click()

    await member.getByRole('link', { name: 'Notifications', exact: true }).click()
    await expect(member.getByRole('button', { name: 'Mark as read', exact: true }).first()).toBeVisible()
    await member.getByRole('button', { name: 'Mark all as read' }).click()
    await expect(member.getByRole('button', { name: 'Mark as read', exact: true })).toHaveCount(0)

    await search.fill('')
    await page.setViewportSize({ width: 900, height: 1024 })
    await expect(page.getByRole('button', { name: 'Review release checklist', exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Toggle navigation' }).click()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Toggle navigation' })).toHaveAttribute('aria-expanded', 'false')
    await page.getByRole('button', { name: 'Toggle navigation' }).click()
    await page.getByRole('link', { name: 'Tasks', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Review release checklist', exact: true })).toBeVisible()
    await screenshot(page, 'mobile-kanban')
    await page.getByRole('button', { name: 'Toggle theme' }).click()
    await expect(page.locator('html')).toHaveClass(/theme-dark/)
    await page.getByRole('button', { name: 'Review release checklist', exact: true }).click()
    await page.getByRole('button', { name: 'Archive', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Archive task?' })
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).not.toBeVisible()
    await expect(page.getByRole('button', { name: 'Review release checklist', exact: true })).toBeVisible()
  } finally {
    await memberContext.close()
  }
})
