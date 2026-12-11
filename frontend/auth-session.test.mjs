import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import { createServer } from 'vite'

let server
let api
let store
let isSessionActive
const now = 1_800_000_000_000
const user = { id: 'member', fullName: 'Test Member', email: 'member@example.test', role: 'MEMBER' }

function signIn(token = 'current-token', expiresAt = now + 10_000) {
  store.getState().setAuth({ accessToken: token, tokenType: 'Bearer', expiresAt, expiresIn: 10, user })
}

function rejectRequest(config, status) {
  const error = Object.assign(new Error('Request failed'), { config, response: { status } })
  return Promise.reject(error)
}

before(async () => {
  const stored = new Map()
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value),
    removeItem: (key) => stored.delete(key),
  } })
  server = await createServer({ server: { middlewareMode: true, ws: false } })
  const auth = await server.ssrLoadModule('/src/store/authStore.ts')
  store = auth.useAuthStore
  isSessionActive = auth.isSessionActive
  api = (await server.ssrLoadModule('/src/lib/api.ts')).default
})

beforeEach((t) => {
  t.mock.method(Date, 'now', () => now)
  store.getState().logout()
})

after(async () => {
  await server?.close()
  delete globalThis.sessionStorage
})

test('the server deadline is persisted and a locally expired request clears the session', async (t) => {
  signIn()
  assert.equal(JSON.parse(sessionStorage.getItem('flowforge-auth')).state.expiresAt, now + 10_000)
  assert.equal(isSessionActive(store.getState()), true)

  Date.now.mock.mockImplementation(() => now + 10_000)
  const adapter = t.mock.fn()
  await assert.rejects(api.get('/api/auth/me', { adapter }), /session has expired/)
  assert.equal(adapter.mock.callCount(), 0)
  assert.equal(store.getState().accessToken, null)
  assert.equal(store.getState().sessionExpired, true)
})

test('an authenticated 401 expires the current session', async () => {
  signIn()
  await assert.rejects(api.get('/api/auth/me', { adapter: (config) => {
    assert.equal(config.headers.get('Authorization'), 'Bearer current-token')
    return rejectRequest(config, 401)
  } }))
  assert.equal(store.getState().accessToken, null)
  assert.equal(store.getState().sessionExpired, true)
})

test('a public login 401 or a protected 403 leaves the session active', async () => {
  signIn()
  await assert.rejects(api.post('/api/auth/login', {}, { adapter: (config) => {
    assert.equal(config.headers.has('Authorization'), false)
    return rejectRequest(config, 401)
  } }))
  await assert.rejects(api.get('/api/admin/example', { adapter: (config) => rejectRequest(config, 403) }))
  assert.equal(store.getState().accessToken, 'current-token')
  assert.equal(store.getState().sessionExpired, false)
})

test('a late 401 for an old token does not expire a replacement session', async () => {
  signIn('old-token')
  await assert.rejects(api.get('/api/auth/me', { adapter: (config) => {
    signIn('new-token')
    return rejectRequest(config, 401)
  } }))
  assert.equal(store.getState().accessToken, 'new-token')
  assert.equal(store.getState().sessionExpired, false)
})
