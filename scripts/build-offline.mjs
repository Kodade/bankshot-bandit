import { createHash } from 'node:crypto'
import { copyFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'

copyFileSync('node_modules/matter-js/LICENSE', 'dist/matter-js-LICENSE.txt')
const paths = [
  '/index.html', '/icons/favicon.svg', '/icons/icon-32.png', '/icons/icon-180.png',
  '/icons/controls.svg', '/icons/instruments.svg',
  ...readdirSync('dist/assets').map(file => '/assets/' + file),
]
const manifest = Object.fromEntries(paths.sort().map(path => [
  path, 'sha256-' + createHash('sha256').update(readFileSync('dist' + path)).digest('base64'),
]))
const worker = readFileSync('scripts/service-worker.js', 'utf8')
const assets = JSON.stringify(manifest, null, 2)
const version = createHash('sha256').update(worker).update(assets).digest('hex')
writeFileSync('dist/sw.js', `const version = '${version}'\nconst assets = ${assets}\n\n${worker}`)
