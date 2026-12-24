import { Strategy } from './Strategy'
import { Board } from './Board'
import { steps, hints, hintArrow, d4 } from './intro.js'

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
    if (r === hintArrow[0][0] && c === hintArrow[0][1] && y === hintArrow[1][0] && x === hintArrow[1][1]) return go(7, 'correct')
    if (r === 0 && c === 1 && y === 2 && x === 2) {
      return retry('Конь на c6 атакует d4, но перекрывает путь пешке c7. Попробуй начать с пешечного подрыва.')
    }
    return retry('Это допустимый ход. Найди пешку, которая после твоего хода будет атаковать d4 по диагонали.')
  }
  return <div className="workspace">
    <div className="boardbox">
      <Board position={position} black animate={animate && step !== 6 && step !== last}
        onMove={step === 6 ? tryMove : undefined}
        marks={step === 6 && hint > 0 ? [d4] : []}
        arrow={step === 6 && hint === 3 ? hintArrow : arrow} />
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
