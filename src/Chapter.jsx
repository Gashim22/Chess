import { MoveIcon } from './MoveIcon'
import { errors } from './errors'
import { errorNotes } from './errorNotes'
import { branchNotes } from './branchNotes'
import { useState, useMemo } from 'react'
import { Board } from './Board'
import { Strategy } from './Strategy'
import { plans } from './plans'
import { guides } from './guides'
import { decisions } from './decisions'
import { examples } from './examples'
import { forks } from './forks'
import { positions, tasksFor, key } from './practice.js'
import { findAnswer, sanLabel } from './repertoire'

function Frame({ position, black, animate, move, children, study }) {
  return (
    <div className="workspace">
      <div className="boardbox">
        <Board study={study} position={position} black={black} animate={animate} onMove={move} />
      </div>
      <section className="panel">{children}</section>
    </div>
  )
}
function Playback({ seq, step, jump }) {
  return (
    <>
      <div className="actions nav">
        {[
          [0, 'В начало', '«'],
          [step - 1, 'Назад', '‹'],
          [step + 1, 'Вперёд', '›'],
          [seq.length - 1, 'В конец', '»'],
        ].map(([n, label, text]) => (
          <button key={label} aria-label={label} disabled={!seq[n] || step === n} onClick={() => jump(n)}>
            <MoveIcon mark={text} />
          </button>
        ))}
      </div>
      <div className="moves">
        {seq.slice(1).map((p, i) => (
          <button key={i} aria-pressed={i + 1 === step} onClick={() => jump(i + 1)}>
            {p.previousFen.split(' ')[1] === 'w'
              ? p.previousFen.split(' ')[5] + '. '
              : i === 0
                ? p.previousFen.split(' ')[5] + '… '
                : ''}
            {p.san}
          </button>
        ))}
      </div>
    </>
  )
}

function Model({ o, animate, sound, save, setMode }) {
  const g = examples[o.id],
    notes = guides[o.id][1]
  const [step, go] = useState(0)
  const seq = useMemo(() => positions(g.moves), [g])
  function jump(n) {
    go(n)
    sound(seq[n].check ? 'check' : seq[n].capture ? 'capture' : 'move')
  }
  const next = Object.keys(notes)
    .map(Number)
    .find((n) => n > step)
  return (
    <Frame study position={seq[step]} black={o.playAs === 'black'} animate={animate}>
      <span className="eyebrow">
        {{ Blitz: 'Блиц', Rapid: 'Рапид', Classical: 'Классика' }[g.speed]} · {g.white} — {g.black} ·{' '}
        {g.result}
      </span>
      <h2>{step ? sanLabel(step, seq[step].san) : 'Модельная партия'}</h2>
      <a href={g.url} target="_blank" rel="noreferrer">
        Партия на Lichess ↗
      </a>
      <p>
        {notes[step] ||
          (!step
            ? 'Проследи, как меняется план после выхода из дебюта. Остановки с комментариями можно выбрать ниже.'
            : '')}
      </p>
      <div className="actions">
        {Object.keys(notes).map((n) => (
          <button key={n} aria-pressed={step === +n} onClick={() => jump(+n)}>
            {sanLabel(+n, seq[n].san)}
          </button>
        ))}
      </div>
      {next ? (
        <button className="primary" onClick={() => jump(next)}>
          К следующему комментарию
        </button>
      ) : (
        <button
          className="primary"
          onClick={() => {
            save({ ['seen_' + o.id]: true })
            setMode('deep')
          }}
        >
          К углублённому разбору
        </button>
      )}
      <Playback seq={seq} step={step} jump={jump} />
    </Frame>
  )
}

