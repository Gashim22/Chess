import { validDaily, validMove } from './dailySchema.js'
const key = 'chess_book_v2'
const legacy = 'chess_v1'
const isRecord = x => x !== null && typeof x === 'object' && !Array.isArray(x)

function readObject(name) {
  const raw = localStorage.getItem(name)
  const value = raw === null ? {} : JSON.parse(raw)
  if (!isRecord(value)) throw new Error('Некорректный формат данных')
  return value
}

function readBook() {
  const book = readObject(key)
  for (const [id,value] of Object.entries(book)) {
    if (id === 'lines') {
      for (const marks of Object.values(record(value))) {
        record(marks)
        for (const mode of ['l','p','q','side']) if (mode in marks) check(typeof marks[mode]==='boolean')
      }
    } else validateEntry(id,value)
  }
  return book
}

export function readProgress() {
  let old = {}, book, error = ''
  try { old = readObject(legacy) }
  catch { error = 'Не удалось прочитать старый прогресс. Исходные данные сохранены без изменений.' }
  try {
    book = readBook()
  } catch {
    return {old, book:{}, blocked:true, error:'Не удалось прочитать прогресс. Запись отключена, выгрузите копию.'}
  }
  return {old, book, error}
}

export function result(state, opening, variation) {
  return {...state.old[opening]?.[variation], ...state.book.lines?.[opening+'/'+variation]}
}

export function saveProgress(state, patch) {
  let book = state.book, failed = false
  try {
    if (!state.blocked) {
      book = readBook()
    }
  } catch { failed = true }
  const changes = [...(state.changes || []),patch]
  for (const change of changes) {
    if (change.line) {
      const {id, mode} = change.line
      if (book.lines?.[id]?.[mode] === true) {
        if (changes.length === 1 && !failed && !state.blocked) return {...state,book}
        continue
      }
      book = {...book, lines:{...book.lines, [id]:{...book.lines?.[id], [mode]:true}}}
    } else book = {...book,...change}
  }
  try {
    if (state.blocked || failed) throw new Error()
    localStorage.setItem(key,JSON.stringify(book))
    return {...state,book,changes:[],pending:false}
  } catch {
    return {...state,book,changes,pending:true}
  }
}

export function snapshot(state) {
  const data = {version:2, session:state.book, pending:!!state.pending, savedAt:new Date().toISOString()}
  for (const name of [legacy,key]) {
    try { data[name] = localStorage.getItem(name) }
    catch { data.unavailable = true }
  }
  return data
}

export function backup(state) {
  const data = snapshot(state)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  link.download = 'chess-book.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

function check(valid) {
  if (!valid) throw new Error('Файл повреждён или имеет неподдерживаемый формат.')
}

function record(value) {
  check(isRecord(value))
  return value
}

function unpack(raw) {
  if (raw == null) return {}
  check(typeof raw === 'string')
  return record(JSON.parse(raw))
}

function validateEntry(id, value) {
  if (id.startsWith('fixed_')) { check(Number.isSafeInteger(value) && value>=0); return true }
  if (id.startsWith('pair_')) { check(typeof value==='boolean'); return true }
  if (id === 'daily') { check(validDaily(value)); return true }
  if (id === 'primary_white' || id === 'primary_black') {
    check(typeof value === 'string' && (value === '' || /^[a-z0-9_-]+\/[a-z0-9_-]+$/i.test(value)))
  } else if (['animate','audio','dark'].includes(id) || /^(star|seen|fork|plan|error|trap|repertoire)_/.test(id)) {
    check(typeof value === 'boolean')
  } else if (id === 'lesson' || /^(practice_v3|course)_/.test(id)) {
    record(value)
    for (const field of ['completed','done','assisted','solved']) {
      if (field in value) check(typeof value[field] === 'boolean')
    }
    for (const field of ['step','interval','due']) {
      if (field in value) check(Number.isSafeInteger(value[field]) && value[field] >= 0)
    }
    if ('message' in value) check(typeof value.message === 'string')
    if (id === 'lesson') {
      check(Number.isInteger(value.step) && value.step <= 12)
      if ('hint' in value) check(Number.isInteger(value.hint) && value.hint >= 0 && value.hint <= 3)
    }
    if (id.startsWith('practice_v3_')) {
      if ('first' in value) check(Object.values(record(value.first)).every(validMove))
      if ('hint' in value) check(typeof value.hint === 'boolean')
      if ('interval' in value) check(value.interval <= 2)
      if (value.done) check(value.solved && value.completed && value.due && value.step)
    }
  } else return false
  return true
}

export function previewBackup(text) {
  const data = record(JSON.parse(text))
  check(data.version === 2 && !data.unavailable)
  const session = record(data.session)
  const disk = unpack(data[key])
  const old = unpack(data[legacy])
  const local = readProgress()
  if (local.error) throw new Error('Сначала сохраните копию повреждённых местных данных.')
  const book = {...local.book}
  let added = 0, conflicts = 0, skipped = 0
  function line(id, marks) {
    check(/^[^/]+\/[^/]+$/.test(id))
    const [opening, variation] = id.split('/')
    const current = result({old:local.old,book},opening,variation)
    for (const [mode, done] of Object.entries(record(marks))) {
      if (!['l','p','q','side'].includes(mode)) { skipped++; continue }
      check(typeof done === 'boolean')
      if (done && !current[mode]) {
        book.lines = {...book.lines,[id]:{...book.lines?.[id],[mode]:true}}
        added++
      }
    }
  }
  for (const [opening, variations] of Object.entries(old)) {
    for (const [variation, marks] of Object.entries(record(variations))) line(opening+'/'+variation,marks)
  }
  for (const source of [disk,session]) {
    if ('lines' in source) for (const [id,marks] of Object.entries(record(source.lines))) line(id,marks)
  }
  const entries = data.pending === false ? {...session,...disk} : {...disk,...session}
  for (const [id,value] of Object.entries(entries)) {
    if (id === 'lines') continue
    if (!validateEntry(id,value)) { skipped++; continue }
    if (!Object.hasOwn(book,id)) {
      book[id] = value
      added++
    } else if (JSON.stringify(book[id]) !== JSON.stringify(value)) conflicts++
  }
  return {book, added, conflicts, skipped, before:JSON.stringify(local)}
}

export function applyBackup(preview) {
  const current = readProgress()
  if (JSON.stringify(current) !== preview.before) throw new Error('Данные изменились. Выберите файл заново.')
  if (preview.added) {
    try { localStorage.setItem(key,JSON.stringify(preview.book)) }
    catch { throw new Error('Не удалось записать копию. Местные данные сохранены.') }
  }
  return {...current,book:preview.book}
}
