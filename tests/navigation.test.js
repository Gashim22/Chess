import test from 'node:test'
import assert from 'node:assert/strict'
import { address, resolvePage } from '../src/navigation.js'
import { library } from '../src/repertoireIndex.js'
import { units } from '../src/practice.js'
import { pairs } from '../src/comparisons.js'

test('Прямые ссылки на главы, уроки и сравнения сохраняют выбор', () => {
  const paths = [
    '#lesson',
    '#progress',
    '#personal/black',
    '#compare',
    ...units.map((u) => '#practice/' + u.id),
    ...library.map((r) => '#opening/' + r.id + '/tasks'),
    ...pairs.map((p) => '#compare/' + p.id + '/1/blitz'),
  ]
  for (const hash of paths) assert.equal(address(resolvePage(hash, {})), hash)
})
test('Удалённые и повреждённые маршруты ведут на доступные страницы', () => {
  for (const hash of ['#today', '#practice/missing', '#opening/missing', '#unknown'])
    assert.equal(resolvePage(hash, {}), null)
  assert.equal(resolvePage('#progress/%', {}).name, 'Мой прогресс')
  assert.equal(resolvePage('#opening/french/unknown/constructor', {}).mode, 'learn')
  assert(resolvePage('#drill/scotch/classical', {}).personal)
})