function Decision({ o, id, final, mode, save, setMode, animate }) {
  const [question, correct, second, why, deep] = decisions[id]
  const [picked, pick] = useState(null)
  const [options] = useState(() => (Math.random() < 0.5 ? [correct, second] : [second, correct]))
  const black = o.playAs === 'black'
  return (
    <Frame position={final} black={black} animate={animate}>
      <span className="eyebrow">
        После {final.san} · {o.name}
      </span>
      {mode === 'plan' ? (
        <>
          <h2>{question}</h2>
          {options.map((s) => (
            <button
              key={s}
              disabled={!!picked}
              onClick={() => {
                pick(s)
                if (s === correct) save({ ['plan_' + id]: true })
              }}
            >
              {s}
            </button>
          ))}
          {picked && (
            <>
              <strong>{picked === correct ? 'Верно' : 'Сравни с планом «' + correct + '»'}</strong>
              <p>{why}</p>
              <Strategy plan={plans[id]} black={black} position={final} />
              <button className="primary" onClick={() => setMode('tasks')}>
                Проверить на практике
              </button>
            </>
          )}
        </>
      ) : (
        <>
          <h2>Если соперник отклонился</h2>
          <p>{deep}</p>
          <Strategy plan={plans[id]} black={black} position={final} />
          <button className="primary" onClick={() => setMode('fork')}>
            Разыграть развилку
          </button>
        </>
      )}
    </Frame>
  )
}

function Tasks({ o, v, open, book, setMode }) {
  const tasks = tasksFor(o.id, v.id)
  return (
    <section className="panel">
      <span className="eyebrow">{v.name}</span>
      <h2>Самостоятельная работа</h2>
      <button onClick={() => setMode('plan')}>
        Выбор плана после {v.moves.at(-1).san}
        {book['plan_' + o.id + '/' + v.id] ? ' ✓' : ''}
      </button>
      <button onClick={() => setMode('fork')}>
        Отклонения от теории{book['fork_' + o.id + '/' + v.id] ? ' ✓' : ''}
      </button>
      {tasks.map(({ id, name }) => (
        <button
          key={id}
          onClick={() => open({ unit: id, name, returnTo: { ...o, variant: v.id, mode: 'tasks' } })}
        >
          {name}
          {book[key(id)]?.completed ? ' ✓' : ''}
        </button>
      ))}
      <p>Для всей главы</p>
      <button onClick={() => setMode('trap')}>Эпизод из дебюта{book['trap_' + o.id] ? ' ✓' : ''}</button>
      <button onClick={() => setMode('error')}>
        Критический момент партии{book['error_' + o.id] ? ' ✓' : ''}
      </button>
      <button onClick={() => setMode('model')}>Модельная партия{book['seen_' + o.id] ? ' ✓' : ''}</button>
    </section>
  )
}

