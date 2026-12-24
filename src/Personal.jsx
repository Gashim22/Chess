import { useState } from 'react'
import { library, primaryKey, selectedLines, selectionKey, toggleLine } from './repertoireIndex'
import { result } from './progress'
import { PieceSVG } from './PieceSVG'

export function Personal({ page, state, save, open }) {
  const { book } = state
  const color = page.color
  const rows = selectedLines(book, color)
  const [editing, edit] = useState(false)
  const choosing = editing || !rows.length
  const train = (row) => open({ name: 'Мой репертуар', drill: row.id, color, returnTo: page })
  return (
    <main className="personal">
      <div className="tabs">
        {['white', 'black'].map((c) => (
          <button
            key={c}
            aria-pressed={color === c}
            onClick={() => {
              edit(false)
              open({ ...page, color: c })
            }}
          >
            {c === 'white' ? 'За белых' : 'За чёрных'} · {selectedLines(book, c).length}
          </button>
        ))}
      </div>
      {!choosing ? (
        <>
          <section className="panel">
            <span className="eyebrow">Основной вариант</span>
            <h2>{rows[0].o.name}</h2>
            <p>{rows[0].v.name}</p>
            <p>
              Начни с основной линии. Если сыграешь ход из другого выбранного варианта, тренировка продолжится
              по нему.
            </p>
            <button className="primary" onClick={() => train(rows[0])}>
              Тренировать репертуар
            </button>
          </section>
          <div className="row">
            <h2>Мои варианты</h2>
            <button onClick={() => edit(true)}>Изменить</button>
          </div>
          {rows.map(({ o, v, id }, i) => {
            const flags = result(state, o.id, v.id)
            return (
              <section className="personal-line" key={id}>
                <div className="row">
                  <span className="eyebrow">
                    {v.eco}
                    {flags.p ? ' · Практика пройдена' : ''}
                  </span>
                  <button aria-pressed={i === 0} onClick={() => save({ [primaryKey(color)]: id })}>
                    {i === 0 ? '★ Основной' : 'Сделать основным'}
                  </button>
                </div>
                <strong>{o.name}</strong>
                <p>{v.name}</p>
                <div className="actions">
                  <button onClick={() => open({ ...o, variant: v.id, returnTo: page })}>Изучить</button>
                  <button onClick={() => train(rows[i])}>Разыграть</button>
                </div>
              </section>
            )
          })}
        </>
      ) : (
        <>
          <div className="row">
            <h2>Выбор вариантов</h2>
            <button className="primary" disabled={!rows.length} onClick={() => edit(false)}>
              Готово
            </button>
          </div>
          <p>
            Отметь нужные линии. Выбор сохраняется сразу. Если убрать вариант, результаты останутся в
            учебнике.
          </p>
          {library
            .filter((row) => row.color === color)
            .map((row) => (
              <label key={row.id}>
                <span>
                  <strong>{row.o.name}</strong>
                  <small>
                    {row.v.eco} · {row.v.name}
                  </small>
                </span>
                <input
                  type="checkbox"
                  checked={!!book[selectionKey(row.id)]}
                  onChange={() => {
                    edit(true)
                    save(toggleLine(book, row))
                  }}
                />
              </label>
            ))}
          {!!rows.length && (
            <button
              className="primary"
              onClick={() => {
                edit(false)
                window.scrollTo(0, 0)
              }}
            >
              К выбранным вариантам
            </button>
          )}
        </>
      )}
    </main>
  )
}

export function PersonalLink({ book, open }) {
  const white = selectedLines(book, 'white').length,
    black = selectedLines(book, 'black').length
  return (
    <button
      className="personal-link"
      onClick={() =>
        open({ personal: true, name: 'Мой репертуар', color: white || !black ? 'white' : 'black' })
      }
    >
      <span className="icon">
        <PieceSVG type="r" color="w" />
      </span>
      <span>
        <strong>Мой репертуар</strong>
        <small>
          {white + black
            ? 'За белых · ' + white + '　За чёрных · ' + black
            : 'Выбрать дебюты за белых и чёрных'}
        </small>
      </span>
      <span aria-hidden="true">›</span>
    </button>
  )
}
