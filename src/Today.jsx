import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Board } from './Board'
import { act, begin, currentCard, durations, finished, isLast, makeDeck, selection, summary } from './daily'
import './today.css'

const dateLabel = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
const today = { daily: true, name: 'Сегодня' }
export function TodayLink({ book, save, open }) {
  const daily = book.daily
  const run = daily?.run
  const active = run && !finished(run)
  const personal = selection(book).length > 0
  const [now] = useState(Date.now)
  const recent = run && finished(run) && new Date(now).toDateString() === new Date(run.ended).toDateString()
  function start(minutes) {
    save({ daily: begin(book, minutes) })
    open(today)
  }
  return (
    <section className="today-link" aria-label="Сегодня">
      <div>
        <h2>Сегодня</h2>
        <p>
          {active
            ? run.minutes + ' мин · Решено позиций — ' + run.answers.length
            : personal
              ? 'Тренировка по твоим вариантам и повторение'
              : 'Готовое занятие · Шотландская и французская'}
        </p>
      </div>
      {active ? (
        <button className="primary" onClick={() => open(today)}>
          Продолжить занятие
        </button>
      ) : (
        <div className="today-options">
          {durations.map((n) => (
            <button key={n} onClick={() => start(n)}>
              {n} мин
            </button>
          ))}
        </div>
      )}
      {recent && (
        <button className="recent" onClick={() => open(today)}>
          Итог последнего занятия →
        </button>
      )}
    </section>
  )
}

function Result({ daily, back, open }) {
  const { total, independent, hints, errors, recovered, next } = summary(daily)
  return (
    <main className="today-result panel">
      <span className="eyebrow">Сегодня · {daily.run.minutes} мин</span>
      <h2>{total ? 'Занятие завершено' : 'Занятие остановлено'}</h2>
      {total > 0 ? (
        <>
          <p>
            Самостоятельно с первой попытки —{' '}
            <strong>
              {independent} из {total}
            </strong>
          </p>
          <dl>
            <div>
              <dt>С подсказкой</dt>
              <dd>{hints}</dd>
            </div>
            <div>
              <dt>С ошибкой</dt>
              <dd>{errors}</dd>
            </div>
            <div>
              <dt>Исправлено при повторе</dt>
              <dd>{recovered}</dd>
            </div>
          </dl>
          {next && <p>Ближайшее повторение этих позиций — {dateLabel(next)}.</p>}
        </>
      ) : (
        <p>Можно начать новое занятие в любое время.</p>
      )}
      {total > 0 && (
        <button onClick={() => open({ insights: true, name: 'Мой прогресс' })}>Мой прогресс</button>
      )}
      <button className="primary" onClick={back}>
        На главную
      </button>
    </main>
  )
}

