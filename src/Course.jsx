import { MoveIcon } from './MoveIcon'
import { origins } from './origins'
import { Board } from './Board'
import { useState, useMemo, useRef } from 'react'
import { sections as syllabus, units, prepare, key, restart, solvedPatch } from './practice.js'

const same = (a, b) => a[0] === b[0] && a[1] === b[1]

export function Contents({ book, open, save }) {
  const [now] = useState(Date.now)
  const sections = [
    ['На повторение', units.filter(({ id }) => (book[key(id)] ?? book['course_' + id])?.due <= now)],
    ['Закладки', units.filter(({ id }) => book['star_' + id])],
    ...syllabus,
  ]
  return (
    <>
      <div className="row">
        <h2>Практикум</h2>
        <span>3–10 мин</span>
      </div>
      {sections.map(
        ([name, items], i) =>
          items.length > 0 && (
            <details key={name}>
              <summary>
                {name}
                {' · ' +
                  (i === 0
                    ? items.length
                    : items.filter(({ id }) => book[key(id)]?.completed).length + '/' + items.length)}
              </summary>
              {items.map(({ id, name: title }) => {
                const progress = book[key(id)]
                return (
                  <button
                    key={id}
                    onClick={() => {
                      if (i === 0 && progress?.done) save({ [key(id)]: restart(progress) })
                      open({ name: title, unit: id })
                    }}
                  >
                    <span>{title}</span>
                    <small>
                      {i === 0
                        ? 'Повторить'
                        : progress?.done
                          ? progress.assisted
                            ? 'С помощью ✓'
                            : 'Самостоятельно ✓'
                          : progress?.step
                            ? 'Продолжить'
                            : book['course_' + id]?.completed
                              ? 'Обновлено'
                              : '→'}
                    </small>
                  </button>
                )
              })}
            </details>
          ),
      )}
    </>
  )
}

export function Unit({ unit, ...props }) {
  return <Practice key={unit} item={units.find((x) => x.id === unit)} {...props} />
}

