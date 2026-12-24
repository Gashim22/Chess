import { useMemo, useState } from 'react'
import { Board } from './Board'
import { sameMove } from './repertoire'
import { positionsFor, stats, trend, percent } from './insights'
import { pairs, scenario } from './comparisons'
import './insights.css'

const sides = { all: 'Обе стороны', w: 'Белые', b: 'Чёрные' }
const modeName = { rapid: 'Рапид', blitz: 'Блиц' }
const labPage = { insights: true, lab: true, name: 'Сравнение позиций' }
const pairKey = (pair, i, mode) => 'pair_' + pair.id + '_' + i + '_' + mode
const point = ([r, c]) => 'abcdefgh'[c] + (8 - r)
function priorMove(first) {
  if (
    !Array.isArray(first) ||
    !first.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger))
  )
    return ''
  return first.map(point).join('–')
}

function Progress({ book, page, open }) {
  const entries = useMemo(() => positionsFor(book), [book])
  const [now] = useState(Date.now)
  const [side, setSide] = useState(page.side || 'all')
  const { total, hits, issues, rows, ranking } = stats(entries, side)
  const days = trend(book.daily, side, now)
  const review = (p) =>
    open({ insights: true, name: 'Работа над ошибками', position: p.id, returnTo: { ...page, side } })
  const weakest = issues[0]
  const scheduled = rows.filter((p) => p.due !== undefined)
  const stable = scheduled.filter((p) => p.level >= 2 && !p.weak)
  const suggested = pairs.find((pair) => pair.id === weakest?.card.options[0].row?.o.id)
  function link(p) {
    const last = p.card.position.san
    return (
      <button className="position-link" key={p.id} onClick={() => review(p)}>
        <span>
          {p.name}
          <small>
            {sides[p.side]} · {last ? 'после ' + last : 'начальная позиция'} ·{' '}
            {p.fixed
              ? 'исправлено'
              : p.misses
                ? 'Ошибок в решениях — ' + p.misses
                : p.hints
                  ? 'Подсказок — ' + p.hints
                  : p.weak
                    ? 'С помощью'
                    : 'Решено'}
          </small>
        </span>
        <span aria-hidden="true">›</span>
      </button>
    )
  }
  return (
    <main className="insights">
      <div className="tabs">
        {Object.entries(sides).map(([value, label]) => (
          <button key={value} aria-pressed={value === side} onClick={() => setSide(value)}>
            {label}
          </button>
        ))}
      </div>
      <section className="panel">
        <span className="eyebrow">С первой попытки · «Сегодня»</span>
        <div className="ratio">
          <strong>{percent(hits, total)}</strong>
          <span>
            {hits} из {total} без подсказки
          </span>
        </div>
        <p>Повторные попытки внутри занятия и разбор ошибок в процент не входят.</p>
        <div className="week">
          {days.map((d) => (
            <div key={d.key} title={d.hits + ' из ' + d.total}>
              <b>{percent(d.hits, d.total)}</b>
              <div className="track">
                <div style={{ height: (d.total ? (100 * d.hits) / d.total : 0) + '%' }} />
              </div>
              <small>
                {d.key.slice(8)}.{d.key.slice(5, 7)}
              </small>
            </div>
          ))}
        </div>
        <p className="muted">Последние 7 дней · Прочерк означает, что за день нет данных.</p>
      </section>
      {scheduled.length > 0 && (
        <p>
          Интервал повторения достиг недели или больше у {stable.length} из {scheduled.length} позиций. К
          повторению сейчас — {scheduled.filter((p) => p.due <= now).length}.
        </p>
      )}
      <h2>Карта слабых мест</h2>
      {weakest ? (
        <>
          <p>
            {weakest.misses
              ? 'Начни с первой позиции. Перед ходом назови самый опасный ответ соперника.'
              : 'Попробуй восстановить первый ход без подсказки.'}{' '}
            В список входят и первые ошибки из Практикума.
          </p>
          {issues.map(link)}
          {suggested && (
            <button
              onClick={() =>
                open({ ...labPage, pair: suggested.id, i: 0, mode: 'rapid', returnTo: { ...page, side } })
              }
            >
              Сравнить планы · {suggested.title}
            </button>
          )}
        </>
      ) : (
        <p>
          {rows.length
            ? 'Нет позиций, требующих разбора.'
            : 'Пока нет решений за эту сторону. После занятия здесь появятся позиции для повторения.'}
        </p>
      )}
      {ranking.length > 0 && (
        <>
          <h2>Дебюты и варианты</h2>
          <p>
            Сначала варианты, где чаще были ошибки или подсказки. Общие позиции без известного варианта
            учитываются только в общей статистике.
          </p>
          {ranking.map((group) => (
            <details key={group.id}>
              <summary>
                {group.name}
                <small>
                  {group.hits} из {group.total} · {percent(group.hits, group.total)}
                </small>
              </summary>
              {group.rows.map(link)}
            </details>
          ))}
        </>
      )}
      {rows.some((p) => p.fixed) && (
        <details>
          <summary>Исправленные позиции</summary>
          {rows.filter((p) => p.fixed).map(link)}
        </details>
      )}
      <button className="primary" onClick={() => open(labPage)}>
        Сравнить похожие позиции
      </button>
    </main>
  )
}