function Drill({ id, o, mode, sound, animate, save, setMode }) {
  const trap = mode === 'trap'
  const game = trap ? errors[o.id] : examples[o.id],
    fork = forks[id],
    training = mode === 'fork'
  const [branch, choose] = useState(() => Math.floor(Math.random() * fork.branches.length))
  const { move, answers, frequency } = fork.branches[branch]
  const start = training ? fork.start + ' ' + move : game.moves.split(' ').slice(0, game.ply).join(' ')
  const root = useMemo(() => positions(start).at(-1), [start])
  const candidates = training ? answers : !trap && o.id === 'grunfeld' ? [game.best, game.other] : [game.best]
  const [feedback, say] = useState('')
  const [review, select] = useState(null)
  const [index, go] = useState(0)
  const seq = useMemo(
    () => (review ? [review.before, ...positions(review.moves, review.before.fen).slice(1)] : [root]),
    [review, root],
  )
  function show(moves, avoid = false) {
    const before = avoid ? positions(start.split(' ').slice(0, -1).join(' ')).at(-1) : root
    select({ moves, before, avoid })
    go(1)
  }
  function play(from, to, legal) {
    if (!legal) return say('Проверь, разрешён ли этот ход.')
    const found = findAnswer(root.fen, candidates, from, to)
    if (!found) {
      sound('wrong')
      return say(
        training
          ? 'Ход допустим, но вне подготовленных линий. Найди ещё один вариант.'
          : 'Ход легален. В разборе выбран другой ресурс. Проверь шахи, взятия и прямые угрозы.',
      )
    }
    sound('correct')
    save({ [training ? 'fork_' + id : mode + '_' + o.id]: true })
    say('Верно.')
    show(found)
  }
  const black = root.fen.split(' ')[1] === 'b'
  return (
    <Frame position={seq[index]} black={black} move={review ? null : play} animate={animate}>
      <span className="eyebrow">
        {review
          ? seq[index].san?.endsWith('#')
            ? 'Мат'
            : seq[index].fen.split(' ')[1] === 'b'
              ? 'Ход чёрных'
              : 'Ход белых'
          : black
            ? 'За чёрных'
            : 'За белых'}{' '}
        · {training ? 'Развилка' : trap ? 'Дебютный эпизод' : 'Партия главы'}
      </span>
      <h2>{review ? 'Сравни продолжения' : 'Как ответить на ' + root.san + '?'}</h2>
      <p role="status">{feedback}</p>
      {!review ? (
        <>
          <p>
            {training
              ? 'Выбери продолжение репертуара. Сначала проверь, какую угрозу создал соперник.'
              : 'Сравни два продолжения и рассчитай ответ соперника. Найди тактическую идею партии.'}
          </p>
          <button
            onClick={() => {
              say('Разбор без зачёта.')
              show(candidates[0])
            }}
          >
            Показать разбор
          </button>
        </>
      ) : (
        <>
          <Playback seq={seq} step={index} jump={go} />
          {training ? (
            <>
              <p>
                Идея хода {move}. {branchNotes[o.id][move]}
              </p>
              <div className="actions">
                {answers.map((s) => (
                  <button key={s} aria-pressed={review.moves === s} onClick={() => show(s)}>
                    {s.split(' ')[0]}
                  </button>
                ))}
              </div>
              <p>
                Частота {move} в выборке — {frequency} из {fork.total} партий. По этим данным нельзя судить о
                силе хода.
              </p>
            </>
          ) : (
            <>
              <p>
                {review.avoid
                  ? 'Вместо ' + root.san + ' рассмотрим ' + seq[1].san + '.'
                  : 'Разбор позиции после ' + root.san + '.'}
              </p>
              <p>
                {review.avoid && 'Что произошло в партии. '}
                {trap ? errorNotes[o.id] : guides[o.id][1][game.ply]}
              </p>
              <details>
                <summary>Ходы до позиции</summary>
                <p>{review.avoid ? start.split(' ').slice(0, -1).join(' ') : start}</p>
              </details>
              <a href={game.url + '#' + game.ply} target="_blank" rel="noreferrer">
                Исходная партия Lichess ↗
              </a>
              <div className="actions">
                <button onClick={() => show(game.best)}>Основной ответ</button>
                <button onClick={() => show(game.other)}>Альтернатива</button>
                <button onClick={() => show(game.avoid, true)}>Как избежать ошибки</button>
              </div>
              <p>
                Последняя кнопка возвращает позицию на ход раньше. Показаны варианты анализа Stockfish 19. В
                партии могли сыграть иначе.
              </p>
              <button className="primary" onClick={() => setMode(trap ? 'tasks' : 'model')}>
                {trap ? 'К заданиям' : 'Посмотреть партию'}
              </button>
            </>
          )}
          <button
            onClick={() => {
              select(null)
              go(0)
              say('')
            }}
          >
            Попробовать ещё раз
          </button>
        </>
      )}
      {training && (
        <>
          <button
            className="primary"
            onClick={() => {
              choose((branch + 1) % fork.branches.length)
              go(0)
              select(null)
              say('')
            }}
          >
            Другой ход соперника
          </button>
          <details>
            <summary>Частоты по рейтингу</summary>
            <p>{fork.start}</p>
            <p>{fork.branches.map((b) => b.move + ' — ' + b.frequency).join(' · ')}</p>
            <p>
              Для каждого хода указано число партий. По рейтингу сделавшего ход игрока данные разделены на две
              группы.
            </p>
            <p>
              До 1600 ({fork.lower} партий) · {fork.branches.map((b) => b.move + ' — ' + b.lower).join(' · ')}
            </p>
            <p>
              От 1600 ({fork.total - fork.lower} партий) ·{' '}
              {fork.branches.map((b) => b.move + ' — ' + (b.frequency - b.lower)).join(' · ')}
            </p>
            <p>
              Всего {fork.total} партий с продолжением. Выборка из 92 286 партий Lichess в блиц и рапид за 1
              января 2025 года. Показаны три ветви. При малом числе партий выводы ненадёжны.
            </p>
          </details>
        </>
      )}
    </Frame>
  )
}
export default function Chapter(props) {
  const { mode } = props
  if (mode === 'model') return <Model {...props} />
  if (mode === 'tasks') return <Tasks {...props} />
  if (mode === 'plan' || mode === 'deep') return <Decision {...props} />
  return <Drill {...props} />
}