function Practice({ item, showScotch, book, save, sound, animate, back }) {
  const { id, name, game, why, compare } = item
  const boardBox = useRef(null)
  const { main, lines, decisions, count, black } = useMemo(() => prepare(item), [item])
  const previous = book['course_' + id]
  const stored = book[key(id)] || {}
  const stale =
    stored.step > count || (stored.done && stored.step !== count) || (stored.solved && !stored.step)
  const saved = stale ? restart(stored) : stored
  const step = saved.step ?? 0
  const [review, setReview] = useState(null)
  const { position, target, branch, goal } = decisions[Math.max(0, step - 1)]
  const active = step > 0 && !saved.solved
  const update = (patch) => save({ [key(id)]: { ...saved, ...patch } })
  const prompt = branch
    ? 'Вернись к первому ходу. На этот раз соперник ответил ' + position.san + '. Как меняется расчёт?'
    : item.prompts?.[step - 1] ||
      (step === 1 ? 'Найди сильнейший ход.' : 'Продолжи расчёт после ' + position.san + '.')
  const hint =
    item.hints?.[step - 1] ||
    (step === 1 ? item.hint : 'Стрелка показывает следующий ход проверенного варианта.')
  function move(from, to, legal) {
    if (!legal) return update({ message: 'Так ходить нельзя. Проверь доступные поля.' })
    const correct = same(from, target.mf) && same(to, target.mt)
    sound(correct ? 'correct' : 'wrong')
    const first = { ...saved.first, [step]: saved.first?.[step] ?? [from, to] }
    if (!correct) {
      const other = lines[1][1][1]
      const known = step === 1 && same(from, other.mf) && same(to, other.mt)
      const message = known
        ? 'На ' +
          other.san +
          ' соперник может ответить ' +
          lines[1][1][2].san +
          '. Сравни с другим продолжением.'
        : game
          ? 'Ход легален. Сравни его с проверенным продолжением — какие ответы есть у соперника?'
          : 'Ход легален. Попробуй выполнить именно указанный план.'
      return update({ first, assisted: true, message })
    }
    update({ first, solved: true, message: '', ...solvedPatch(saved, step, count, new Date().getTime()) })
  }
  const visible = review ? lines[review.line][1][review.ply] : saved.solved ? target : position
  const intro = game
    ? 'После ' + main[0].san + ' выбери два хода-кандидата. Для каждого рассчитай самый неудобный ответ.'
    : 'Учебная позиция. Найди ход для заданного плана. В разборе сравни его с другим способом игры.'
  return (
    <div className="workspace practice">
      <div className="boardbox" ref={boardBox}>
        <Board
          position={visible}
          black={black}
          animate={animate && !!step}
          onMove={active ? move : null}
          arrow={active && saved.hint ? [target.mf, target.mt] : null}
        />
        {review && (
          <div className="actions nav">
            <button
              aria-label="Предыдущий ход"
              disabled={!review.ply}
              onClick={() => setReview({ ...review, ply: review.ply - 1 })}
            >
              <MoveIcon mark="‹" />
            </button>
            <span>
              {review.ply ? visible.san : 'Позиция'} · {review.ply}/{lines[review.line][1].length - 1}
            </span>
            <button
              aria-label="Следующий ход"
              disabled={review.ply === lines[review.line][1].length - 1}
              onClick={() => setReview({ ...review, ply: review.ply + 1 })}
            >
              <MoveIcon mark="›" />
            </button>
            <button aria-label="Закрыть разбор" onClick={() => setReview(null)}>
              ×
            </button>
          </div>
        )}
      </div>
      <section className="panel">
        <span className="eyebrow">
          {step ? 'Решение ' + step + ' из ' + count : game ? 'Партия Lichess' : 'Выбор плана'} ·{' '}
          {black ? 'За чёрных' : 'За белых'}
        </span>
        <div className="unit-title">
          <h2>{name}</h2>
          <button
            aria-label="Закладка"
            aria-pressed={!!book['star_' + id]}
            onClick={() => save({ ['star_' + id]: !book['star_' + id] })}
          >
            {book['star_' + id] ? '★' : '☆'}
          </button>
        </div>
        {!step && previous && (
          <details>
            <summary>Прежний результат сохранён</summary>
            <p>
              {previous.completed
                ? 'Предыдущая версия пройдена.'
                : 'Предыдущая версия — шаг ' + (previous.step || 0) + '.'}{' '}
              Позиция изменилась, поэтому новое решение записывается отдельно.
            </p>
          </details>
        )}
        {(!game || origins[game]) && (
          <details>
            <summary>Как возникла позиция</summary>
            <p>{origins[game] ? origins[game] + ' ' + item.start : item.start}</p>
          </details>
        )}
        {!step ? (
          <>
            {stale && (
              <p>Состав задания изменился. Прошлый результат сохранён. Начни новый разбор с первого хода.</p>
            )}
            <p>{intro}</p>
            {game && <p>{item.prompt}</p>}
          </>
        ) : (
          active && <p>{goal || (step === 1 && game ? item.prompt : prompt)}</p>
        )}
        <div aria-live="polite">
          {active && saved.message && <p>{saved.message}</p>}
          {active && saved.hint && <p>{hint}</p>}
          {saved.solved && <h3>{review ? lines[review.line][0] : 'Верно · ' + target.san}</h3>}
          {saved.solved && !saved.done && (
            <p>
              {decisions[step]?.branch
                ? 'Теперь проверь другой ответ на твой первый ход.'
                : 'Перед следующим ходом рассчитай ответ соперника.'}
            </p>
          )}
        </div>
        {saved.done && (
          <>
            <p>
              <strong>Основная линия. </strong>
              {why}
            </p>
            <div className="actions">
              {lines.map(([label, seq], line) => (
                <button
                  key={label}
                  aria-pressed={review?.line === line}
                  onClick={() => {
                    setReview({ line, ply: 0 })
                    boardBox.current?.scrollIntoView({ block: 'nearest' })
                  }}
                >
                  {label} · {seq[1].san}
                  {line === 2 ? ' ' + seq[2].san : ''}
                </button>
              ))}
            </div>
            <p>
              <strong>Сравнение вариантов. </strong>
              {compare}
            </p>
            {game && (
              <p>
                <a href={item.url} target="_blank" rel="noreferrer">
                  Партия Lichess
                </a>{' '}
                ·{' '}
                <a href={'https://lichess.org/training/' + game} target="_blank" rel="noreferrer">
                  Задача {game}
                </a>
              </p>
            )}
            <strong>Урок пройден {saved.assisted ? 'с помощью' : 'самостоятельно'}</strong>
            <p>Следующее повторение — {new Date(saved.due).toLocaleDateString('ru-RU')}.</p>
          </>
        )}
        <div className="actions">
          {active ? (
            <button
              className="primary"
              disabled={saved.hint}
              onClick={() => update({ hint: true, assisted: true, message: '' })}
            >
              Подсказка
            </button>
          ) : saved.done ? (
            <button className="primary" onClick={back}>
              Назад
            </button>
          ) : (
            <button
              className="primary"
              onClick={() => update({ step: step + 1, solved: false, hint: false, message: '' })}
            >
              {step ? (decisions[step]?.branch ? 'Вторая защита' : 'Ответ соперника') : 'Попробовать'}
            </button>
          )}
          {saved.done && showScotch && id === 'scotch' && (
            <button onClick={showScotch}>Шотландская партия →</button>
          )}
          {step > 0 && (
            <button
              onClick={() => {
                setReview(null)
                save({ [key(id)]: restart(saved) })
              }}
            >
              Сначала
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
