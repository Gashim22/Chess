import { OPENINGS } from './openings.js'
import { units } from './practice.js'
import { library, selectedLines } from './repertoireIndex.js'

const modes = ['learn', 'plan', 'trap', 'error', 'tasks', 'model', 'deep', 'fork', 'repeat']
const lab = { insights: true, lab: true, name: 'Сравнение позиций' }
const progress = { insights: true, name: 'Мой прогресс' }
export function address(p) {
  if (!p) return '#'
  if (p === 'lesson') return '#lesson'
  if (p.daily) return '#today'
  if (p.unit) return '#practice/' + p.unit
  if (p.personal) return '#personal/' + p.color
  if (p.drill) return '#drill/' + p.drill
  if (p.position) return '#progress/' + encodeURIComponent(p.position)
  if (p.pair) return '#compare/' + p.pair + '/' + p.i + '/' + p.mode
  if (p.lab) return '#compare'
  if (p.insights) return '#progress'
  return '#opening/' + p.id + '/' + (p.variant || p.variations[0].id) + '/' + (p.mode || 'learn')
}

export function resolvePage(hash, book) {
  const [type, id, v, mode] = hash.slice(1).split('/')
  if (type === 'lesson') return 'lesson'
  if (type === 'today' && book.daily) return { daily: true, name: 'Сегодня' }
  if (type === 'progress') {
    if (!id) return progress
    try {
      return {
        ...progress,
        position: decodeURIComponent(id),
        returnTo: progress,
        name: 'Работа над ошибками',
      }
    } catch {
      return progress
    }
  }
  if (type === 'compare')
    return id && /^[a-z0-9_-]+$/.test(id) && ['0', '1'].includes(v)
      ? { ...lab, pair: id, i: Number(v), mode: mode === 'blitz' ? 'blitz' : 'rapid', returnTo: lab }
      : lab
  if (type === 'practice') {
    const item = units.find((x) => x.id === id)
    if (item) return { unit: id, name: item.name }
  }
  if (type === 'personal' || type === 'drill') {
    const row = library.find((x) => x.id === id + '/' + v)
    const color = type === 'drill' ? row?.color || 'white' : id === 'black' ? 'black' : 'white'
    const home = { personal: true, name: 'Мой репертуар', color }
    return type === 'drill' && row && selectedLines(book, color).includes(row)
      ? { drill: row.id, color, name: home.name, returnTo: home }
      : home
  }
  if (type === 'opening') {
    const o = OPENINGS.find((x) => x.id === id)
    if (o)
      return {
        ...o,
        variant: o.variations.find((x) => x.id === v)?.id || o.variations[0].id,
        mode: modes.includes(mode) ? mode : 'learn',
      }
  }
  return null
}
