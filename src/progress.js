const key = 'chess_book_v2'
const legacy = 'chess_v1'
const isRecord = x => x !== null && typeof x === 'object' && !Array.isArray(x)

function readObject(name) {
  const raw = localStorage.getItem(name)
  const value = raw === null ? {} : JSON.parse(raw)
  if (!isRecord(value)) throw new Error('Некорректный формат данных')
  return value
}

export function readProgress() {
  let old = {}, book, error = ''
  try { old = readObject(legacy) }
  catch { error = 'Не удалось прочитать старый прогресс. Исходные данные сохранены без изменений.' }
  try {
    book = readObject(key)
    if (book.lines !== undefined && !isRecord(book.lines)) throw new Error()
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
      const current = readObject(key)
      if (current.lines !== undefined && !isRecord(current.lines)) throw new Error()
      book = current
    }
  } catch { failed = true }
  const changes = [...(state.changes || []),patch]
  for (const change of changes) {
    if (change.line) {
      const {id, mode} = change.line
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

export function backup(state) {
  const data = {version:2, session:state.book}
  for (const name of [legacy,key]) {
    try { data[name] = localStorage.getItem(name) }
    catch { data.unavailable = true }
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  link.download = 'chess-book.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
