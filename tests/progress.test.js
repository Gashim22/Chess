import assert from 'node:assert/strict';
import test from 'node:test';
import { snapshot, previewBackup, applyBackup, readProgress, result, saveProgress } from '../src/progress.js';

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

test('Переносит старые отметки, настройки, закладки и практику без повторной записи', t => {
  const practiceState = {step:2, completed:true, solved:true, done:true, interval:1, due:123456};
  storage(t, {[oldKey]:JSON.stringify({spanish:{closed:{l:true,q:true}}})});
  const state = saveProgress(saveProgress(readProgress(),practice),{
    dark:true, lesson:{step:4}, practice_v3_scotch:practiceState, star_scotch:true
  });
  const file = JSON.stringify(snapshot(state));
  const destination = storage(t);
  const preview = previewBackup(file);
  assert.equal(destination.getItem(key),null);
  const restored = applyBackup(preview);
  assert.deepEqual(restored,readProgress());
  assert.deepEqual(result(restored,'spanish','closed'),{p:true,l:true,q:true});
  assert.deepEqual(restored.book.practice_v3_scotch,practiceState);
  assert.equal(restored.book.star_scotch,true);
  assert.equal(restored.book.lesson.step,4);
  assert.equal(restored.book.dark,true);
  assert.equal(destination.getItem(oldKey),null);
  destination.setItem = () => assert.fail('Повторная запись');
  const again = previewBackup(file);
  assert.equal(again.added,0);
  applyBackup(again);
});

test('Старая копия v2 дополняет отметки и сохраняет местный шаг при конфликте', t => {
  storage(t,{[key]:JSON.stringify({lesson:{step:8},lines:{'a/b':{p:true}}})});
  const preview = previewBackup(JSON.stringify({version:2,session:{
    lesson:{step:2},lines:{'a/b':{l:true}}, unknown:'archive'
  }}));
  assert.equal(preview.conflicts,1);
  assert.equal(preview.skipped,1);
  assert.deepEqual(applyBackup(preview).book,{lesson:{step:8},lines:{'a/b':{p:true,l:true}}});
});

test('Ошибки формата и записи, изменения в другой вкладке не меняют данные', t => {
  const store = storage(t);
  for (const session of [{lesson:{step:13}}, {dark:1}, {practice_v3_a:{message:{}}}, {lines:{'a/b':{l:1}}}]) {
    assert.throws(()=>previewBackup(JSON.stringify({version:2,session})));
  }
  for (const bad of ['{','[]','{"version":3,"session":{}}']) assert.throws(()=>previewBackup(bad));
  const preview = previewBackup('{"version":2,"session":{"audio":false}}');
  const write = store.setItem;
  store.setItem = () => { throw new Error('QuotaExceededError'); };
  assert.throws(()=>applyBackup(preview),/записать/);
  assert.equal(store.getItem(key),null);
  write(key,'{"dark":true}');
  assert.throws(()=>applyBackup(preview),/изменились/);
  assert.equal(store.getItem(key),'{"dark":true}');
});

test('Повторный зачёт одной линии не вызывает повторную запись', t => {
  const store = storage(t);
  const state = saveProgress(readProgress(),practice);
  store.setItem = () => assert.fail('Повторная запись');
  assert.equal(saveProgress(state,practice).pending,false);
});

test('Выбранные линии, основные варианты и боковой зачёт переносятся в новый профиль', t => {
  storage(t);
  const book = { 'repertoire_spanish/closed': true, primary_white:'spanish/closed',
    'repertoire_sicilian/dragon':true, primary_black:'sicilian/dragon',lines:{'spanish/closed':{side:true}} };
  const file=JSON.stringify(snapshot(saveProgress(readProgress(),book)));
  storage(t);
  const preview=previewBackup(file);
  assert.equal(preview.skipped,0);
  assert.deepEqual(applyBackup(preview).book,book);
  assert.throws(()=>previewBackup('{"version":2,"session":{"primary_white":false}}'));
  assert.throws(()=>previewBackup('{"version":2,"session":{"repertoire_sicilian/dragon":"yes"}}'));
});

test('Копия восстанавливает занятие с первой попыткой, подсказкой и сроками повторения', async t => {
  const { begin, makeDeck, act, currentCard } = await import('../src/daily.js');
  const deck=makeDeck([]);
  const initial=begin({},5,1000,()=>0);
  const target=currentCard(deck,initial.run).options[0].next;
  const solved=act(initial,deck,{type:'move',from:target.mf,to:target.mt},2000);
  const next=act(solved,deck,{type:'next'},3000);
  const error=act(next,deck,{type:'move',from:[7,7],to:[7,6]},4000);
  const daily=act(error,deck,{type:'hint'},5000);
  storage(t);
  const file=JSON.stringify(snapshot(saveProgress(readProgress(),{daily})));
  storage(t);
  assert.deepEqual(applyBackup(previewBackup(file)).book.daily,daily);
  assert.equal(previewBackup(file).added,0);
  const corrupt=JSON.parse(file);
  corrupt.session.daily.run.queue=[];
  corrupt[key]=null;
  assert.throws(()=>previewBackup(JSON.stringify(corrupt)));
});

test('Перенос отметок сравнения и разобранных позиций сохраняет типы', t => {
  storage(t);
  const book = { pair_scotch_0_rapid: true, 'fixed_t/scotch/1': 1760000000000 };
  const copy = JSON.stringify(snapshot(saveProgress(readProgress(), book)));
  storage(t);
  assert.deepEqual(applyBackup(previewBackup(copy)).book, book);
  assert.throws(() => previewBackup('{"version":2,"session":{"pair_scotch_0_rapid":"yes"}}'));
  assert.throws(() => previewBackup('{"version":2,"session":{"fixed_t/scotch/1":-1}}'));
});

test('Вложенные данные из хранилища и файла проверяются до использования',t=>{
  const store=storage(t)
  for (const data of [{lesson:{step:3,message:{}}},{lines:{'french/advance':{l:'no'}}},{practice_v3_scotch:{first:{1:[null,null]}}}]){
    const raw=JSON.stringify(data)
    store.setItem(key,raw)
    const state=readProgress()
    assert.equal(state.blocked,true)
    assert(saveProgress(state,practice).pending)
    assert.equal(store.getItem(key),raw)
  }
})

test('Повреждение во второй вкладке не затирается при следующем ходе',t=>{
  const store=storage(t),state=readProgress()
  store.setItem(key,'{"daily":{}}')
  assert.equal(saveProgress(state,practice).pending,true)
  assert.equal(store.getItem(key),'{"daily":{}}')
})