function Clock({ run, read, expire }) {
  const [elapsed, setElapsed] = useState(run.elapsed)
  useEffect(() => {
    const tick = () => {
      const active = read()
      setElapsed(active)
      expire(active >= run.minutes * 60000)
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [read, expire, run.minutes])
  const left = Math.max(0, run.minutes * 60 - Math.floor(elapsed / 1000))
  return (
    <span className="daily-clock">
      {left ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : 'Можно закончить позицию'}
    </span>
  )
}

function Training({ daily, save, sound, animate, back, pauseRef }) {
  const { run } = daily
  const deck = useMemo(() => makeDeck(run.ids), [run.ids])
  const card = currentCard(deck, run)
  const [invalid, warn] = useState(false)
  const [timeUp, expire] = useState(false)
  const clock = useRef(null)
  const latest = useRef(daily)
  useLayoutEffect(() => {
    latest.current = daily
  }, [daily])
  const [read] = useState(() => () => {
    const { elapsed, start } = clock.current
    return elapsed + (start === null ? 0 : Math.max(0, Date.now() - start))
  })
  useLayoutEffect(() => {
    const resume = () => {
      if (clock.current?.start != null) return
      clock.current = { start: document.hidden ? null : Date.now(), elapsed: latest.current.run.elapsed }
    }
    const suspend = () => {
      if (clock.current.start === null || finished(latest.current.run)) return
      const elapsed = read()
      clock.current = { start: null, elapsed }
      const saved = latest.current
      latest.current = { ...saved, run: { ...saved.run, elapsed } }
      save({ daily: latest.current })
    }
    const visibility = () =>
      document.hidden || document.querySelector('dialog[open]') ? suspend() : resume()
    resume()
    pauseRef.current = { suspend, resume }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', suspend)
    window.addEventListener('pageshow', resume)
    return () => {
      pauseRef.current = null
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', suspend)
      window.removeEventListener('pageshow', resume)
    }
  }, [pauseRef, save, read])

  function submit(action) {
    if (latest.current !== daily) return
    const elapsed = read()
    const updated = act({ ...daily, run: { ...run, elapsed } }, deck, action, Date.now())
    latest.current = updated
    save({ daily: updated })
    warn(false)
    if (action.type === 'move') sound(updated.run.current.solved ? 'correct' : 'wrong')
    if (action.type === 'next' && !finished(updated.run)) {
      if (updated.run.queue[0].follow) sound('move')
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }
  const item = run.queue[0],
    current = run.current
  const choice = card?.options[current.option ?? 0]
  if (!choice || (current.solved && choice.next.san !== current.san))
    return (
      <main className="panel">
        <p>Эта позиция изменилась в учебнике. Сохрани итог и начни новое занятие.</p>
        <button onClick={() => submit({ type: 'end' })}>Завершить</button>
      </main>
    )
  const { row, unit, next, i } = choice
  const black = card.position.fen.split(' ')[1] === 'b'
  const solved = current.solved
  const follow = run.queue[1]?.follow
  const last = isLast(run) || timeUp
  const message = invalid
    ? 'Так ходить нельзя. Попробуй другое поле.'
    : current.wrong
      ? row
        ? 'Такой ответ не входит в выбранные варианты. Найди подготовленный ход.'
        : 'Сопоставь ход с целью позиции и попробуй ещё раз.'
      : ''
  const boardKey = run.answers.length - Number(!!solved) - Number(!!item.follow)
  return (
    <main className="workspace daily">
      <div className="boardbox">
        <Board
          key={boardKey}
          position={solved ? next : card.position}
          black={black}
          animate={animate}
          arrow={!solved && current.hint ? [next.mf, next.mt] : null}
          onMove={
            solved ? null : (from, to, legal) => (legal ? submit({ type: 'move', from, to }) : warn(true))
          }
        />
      </div>
      <section className="panel">
        <div className="daily-head">
          <span className="eyebrow">
            {black ? 'За чёрных' : 'За белых'} ·{' '}
            {item.retry ? 'Ещё раз' : item.due ? 'Повторение' : row ? 'Репертуар' : 'Практикум'}
          </span>
          <Clock run={run} read={read} expire={expire} />
        </div>
        <progress
          aria-label="Ход занятия"
          value={run.answers.length}
          max={run.answers.length + run.queue.length - Number(!!solved)}
        />
        <h2 aria-live="polite">
          {solved ? 'Верно · ' + next.san : item.follow ? 'Соперник сыграл ' + card.position.san : 'Твой ход'}
        </h2>
        {solved ? (
          <>
            <p>{row ? row.v.moves[i].note.replace(/^⭐\s*/, '') : 'План всей комбинации. ' + unit.why}</p>
            <p className="daily-caption">{row ? row.o.name + ' · ' + row.v.name : unit.name}</p>
            <button className="primary" onClick={() => submit({ type: 'next' })}>
              {last ? 'Посмотреть итог' : follow ? 'Ответ соперника' : 'Дальше'}
            </button>
          </>
        ) : (
          <>
            <p>
              {card.prompt ||
                (run.ids.length
                  ? 'Как продолжить по своему репертуару?'
                  : 'Вспомни продолжение из учебника.')}
            </p>
            <p role="status">{message}</p>
            <button disabled={current.hint} onClick={() => submit({ type: 'hint' })}>
              {current.hint ? 'Подсказка на доске' : 'Подсказка'}
            </button>
          </>
        )}
        <div className="daily-actions">
          <button onClick={back}>На паузу</button>
          {!solved || !last ? <button onClick={() => submit({ type: 'end' })}>Завершить</button> : null}
        </div>
      </section>
    </main>
  )
}

export function Today(props) {
  return finished(props.daily.run) ? (
    <Result daily={props.daily} back={props.back} open={props.open} />
  ) : (
    <Training {...props} />
  )
}
