import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import test from 'node:test'

const worker = readFileSync('dist/sw.js', 'utf8')
const origin = 'https://game.test'
const old = 'bankshot-bandit-shell-' + 'a'.repeat(64)

function harness(fault = {}) {
  const batches = []
  const network = []
  const pending = []
  const handlers = {}
  const deleted = []
  const requests = new Map()
  let current
  const caches = {
    async open(name) {
      if (fault.open) throw Error('storage unavailable')
      current = name
      return {
        async keys() { return [...requests.values()] },
        async addAll(batch) {
          batches.push(Array.from(batch, request => request.url))
          if (fault.write) throw Error('write failed')
          // Model the browser's atomic integrity check before committing any entry.
          for (const request of batch) {
            const bytes = request.url === fault.corrupt
              ? 'other build' : readFileSync('dist' + new URL(request.url).pathname)
            const expected = 'sha256-' + createHash('sha256').update(bytes).digest('base64')
            if (request.integrity && request.integrity !== expected) throw Error('integrity')
          }
          for (const request of batch) requests.set(request.url, request)
        },
      }
    },
    async keys() { return [old, current, 'other', 'bankshot-bandit-shell-backup'] },
    async delete(name) { deleted.push(name) },
    async match(path, options) {
      if (fault.match) throw Error('read failed')
      assert.equal(options.cacheName, current)
      return requests.get(origin + path)
    },
  }
  runInNewContext(worker, {
    self: { location: { origin }, addEventListener(event, handler) { handlers[event] = handler } },
    URL, caches,
    async fetch(request) {
      network.push(request.url)
      return new Response('online fallback')
    },
    Request: class extends Request {
      constructor(path, options) { super(new URL(path, origin), options) }
    },
  })
  function dispatch(event, request) {
    let response
    handlers[event]({
      request,
      waitUntil(promise) { pending.push(promise) },
      respondWith(promise) { response = promise },
    })
    return event === 'fetch' ? response : settled()
  }
  function settled() { return Promise.all(pending.splice(0)) }
  function visit(path = '/') {
    return dispatch('fetch', { method: 'GET', mode: 'navigate', url: origin + path })
  }
  return { dispatch, requests, deleted, visit, settled, batches, network }
}

test('install covers local production references with exact content hashes', async () => {
  const { dispatch, requests, deleted } = harness()
  await dispatch('install')
  assert.deepEqual(deleted, [])
  const html = readFileSync('dist/index.html', 'utf8')
  for (const [, path] of html.matchAll(/(?:src|href)="([^"#]+)/g)) {
    if (path.startsWith("data:")) continue
    assert.ok(requests.has(origin + path), path)
  }
  for (const request of requests.values()) {
    const url = new URL(request.url)
    assert.equal(url.origin, origin)
    const bytes = readFileSync('dist' + url.pathname)
    assert.equal(request.integrity, 'sha256-' + createHash('sha256').update(bytes).digest('base64'))
    assert.equal(request.cache, 'reload')
  }
  await dispatch('activate')
  assert.deepEqual(deleted, [old])
  for (const path of ['/', '/index.html', '/?play']) {
    const hit = await dispatch('fetch', new Request(origin + path))
    assert.equal(hit.url, origin + '/index.html')
  }
  assert.equal(dispatch('fetch', new Request(origin + '/other')), undefined)
  assert.equal(dispatch('fetch', new Request('https://other.test/')), undefined)
  assert.equal(dispatch('fetch', new Request(origin, { method: 'POST' })), undefined)
})

test('failed install rejects without retiring the previous build', async () => {
  const { dispatch, deleted } = harness({ write: true })
  await assert.rejects(dispatch('install'), /write failed/)
  assert.deepEqual(deleted, [])
})

test('concurrent visits restore an evicted shell once, then fetch only missing files', async () => {
  const { dispatch, requests, visit, settled, batches, network } = harness()
  await dispatch('install')
  const shell = [...requests.keys()]
  requests.clear()
  const visits = [visit('/?play'), visit('/index.html')]
  for (const response of await Promise.all(visits)) assert.equal(await response.text(), 'online fallback')
  await settled()
  assert.deepEqual([...requests.keys()], shell)
  assert.deepEqual(batches, [shell, shell])
  assert.deepEqual(network, [origin + '/?play', origin + '/index.html'])

  const icon = origin + '/icons/icon-180.png'
  requests.delete(icon)
  await visit()
  await settled()
  await visit()
  await settled()
  assert.deepEqual(batches, [shell, shell, [icon]])
  assert.equal(network.length, 2)
})

test('a mismatched runtime asset never seeds the cache and a later visit retries', async () => {
  const fault = {}
  const { dispatch, requests, visit, settled, deleted } = harness(fault)
  await dispatch('install')
  const script = [...requests.keys()].find(url => url.endsWith('.js'))
  assert.ok(script)
  requests.delete(script)
  fault.corrupt = script
  await visit()
  const response = await dispatch('fetch', new Request(script))
  assert.equal(await response.text(), 'online fallback')
  await settled()
  assert.equal(requests.has(script), false)
  assert.deepEqual(deleted, [])
  delete fault.corrupt
  await visit()
  await settled()
  assert.equal(requests.get(script).redirect, 'error')
})

test('storage errors leave online play and future repairs available', async () => {
  const fault = {}
  const { dispatch, requests, visit, settled } = harness(fault)
  await dispatch('install')
  requests.clear()
  for (const failure of [{ open: true, match: true }, { write: true }]) {
    Object.assign(fault, failure)
    assert.equal(await (await visit()).text(), 'online fallback')
    await settled()
    assert.equal(requests.size, 0)
    for (const key of Object.keys(failure)) delete fault[key]
  }
  await visit()
  await settled()
  assert.ok(requests.has(origin + '/index.html'))
})
