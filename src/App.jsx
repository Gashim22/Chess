import { address, resolvePage } from './navigation'
import { Today, TodayLink } from './Today'
import { Personal, PersonalLink } from './Personal'
import {
  library,
  linePositions,
  preparedReply,
  replyIndex,
  selectedLines,
  selectionKey,
  toggleLine,
} from './repertoireIndex'
import { MoveIcon } from './MoveIcon'
import { positions as branchPositions } from './practice.js'
import { guides } from './guides'
import { alternatives, findAnswer, sameMove } from './repertoire'
import { Contents, Unit } from './Course.jsx'
import { Strategy } from './Strategy'
import { plans } from './plans'
import { lazy, Suspense, useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from 'react'
import { OPENINGS } from './openings'
import { Board } from './Board'
import { PieceSVG } from './PieceSVG'
import { Lesson } from './Lesson'
import { readProgress, saveProgress, result, backup } from './progress'
import { playSound } from './sound'
import { Restore } from './Restore'
import './App.css'
import './motion.css'

const Insights = lazy(() => import('./Insights.jsx'))
const Chapter = lazy(() => import('./Chapter.jsx'))

function isDone(state, o, v) {
  const { l, p } = result(state, o.id, v.id)
  return l && p
}

function Catalog({ state, open, save, lesson }) {
  const [filter, setFilter] = useState('all')
  const [query, search] = useState('')
  const list = OPENINGS.filter(
    (o) =>
      (filter === 'all' || o.playAs === filter) &&
      [o.name, ...o.variations.flatMap((v) => [v.name, v.eco])]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  const completed = OPENINGS.flatMap((o) => o.variations.filter((v) => isDone(state, o, v))).length
  return (
    <main className="catalog">
      <TodayLink book={state.book} save={save} open={open} />
      <div className="feature">
        <div>
          <span className="eyebrow">Интерактивный урок · 5 мин</span>
          <h1>Французская защита</h1>
          <p>Пешечная цепь и борьба за центр</p>
          <button className="primary" onClick={lesson}>
            {state.book.lesson?.step === 12
              ? 'Повторить урок'
              : state.book.lesson?.step
                ? 'Продолжить урок'
                : 'Начать урок'}{' '}
            →
          </button>
        </div>
        <div className="art" aria-hidden="true">
          <svg className="dial" viewBox="-110 -110 220 220" fill="none" stroke="currentColor">
            <circle r="100" strokeDasharray="0.8 5.483" strokeWidth="4" />
            <circle r="94" strokeWidth=".55" />
            {Array.from({ length: 8 }, (_, i) => (
              <path
                key={i}
                transform={`rotate(${i * 45})`}
                d="M0 -104L2 -99L0 -90L-2 -99Z"
                fill="currentColor"
                stroke="none"
              />
            ))}
          </svg>
          <PieceSVG type="n" color="w" />
        </div>
      </div>

      <PersonalLink book={state.book} open={open} />
      <div className="insight-links">
        <button onClick={() => open({ insights: true, name: 'Мой прогресс' })}>Мой прогресс</button>
        <button onClick={() => open({ insights: true, lab: true, name: 'Сравнение позиций' })}>
          Сравнение позиций
        </button>
      </div>
      <Contents book={state.book} open={open} save={save} />
      <div className="row">
        <h2>Дебюты</h2>
        <span>
          {completed} из {OPENINGS.reduce((n, o) => n + o.variations.length, 0)} вариантов пройдено
        </span>
      </div>
      <div className="row filters">
        <div className="tabs">
          {[
            ['all', 'Все'],
            ['white', 'За белых'],
            ['black', 'За чёрных'],
          ].map(([value, label]) => (
            <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>
              {label}
            </button>
          ))}
        </div>
        <input
          type="search"
          placeholder="Дебют, вариант или ECO"
          aria-label="Найти дебют"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <div className="library">
        {list.map((o) => {
          const done = o.variations.filter((v) => isDone(state, o, v)).length
          return (
            <button className="entry" key={o.id} onClick={() => open(o)}>
              <span className="icon">
                <PieceSVG type="p" color={o.playAs[0]} />
              </span>
              <span>
                <strong>{o.name}</strong>
                <small>
                  {o.playAs === 'white' ? 'Белые' : 'Чёрные'} · {o.variations.map((v) => v.eco).join(' / ')}
                </small>
              </span>
              <span className="count">
                {done}/{o.variations.length} ›
              </span>
            </button>
          )
        })}
      </div>
      {!list.length && <p>Совпадений нет. Измени запрос или цвет.</p>}
    </main>
  )
}

function Drill({ page, open, state, save, sound, animate, back }) {
  const rows = selectedLines(state.book, page.color)
  const row = rows.find((item) => item.id === page.drill) || rows[0]
  const complete = useCallback((mode, id) => save({ line: { id, mode } }), [save])
  if (!row) return <Personal page={page.returnTo} {...{ open, state, save }} />
  const { o, v } = row
  function nextLine(id) {
    const done = [...new Set([...(page.done || []), id])]
    const next = rows.find((item) => !done.includes(item.id))
    if (next) open({ ...page, drill: next.id, done, round: (page.round || 0) + 1 })
    else back()
  }
  return (
    <main>
      <Line
        key={row.id + ':' + (page.round || 0)}
        practice
        personal
        book={state.book}
        positions={linePositions(v)}
        {...{ o, v, complete, sound, animate, nextLine }}
        done={page.done || []}
      />
    </main>
  )
}

function Line({
  o,
  v,
  practice,
  positions,
  complete,
  sound,
  animate,
  switchMode,
  nextLine,
  flags,
  setMode,
  book,
  personal = false,
  done,
}) {
  const [step, go] = useState(0)
  const [hint, show] = useState(false)
  const [message, say] = useState('')
  const [round, restart] = useState(0)
  const [branch, setBranch] = useState(null)
  const sequence = branch?.sequence ?? positions
  const route = branch?.row
  const activeId = route?.id || o.id + '/' + v.id
  const finishMode = branch && !personal ? 'side' : 'p'
  const selected = useMemo(() => selectedLines(book, o.playAs), [book, o.playAs])
  const index = useMemo(
    () => (practice ? replyIndex(selected, o.playAs) : null),
    [selected, o.playAs, practice],
  )
  const lastPersonal = personal && selected.every((row) => row.id === activeId || done.includes(row.id))
  const pos = sequence[step],
    next = sequence[step + 1]
  const black = o.playAs === 'black'
  const mine = next && pos.fen.split(' ')[1] === o.playAs[0]
  const advance = useCallback(() => {
    if (!next) return
    sound(next.check ? 'check' : next.capture ? 'capture' : 'move')
    go(step + 1)
    show(false)
    say('')
    if (step + 2 === sequence.length) complete(finishMode, activeId)
  }, [next, step, sequence, finishMode, activeId, sound, complete])
  useLayoutEffect(() => {
    if (!practice || mine || !next) return
    const id = setTimeout(advance, 620)
    return () => clearTimeout(id)
  }, [practice, mine, next, advance, round])
  function move(from, to, legal) {
    if (sameMove(next, from, to)) return advance()
    if (legal) {
      const history = sequence.slice(0, step + 1)
      const prepared = preparedReply(index, pos, from, to, history)
      if (prepared) {
        const { row, suffix } = prepared
        sound('correct')
        setBranch({ origin: branch?.origin ?? step, row, sequence: [...history, ...suffix] })
        go(step + 1)
        show(false)
        if (suffix.length === 1) complete(personal ? 'p' : 'side', row.id)
        return say(
          personal
            ? 'Переход в другой вариант репертуара.'
            : 'Это ход из твоего репертуара. Можно продолжить или вернуться к развилке.',
        )
      }
      if (personal) {
        sound('wrong')
        return say('Ход возможен, но его нет в выбранных вариантах. Попробуй другой.')
      }
      const choice = findAnswer(pos.fen, alternatives(pos), from, to)
      if (choice) {
        sound('correct')
        const continuation = branchPositions(choice, pos.fen).slice(1)
        setBranch({
          origin: branch?.origin ?? step,
          sequence: [...sequence.slice(0, step + 1), ...continuation],
        })
        go(step + 1)
        show(false)
        if (continuation.length === 1) complete('side')
        return say('Подходит и этот ход. Продолжи боковую линию.')
      }
    }
    sound('wrong')
    say(
      legal
        ? 'Допустимый ход. В этом варианте другое продолжение.'
        : 'Так ходить нельзя. Выбери другое поле.',
    )
  }
  useEffect(() => {
    if (practice) return
    const handle = (e) => {
      if (e.target.closest('input,select,dialog')) return
      if (e.key === 'ArrowRight' && next) go(step + 1)
      if (e.key === 'ArrowLeft' && step) go(step - 1)
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [practice, step, next])
  const strategy = !next && (!branch || personal) && (
    <Strategy plan={plans[activeId]} black={black} position={pos} />
  )
  const text = !next
    ? branch && !personal
      ? 'Боковая линия пройдена'
      : 'Вариант пройден'
    : mine
      ? 'Твой ход'
      : 'Ход соперника'
  return (
    <div className="workspace">
      <div className="boardbox">
        <Board
          key={round}
          study={!practice}
          position={pos}
          black={black}
          animate={animate}
          onMove={practice && mine ? move : null}
          arrow={hint && next ? [next.mf, next.mt] : null}
        />
      </div>
      <section className="panel">
        <span className="eyebrow">
          {black ? 'За чёрных' : 'За белых'} · {step}/{sequence.length - 1}
        </span>
        {practice ? (
          <>
            <h2 aria-live="polite">{text}</h2>
            {personal && (
              <div>
                <strong>{route?.o.name || o.name}</strong>
                <p>{route?.v.name || v.name}</p>
              </div>
            )}
            <div className="actions">
              {next ? (
                <button disabled={!mine} onClick={() => show(true)}>
                  Подсказка
                </button>
              ) : (
                <button className="primary" onClick={() => nextLine(activeId)}>
                  {lastPersonal ? 'К репертуару' : 'Следующий вариант →'}
                </button>
              )}
              <button
                onClick={() => {
                  setBranch(null)
                  go(0)
                  restart((r) => r + 1)
                  show(false)
                  say('')
                }}
              >
                Сначала
              </button>
            </div>

            {branch && !personal && (
              <>
                <p>
                  {route ? route.o.name + ' · ' + route.v.name : 'Продолжение вне основной линии.'} Результат
                  сохраняется отдельно.
                </p>
                <button
                  onClick={() => {
                    go(branch.origin)
                    setBranch(null)
                    show(false)
                    say('')
                  }}
                >
                  К месту выбора
                </button>
              </>
            )}
            {hint && next && <p>Сыграй {next.san}</p>}
            <p role="status">{message}</p>
            {!personal && !next && <button onClick={() => setMode('fork')}>Против разных ответов</button>}
            {!personal && !next && !branch && (
              <p>
                Практика завершена. {flags.l ? 'Вариант зачтён.' : 'Для полного зачёта заверши изучение.'}
              </p>
            )}
            {strategy}
          </>
        ) : (
          <>
            <h2>{step ? Math.ceil(step / 2) + (step % 2 ? '. ' : '… ') + pos.san : 'Начальная позиция'}</h2>
            <div className="actions nav">
              {[
                ['В начало', '«', 0],
                ['Назад', '‹', step - 1],
                ['Вперёд', '›', step + 1],
                ['В конец', '»', v.moves.length],
              ].map(([label, mark, to]) => (
                <button
                  key={label}
                  aria-label={label}
                  disabled={to === step || !positions[to]}
                  onClick={() => go(to)}
                >
                  <MoveIcon mark={mark} />
                </button>
              ))}
            </div>
            <p>{step ? v.moves[step - 1].note.replace(/^⭐\s*/, '') : o.idea}</p>
            {!step && <p>{guides[o.id][0]}</p>}
            {strategy}
            {!next && (
              <button
                onClick={() => {
                  complete('l')
                  setMode('plan')
                }}
              >
                Проверить понимание позиции
              </button>
            )}
            <div className="moves">
              {positions.slice(1).map((p, i) => (
                <button key={i} aria-pressed={i + 1 === step} onClick={() => go(i + 1)}>
                  {i % 2 === 0 ? i / 2 + 1 + '. ' : ''}
                  {p.san}
                </button>
              ))}
            </div>
            {!next && (
              <button
                className="primary"
                onClick={() => {
                  complete('l')
                  switchMode()
                }}
              >
                Завершить и перейти к практике →
              </button>
            )}
          </>
        )}
      </section>
    </div>
  )
}
function Opening({ o, state, save, sound, animate, open }) {
  const [index, choose] = useState(() =>
    Math.max(
      0,
      o.variations.findIndex((x) => x.id === o.variant),
    ),
  )
  const [mode, setMode] = useState(o.mode || 'learn')
  const practice = mode === 'repeat'
  const v = o.variations[index]
  const id = o.id + '/' + v.id
  const positions = linePositions(v)
  useLayoutEffect(() => {
    window.history.replaceState(null, '', address({ ...o, variant: v.id, mode }))
  }, [o, v.id, mode])
  const picked = !!state.book[selectionKey(id)]
  const flags = result(state, o.id, v.id)
  const complete = useCallback((mode) => save({ line: { id: o.id + '/' + v.id, mode } }), [save, o.id, v.id])
  function pick(i) {
    choose(i)
    setMode('learn')
  }
  return (
    <main>
      <div className="row controls">
        <select aria-label="Вариант" value={index} onChange={(e) => pick(Number(e.target.value))}>
          {o.variations.map((item, i) => (
            <option value={i} key={item.id}>
              {item.name} · {item.eco}
              {isDone(state, o, item) ? ' ✓' : ''}
            </option>
          ))}
        </select>
        <select aria-label="Этап обучения" value={mode} onChange={(e) => setMode(e.target.value)}>
          {[
            ['learn', 'Идея и ходы', flags.l],
            ['plan', 'Планы сторон', state.book['plan_' + id]],
            ['trap', 'Ошибка в дебюте', state.book['trap_' + o.id]],
            ['error', 'Ошибка в партии', state.book['error_' + o.id]],
            ['tasks', 'Задания'],
            ['model', 'Модельная партия', state.book['seen_' + o.id]],
            ['deep', 'Углублённый разбор'],
            ['fork', 'Развилки', state.book['fork_' + id]],
            ['repeat', flags.side ? 'Воспроизведение · есть боковая линия' : 'Воспроизведение', flags.p],
          ].map(([value, label, done]) => (
            <option key={value} value={value}>
              {label}
              {done ? ' ✓' : ''}
            </option>
          ))}
        </select>
        <button
          className="pick-line"
          aria-label={picked ? 'Убрать из репертуара' : 'Добавить в репертуар'}
          title={picked ? 'Убрать из репертуара' : 'Добавить в репертуар'}
          aria-pressed={picked}
          onClick={() =>
            save(
              toggleLine(
                state.book,
                library.find((row) => row.id === id),
              ),
            )
          }
        >
          {picked ? '★' : '☆'}
        </button>
      </div>
      <div className="tabs chapter-tabs">
        {['learn', 'tasks', 'repeat'].map((m, i) => (
          <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
            {['Изучение', 'Задания', 'Практика'][i]}
          </button>
        ))}
      </div>
      {mode === 'learn' || practice ? (
        <Line
          key={id + mode}
          book={state.book}
          {...{ o, v, practice, positions, complete, sound, animate, flags, setMode }}
          switchMode={() => setMode('repeat')}
          nextLine={() => pick((index + 1) % o.variations.length)}
        />
      ) : (
        <Suspense fallback={<p role="status">Загружаю материалы…</p>}>
          <Chapter
            key={id + mode}
            {...{ mode, setMode, id, o, v, save, open, sound, animate }}
            book={state.book}
            final={positions.at(-1)}
          />
        </Suspense>
      )}
    </main>
  )
}

export default function App() {
  const [state, set] = useState(readProgress)
  const latest = useRef(state)
  const pause = useRef(null)
  const [page, display] = useState(() => resolvePage(window.location.hash, state.book))
  const open = useCallback((next) => {
    const url = address(next)
    window.history[url === window.location.hash ? 'replaceState' : 'pushState'](null, '', url)
    display(next)
  }, [])
  useEffect(() => {
    function navigate() {
      pause.current?.suspend()
      display(resolvePage(window.location.hash, latest.current.book))
    }
    window.addEventListener('popstate', navigate)
    return () => window.removeEventListener('popstate', navigate)
  }, [])
  useLayoutEffect(() => {
    if (page) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [page])
  const settings = useRef(null)
  const [restoring, enableRestore] = useState(false)
  const { dark = false, animate = true, audio = true } = state.book
  const save = useCallback((patch) => {
    latest.current = saveProgress(latest.current, patch)
    set(latest.current)
  }, [])
  const sound = useCallback(
    (kind) => {
      if (audio) playSound(kind)
    },
    [audio],
  )
  const back = () => {
    pause.current?.suspend()
    open(page?.returnTo || null)
  }
  return (
    <div className={'app ' + (dark ? 'night' : 'day') + (animate ? '' : ' still')}>
      <header>
        {page ? (
          <button
            onClick={back}
            aria-label={
              page.returnTo?.insights
                ? 'Назад к списку'
                : page.returnTo?.personal
                  ? 'Назад к репертуару'
                  : 'К учебнику'
            }
          >
            ←
          </button>
        ) : (
          <span className="brand">
            <PieceSVG type="n" color="w" />
          </span>
        )}
        <strong>
          {page?.unit
            ? 'Шахматный практикум'
            : page?.name || (page ? 'Урок · Французская защита' : 'Шахматный учебник')}
        </strong>
        <button
          className="settings"
          onClick={() => {
            pause.current?.suspend()
            enableRestore(true)
            settings.current.showModal()
          }}
          aria-label="Настройки"
        >
          <svg
            aria-hidden="true"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <path d="M3 7h5m5 0h8M3 17h9m5 0h4" />
            <circle cx="10.5" cy="7" r="2.5" />
            <circle cx="14.5" cy="17" r="2.5" />
          </svg>
        </button>
      </header>
      {(state.error || state.pending) && (
        <div role="alert">
          {state.error} {state.pending && 'Изменения не сохранены. '}
          {state.pending && !state.blocked && <button onClick={() => save({})}>Повторить запись</button>}{' '}
          <button onClick={() => backup(state)}>Скачать копию</button>
        </div>
      )}
      {!page ? (
        <Catalog
          save={save}
          state={state}
          open={open}
          lesson={() => {
            if (state.book.lesson?.step === 12) save({ lesson: { step: 0, completed: true } })
            open('lesson')
          }}
        />
      ) : page.insights ? (
        <Suspense fallback={<p role="status">Загружаю позиции…</p>}>
          <Insights {...{ page, open, save, sound, animate, back }} book={state.book} />
        </Suspense>
      ) : page.daily ? (
        <Today daily={state.book.daily} {...{ save, sound, animate, back, open, pauseRef: pause }} />
      ) : page.personal ? (
        <Personal {...{ page, state, save, open }} />
      ) : page.drill ? (
        <Drill {...{ page, state, save, open, sound, animate, back }} />
      ) : page === 'lesson' ? (
        <main>
          <Lesson
            saved={state.book.lesson}
            save={(lesson) => save({ lesson })}
            {...{ sound, animate, back }}
          />
        </main>
      ) : page.unit ? (
        <main>
          <Unit
            unit={page.unit}
            showScotch={
              page.returnTo
                ? null
                : () => open({ ...OPENINGS.find((o) => o.id === 'scotch'), returnTo: page })
            }
            book={state.book}
            {...{ save, sound, animate, back }}
          />
        </main>
      ) : (
        <Opening key={address(page)} open={open} o={page} {...{ state, save, sound, animate }} />
      )}
      <dialog
        onClose={() => {
          enableRestore(false)
          pause.current?.resume()
        }}
        ref={settings}
        aria-label="Настройки"
      >
        <div className="row">
          <h2>Настройки</h2>
          <button aria-label="Закрыть" onClick={() => settings.current.close()}>
            ×
          </button>
        </div>
        {[
          [dark, 'dark', 'Тёмная тема'],
          [audio, 'audio', 'Звуки'],
          [animate, 'animate', 'Анимации'],
        ].map(([value, id, label]) => (
          <label key={id}>
            {label}
            <input type="checkbox" checked={value} onChange={() => save({ [id]: !value })} />
          </label>
        ))}
        <button onClick={() => backup(state)}>Скачать копию прогресса</button>
        {restoring && !state.pending && !state.error && (
          <Restore
            onRestore={(next) => {
              latest.current = next
              set(next)
              open(null)
            }}
          />
        )}
      </dialog>
    </div>
  )
}
