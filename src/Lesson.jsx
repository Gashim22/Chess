import { Strategy } from './Strategy'
import { Board } from './Board'
import { buildPositions } from './chess'

const line = moves => buildPositions(moves.split(' ').map((san, i) => ({
  san, color: i % 2 ? 'b' : 'w',
})))
const main = line('e4 e6 d4 d5 e5 c5 c3 Nc6')
const exchange = line('e4 e6 d4 d5 exd5 exd5')
const d4 = [4, 3], e5 = [3, 4], c5 = [3, 2]
const steps = [
  [main[0], 'Как атаковать пешечную цепь?', 'Посмотри, как белые занимают центр. Затем найди за чёрных пешку, которая поможет его расшатать.'],
  [main[1], '1.e4 · Захват центра', 'Пешка e4 контролирует d5 и f5. Чёрные готовятся оспорить центр.'],
  [main[2], '1…e6 · Подготовка', 'Чёрные готовят ход пешки d7 на d5. На новом поле её будет защищать пешка e6.', [[2,4],[3,3]]],
  [main[3], '2.d4 · Две пешки в центре', 'Белые занимают ещё одно центральное поле. Теперь их пешки стоят рядом.'],
  [main[4], '2…d5 · Удар по e4', 'Пешка d5 напала на e4. Белые могут продвинуть пешку вперёд или разменять её.', [[3,3],[4,4]]],
  [main[5], '3.e5 · Пешечная цепь', 'Пешка e5 отнимает поле f6 у чёрного коня. Её поддерживает пешка d4 — основание цепи.', [d4,e5]],
  [main[5], 'Ход чёрных', 'Сделай ход на доске. Какой пешкой можно сразу напасть на d4?'],
  [main[6], '3…c5 · Подрыв центра', 'Верно! С c5 пешка нападает на d4. Если убрать эту опору, белым придётся искать другую защиту пешки e5.', [c5,d4]],
  [main[7], '4.c3 · Белые укрепляют цепь', 'Теперь пешка c3 защищает d4. Цепь стала длиннее. Как добавить нападающую фигуру?', [[5,2],d4]],
  [main[8], '4…Nc6 · Усиление давления', 'Конь и пешка c5 вместе атакуют d4. Важен порядок ходов — сначала пешка проходит через c6, затем туда выходит конь.', [[2,2],d4]],
  [exchange[5], 'Другой путь · 3.exd5', 'Вернёмся к позиции после 2…d5. На этот раз белые взяли пешку на d5 вместо продвижения на e5.'],
  [exchange[6], '3…exd5 · Проверь себя', 'Чёрные ответили взятием. Сохранилась ли у белых пешечная цепь d4–e5?'],
  [exchange[6], 'Урок пройден', 'Правильно! Белая пешка e исчезла после размена. Теперь у белых нет цепи d4–e5. Прежде чем выбирать подрыв, проверь, какие пешки поддерживают друг друга.'],
]

const hints = [
  'Пешка d4 поддерживает e5. С какого соседнего поля чёрная пешка могла бы атаковать d4?',
  'На e5 стоит белая пешка. Посмотри на свободное поле c5.',
  'Сыграй c7–c5. Чёрная пешка может пройти два поля из начального положения.',
]

export function Lesson({ saved = {}, save, sound, animate, back }) {
  const step = Number.isInteger(saved.step) && steps[saved.step] ? saved.step : 0
  const [position, title, text, arrow] = steps[step]
  const hint = saved.hint || 0
  const last = steps.length - 1
  function go(next, cue = 'move') {
    sound(cue)
    save({ step: next, completed: Boolean(saved.completed || next === last) })
  }
  function retry(message) {
    sound('wrong')
    save({ ...saved, message })
  }
  function tryMove([r,c], [y,x], legal) {
    if (!legal) return retry('Такой ход невозможен. Выбери чёрную пешку и посмотри на доступные поля.')
    if (r === 1 && c === 2 && y === 3 && x === 2) return go(7, 'correct')
    if (r === 0 && c === 1 && y === 2 && x === 2) {
      return retry('Конь на c6 атакует d4, но перекрывает путь пешке c7. Попробуй начать с пешечного подрыва.')
    }
    return retry('Это допустимый ход. Найди пешку, которая после твоего хода будет атаковать d4 по диагонали.')
  }
  return <div className="workspace">
    <div className="boardbox">
      <Board key={step} position={position} black animate={animate && step !== 6 && step !== last}
        onMove={step === 6 ? tryMove : undefined}
        marks={step === 6 && hint > 0 ? [d4] : []}
        arrow={step === 6 && hint === 3 ? [[1,2],c5] : arrow} />
    </div>
    <section className="panel">
      <span className="eyebrow">Французская защита · {step + 1} из {steps.length}</span>
      <h2>{title}</h2>
      <p>{text}</p>
      {step===last&&<Strategy black position={position} plan={[
        'Обе пешки с линии e ушли. После рокировки по этой линии смогут работать ладьи.',
        'Начни с Nf3, чтобы защитить d4. Выведи слона f1, рокируй и присмотрись к Re1.',
        'Ответь на Nf3 ходом …Nf6, чтобы поддержать d5. После …Bd6 и рокировки проверь, можно ли оспорить линию e ходом …Re8.'
      ]}/>}
      <div aria-live="polite">
        {hint > 0 && <p>{hints[hint - 1]}</p>}
        {saved.message && <p>{saved.message}</p>}
      </div>
      <div className="actions">
        {step === 6 ? (
          <button disabled={hint >= 3} onClick={() => save({ ...saved, hint: hint + 1, message: '' })}>
            Подсказка · {hint}/3
          </button>
        ) : step === 11 ? <>
          <button onClick={() => retry('Проверь поле e5. Осталась ли на нём белая пешка после двух взятий?')}>Да</button>
          <button onClick={() => go(last, 'correct')}>Нет</button>
        </> : step === last ? <>
          <button className="primary" onClick={back}>К учебнику</button>
          <button onClick={() => go(0)}>Пройти снова</button>
        </> : (
          <button className="primary" onClick={() => go(step + 1)}>
            {step === 0 ? 'Начать' : step === 5 ? 'Попробовать' : step === 9 ? 'Сравнить с разменом' : 'Далее'}
          </button>
        )}
        {step > 0 && step < last && <button onClick={() => go(step - 1)}>На шаг назад</button>}
      </div>
    </section>
  </div>
}