function Repair({ page, book, save, sound, animate, back }) {
  const entry = useMemo(() => positionsFor(book).find((p) => p.id === page.position), [page.position, book])
  const [answer, set] = useState(null)
  const [help, hint] = useState(false)
  const [message, say] = useState('')
  if (!entry)
    return (
      <main>
        <p>Эта позиция больше недоступна.</p>
        <button onClick={back}>К статистике</button>
      </main>
    )
  const { card, id, first } = entry
  function move(from, to, legal) {
    if (!legal) return say('Так ходить нельзя.')
    const option = card.options.find((o) => sameMove(o.next, from, to))
    if (!option) {
      sound('wrong')
      return say('Этот ход не совпадает с подготовленным продолжением. Проверь ответ соперника.')
    }
    set(option)
    sound('correct')
    if (!message && !help) save({ ['fixed_' + id]: Date.now() })
  }
  const target = card.options[0].next
  return (
    <main className="workspace">
      <div className="boardbox">
        <Board
          position={answer?.next || card.position}
          black={entry.side === 'b'}
          animate={animate}
          onMove={answer ? null : move}
          arrow={help && !answer ? [target.mf, target.mt] : null}
        />
      </div>
      <section className="panel">
        <span className="eyebrow">{sides[entry.side]} · Повторение</span>
        {answer ? (
          <>
            <h2>Верно · {answer.next.san}</h2>
            <p>
              {answer.row
                ? answer.row.v.moves[answer.i].note.replace(/^⭐\s*/, '')
                : 'План всей комбинации. ' + answer.unit.why}
            </p>
            {priorMove(first) && <p>Раньше ты сыграл {priorMove(first)}.</p>}
            <p>
              {message || help
                ? 'Попробуй ещё раз без помощи, чтобы убрать позицию из списка.'
                : 'Позиция исправлена. Расписание «Сегодня» сохранено.'}
            </p>
            {(message || help) && (
              <button
                onClick={() => {
                  set(null)
                  hint(false)
                  say('')
                }}
              >
                Повторить
              </button>
            )}
            <button className="primary" onClick={back}>
              К статистике
            </button>
          </>
        ) : (
          <>
            <h2>Твой ход</h2>
            <p>{card.prompt || 'Вспомни подготовленный ответ. Сначала проверь угрозу соперника.'}</p>
            <p role="status">{message}</p>
            <button disabled={help} onClick={() => hint(true)}>
              Подсказка
            </button>
          </>
        )}
      </section>
    </main>
  )
}

function Lab({ page, book, open }) {
  const [mode, choose] = useState(page.mode || 'rapid')
  return (
    <main className="insights">
      <div className="tabs">
        {Object.entries(modeName).map(([id, label]) => (
          <button key={id} aria-pressed={mode === id} onClick={() => choose(id)}>
            {label}
          </button>
        ))}
      </div>
      <p>
        {mode === 'rapid'
          ? 'Сначала оцени угрозу и выбери план. Затем найди ход на доске и проверь оба варианта.'
          : 'Сразу найди ход на доске. После решения сравни его с альтернативой.'}
      </p>
      {pairs.map((pair) => (
        <section key={pair.id} className="panel">
          <h2>{pair.title}</h2>
          <div className="actions">
            {pair.cases.map((item, i) => (
              <button
                key={item.last}
                onClick={() => open({ ...labPage, pair: pair.id, i, mode, returnTo: { ...labPage, mode } })}
              >
                После {item.last.split(' ').at(-1)}
                {book[pairKey(pair, i, mode)] ? ' ✓' : ''}
              </button>
            ))}
          </div>
        </section>
      ))}
    </main>
  )
}

