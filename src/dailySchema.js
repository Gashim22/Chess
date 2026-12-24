const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)
const number = (x) => Number.isSafeInteger(x) && x >= 0
const flag = (x) => x === undefined || typeof x === 'boolean'
const pair = (x) => Array.isArray(x) && x.length === 2
const cell = (x) => pair(x) && x.every((n) => number(n) && n < 8)
export const validMove = (x) => pair(x) && x.every(cell)
const id = (x) =>
  typeof x === 'string' && /^(o\/[prnbqkPRNBQK1-8/]+ [wb] [KQkq-]+ (-|[a-h][36])|t\/[\w-]+\/\d+)$/.test(x)
const line = (x) => typeof x === 'string' && /^[\w-]+\/[\w-]+$/.test(x)
function attempt(a) {
  return (
    object(a) &&
    flag(a.hint) &&
    flag(a.solved) &&
    (!('wrong' in a) || number(a.wrong)) &&
    (a.first === undefined || validMove(a.first)) &&
    (!a.solved || (validMove(a.first) && number(a.option) && typeof a.san === 'string'))
  )
}
export function validDaily(data) {
  if (!object(data) || !object(data.reviews) || !object(data.run)) return false
  const { run, reviews } = data
  return (
    (data.history === undefined ||
      (object(data.history) &&
        Object.entries(data.history).every(
          ([day, values]) =>
            /^\d{4}-\d{2}-\d{2}$/.test(day) &&
            Array.isArray(values) &&
            values.length === 4 &&
            values.every(number) &&
            values[1] <= values[0] &&
            values[3] <= values[2],
        ))) &&
    [3, 5, 10].includes(run.minutes) &&
    number(run.started) &&
    number(run.elapsed) &&
    (run.ended === undefined || number(run.ended)) &&
    Array.isArray(run.ids) &&
    run.ids.every(line) &&
    Array.isArray(run.queue) &&
    run.queue.length > 0 &&
    run.queue.every(
      (item) =>
        object(item) &&
        id(item.id) &&
        flag(item.retry) &&
        flag(item.due) &&
        flag(item.follow) &&
        (!item.follow || (line(item.source) && number(item.ply))),
    ) &&
    attempt(run.current) &&
    Array.isArray(run.answers) &&
    run.answers.every(
      (a) => attempt(a) && a.solved && id(a.id) && flag(a.retry) && number(a.at) && number(a.elapsed),
    ) &&
    Object.entries(reviews).every(
      ([name, r]) =>
        id(name) &&
        object(r) &&
        number(r.due) &&
        number(r.level) &&
        r.level <= 4 &&
        number(r.last) &&
        (r.source === undefined || line(r.source)) &&
        (r.byLine === undefined ||
          (object(r.byLine) &&
            Object.entries(r.byLine).every(
              ([name, values]) =>
                line(name) && pair(values) && values.every(number) && values[0] >= values[1],
            ))) &&
        flag(r.weak) &&
        flag(r.hint) &&
        (r.first === undefined || validMove(r.first)) &&
        ['attempts', 'misses', 'hints', 'independent', 'retries'].every(
          (k) => r[k] === undefined || number(r[k]),
        ),
    )
  )
}
