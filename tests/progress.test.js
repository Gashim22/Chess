import assert from 'node:assert/strict';
import test from 'node:test';
import { readProgress, result, saveProgress } from '../src/progress.js';

const oldKey = 'chess_v1';
const key = 'chess_book_v2';
const practice = { line: { id: 'spanish/closed', mode: 'p' } };

function storage(t, initial = {}) {
  const values = new Map(Object.entries(initial));
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const mock = {
    getItem: name => values.get(name) ?? null,
    setItem: (name, value) => values.set(name, value),
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: mock });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
  return mock;
}

test('Старые l и q объединяются с новым p, исходный ключ не меняется', t => {
  const raw = '{ "spanish": {"closed": {"l":true,"p":false,"q":true}} }';
  const store = storage(t, { [oldKey]: raw });
  saveProgress(readProgress(), practice);
  assert.equal(store.getItem(oldKey), raw);
  const state = readProgress();
  assert.deepEqual(result(state, 'spanish', 'closed'), { l: true, p: true, q: true });
  assert.deepEqual(result(state, 'catalan', 'closed'), {});
});

test('Два зачёта v2 сохраняются вместе и не создают ключ v1', t => {
  const store = storage(t);
  const state = saveProgress(readProgress(), practice);
  saveProgress(state, { line: { id: 'spanish/closed', mode: 'l' } });
  assert.deepEqual(result(readProgress(), 'spanish', 'closed'), { p: true, l: true });
  assert.equal(store.getItem(oldKey), null);
});

test('Отказ записи сохраняет попытку в памяти до следующего сохранения', t => {
  const store = storage(t);
  const write = store.setItem;
  store.setItem = () => { throw new Error('QuotaExceededError'); };
  const pending = saveProgress(readProgress(), practice);
  assert.equal(pending.pending, true);
  assert.equal(store.getItem(key), null);
  assert.equal(result(pending, 'spanish', 'closed').p, true);
  store.setItem = write;
  assert.equal(saveProgress(pending, {}).pending, false);
  assert.equal(result(readProgress(), 'spanish', 'closed').p, true);
});

test('Повтор после отказа объединяет попытку с изменениями другой вкладки', t => {
  const store = storage(t);
  const write = store.setItem;
  store.setItem = () => { throw new Error('QuotaExceededError'); };
  const pending = saveProgress(readProgress(), practice);
  assert.equal(pending.pending, true);
  store.setItem = write;
  const otherTab = saveProgress(readProgress(), { line: { id: 'spanish/closed', mode: 'l' } });
  saveProgress(otherTab, { line: { id: 'catalan/closed', mode: 'p' } });
  assert.equal(saveProgress(pending, {}).pending, false);
  const state = readProgress();
  assert.deepEqual(result(state, 'spanish', 'closed'), { l: true, p: true });
  assert.deepEqual(result(state, 'catalan', 'closed'), { p: true });
});

test('Повреждение v1 оставляет исходную строку нетронутой и не блокирует v2', t => {
  const store = storage(t, { [oldKey]: '{bad' });
  const state = readProgress();
  assert.ok(state.error);
  assert.equal(saveProgress(state, practice).pending, false);
  assert.equal(store.getItem(oldKey), '{bad');
  assert.equal(result(readProgress(), 'spanish', 'closed').p, true);
});

test('Нечитаемый v2 блокирует перезапись, старые отметки доступны', t => {
  const store = storage(t, { [oldKey]: '{"spanish":{"closed":{"q":true}}}' });
  for (const raw of ['{bad', 'null', '[]', '{"lines":[]}']) {
    store.setItem(key, raw);
    const state = readProgress();
    assert.ok(state.error);
    assert.equal(state.blocked, true);
    const pending = saveProgress(state, practice);
    assert.equal(pending.pending, true);
    assert.deepEqual(result(pending, 'spanish', 'closed'), { q: true, p: true });
    assert.equal(store.getItem(key), raw);
  }
});