function Compare({ page, book, open, save, sound, animate, back }) {
  const { mode, i } = page
  const pair = pairs.find((p) => p.id === page.pair)
  const { root, item, lines } = useMemo(() => scenario(pair, i), [pair, i])
  const [ready, enable] = useState(mode === 'blitz')
  const [solved, finish] = useState(false)
  const [line, pick] = useState(0)
  const [step, jump] = useState(0)
  const [message, say] = useState('')
  const [hint, show] = useState(false)
  const target = lines[0][1]
  function plan(n) {
    const ok = n === item.correct
    sound(ok ? 'correct' : 'wrong')
    if (ok) enable(true)
    say(ok ? '' : item.feedback)
  }
  function play(from, to, legal) {
    if (!legal) return say('Так ходить нельзя.')
    if (!sameMove(target, from, to)) {
      sound('wrong')
      return say(
        sameMove(lines[1][1], from, to)
          ? 'Это второй ход-кандидат. Какой ход лучше соответствует задаче?'
          : 'Ход возможен. Проверь, решает ли он поставленную задачу.',
      )
    }
    sound('correct')
    jump(1)
    finish(true)
    save({ [pairKey(pair, i, mode)]: true })
  }
  const seq = lines[line]
  return (
    <main className="workspace">
      <div className="boardbox">
        <Board
          black={root.fen.split(' ')[1] === 'b'}
          position={step ? seq[step] : root}
          animate={animate}
          onMove={!solved && ready ? play : null}
          arrow={hint && !solved ? [target.mf, target.mt] : null}
          study={solved}
        />
        {solved && (
          <div className="actions nav">
            <button disabled={!step} onClick={() => jump(step - 1)} aria-label="Предыдущий ход">
              ‹
            </button>
            <span>
              {step ? seq[step].san : 'Позиция'} · {step}/{seq.length - 1}
            </span>
            <button
              disabled={step === seq.length - 1}
              onClick={() => jump(step + 1)}
              aria-label="Следующий ход"
            >
              ›
            </button>
          </div>
        )}
      </div>
      <section className="panel">
        <span className="eyebrow">
          {modeName[mode]} · {pair.title} · {root.fen.split(' ')[1] === 'w' ? 'Белые' : 'Чёрные'}
        </span>
        {solved ? (
          <>
            <h2>
              {line ? 'Другой кандидат' : 'Ход по плану'} · {seq[1].san}
            </h2>
            <div className="tabs">
              {lines.map((s, n) => (
                <button
                  key={n}
                  aria-pressed={line === n}
                  onClick={() => {
                    pick(n)
                    jump(0)
                  }}
                >
                  {s[1].san}
                </button>
              ))}
            </div>
            <p>{line ? item.compare : item.why}</p>
            <p>
              {seq
                .slice(1)
                .map((p) => p.san)
                .join(' ')}
            </p>
            {book[pairKey(pair, 1 - i, mode)] && (
              <>
                <h3>Что меняет решение</h3>
                <p>{pair.lesson}</p>
              </>
            )}
            <button className="primary" onClick={() => open({ ...page, i: 1 - i })}>
              Сравнить со второй позицией
            </button>
            <button onClick={back}>{page.returnTo.lab ? 'К списку' : 'К статистике'}</button>
          </>
        ) : ready ? (
          <>
            <h2>Твой ход</h2>
            <p>{item.task}</p>
            <p role="status">{message}</p>
            <button disabled={hint} onClick={() => show(true)}>
              Подсказка
            </button>
          </>
        ) : (
          <>
            <h2>{item.question}</h2>
            {item.ideas.map((text, n) => (
              <button key={n} onClick={() => plan(n)}>
                {text}
              </button>
            ))}
            <p role="status">{message}</p>
          </>
        )}
      </section>
    </main>
  )
}
export default function Insights(props) {
  const { page } = props
  if (page.position) return <Repair key={page.position} {...props} />
  if (page.pair && pairs.some((x) => x.id === page.pair))
    return <Compare key={page.pair + page.i + page.mode} {...props} />
  if (page.lab) return <Lab {...props} />
  return <Progress {...props} />
}
