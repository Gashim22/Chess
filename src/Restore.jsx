import { useRef, useState } from 'react'
import { applyBackup, previewBackup } from './progress.js'

export function Restore({ onRestore }) {
  const input = useRef(null)
  const [preview, show] = useState(null)
  const [message, report] = useState('')
  const [busy, setBusy] = useState(false)
  async function select(event) {
    const file = event.target.files[0]
    if (!file) return
    event.target.value = ''
    show(null)
    report('')
    setBusy(true)
    try {
      show(previewBackup(await file.text()))
    } catch (error) {
      report(error instanceof SyntaxError ? 'Не удалось прочитать JSON. Проверьте файл.' : error.message)
    } finally { setBusy(false) }
  }
  function confirm() {
    try {
      onRestore(applyBackup(preview))
      report('Прогресс восстановлен. Добавлено записей — ' + preview.added + '.')
    } catch (error) { report(error.message) }
    show(null)
  }
  return <section className="restore">
    <input ref={input} hidden type="file" accept=".json,application/json" onChange={select} />
    <button disabled={busy} onClick={() => input.current.click()}>Восстановить из копии</button>
    <div role="status">
      {message}
      {preview && <>
        <p>{preview.added ? 'Новых записей — ' + preview.added + '.' : 'Новых записей нет.'}</p>
        {!!preview.conflicts && <p>Оставим местные версии записей — {preview.conflicts}.</p>}
        {!!preview.skipped && <p>Неизвестные поля останутся только в файле — {preview.skipped}.</p>}
        {!!preview.added && <p>Добавим недостающие данные и откроем учебник. Местные результаты сохранятся.</p>}
        <div className="actions">
          {!!preview.added && <button onClick={confirm}>Добавить записи</button>}
          <button onClick={() => show(null)}>Отмена</button>
        </div>
      </>}
    </div>
  </section>
}
