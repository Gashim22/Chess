import { Board } from './Board'
import { course, groups, diagram, solution } from './course.js'

import { calculation } from './calculation'
import { useState } from 'react'

const units=[...calculation,...course]
const key=id=>'course_'+id
const coords=s=>[8-Number(s[1]),'abcdefgh'.indexOf(s[0])]
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]

export function Contents({book,open,save}){
  const [now]=useState(Date.now)
  const sections=[
    ['На повторение',units.filter(([id])=>book[key(id)]?.due<=now)],
    ['Закладки',units.filter(([id])=>book['star_'+id])],
    ['Расчёт · опыт от года',calculation],
    ...groups.map((name,i)=>['Основы · '+name,course.slice(i*5,i*5+5)])
  ]
  return <>
    <div className="row"><h2>Практикум</h2><span>3–10 мин</span></div>
    {sections.map(([name,items],i)=>items.length>0&&<details key={name} open={i===2}>
      <summary>{name} · {i===0?items.length:items.filter(([id])=>book[key(id)]?.completed).length+'/'+items.length}</summary>
      {items.map(([id,title])=>{
        const progress=book[key(id)]
        return <button key={id} onClick={()=>{
          if(i===0&&progress.done)save({[key(id)]:restart(progress)})
          open({name:title,unit:id})
        }}>
          <span>{title}</span>
          <small>{i===0?'Повторить':progress?.done?progress.assisted?'С помощью ✓':'Самостоятельно ✓':progress?.step?'Продолжить':'→'}</small>
        </button>
      })}
    </details>)}
  </>
}

function restart(saved){
  return {step:0,completed:saved.completed,first:saved.first,interval:saved.interval}
}

export function ChapterTasks({chapter,open}){
  const tasks=calculation.filter(([id])=>id.startsWith(chapter.id+'-'))
  return tasks.length>0&&<details className="chapter">
    <summary>Проверить расчёт · {tasks.length} задания</summary>
    <div className="actions">{tasks.map(([unit,name])=><button key={unit}
      onClick={()=>open({unit,name,returnTo:chapter})}>{name}</button>)}</div>
  </details>
}

export function Unit({unit,showScotch,book,save,sound,animate,back}){
  const [,name,...steps]=units.find(([id])=>id===unit)
  const saved=book[key(unit)]||{}
  const step=Number.isInteger(saved.step)&&steps[saved.step]?saved.step:0
  const [source,text,answer,hint,why]=steps[step]
  const position=diagram(source)
  const black=position.fen.split(' ')[1]==='b'
  const choice=Array.isArray(answer)
  const target=step&&!choice?solution(position,answer):null
  const active=step>0&&!saved.solved
  const update=patch=>save({[key(unit)]:{...saved,...patch}})
  function attempt(correct,value,legal=true){
    if(!legal)return update({message:'Так ходить нельзя. Выбери фигуру ещё раз и проверь отмеченные поля.'})
    sound(correct?'correct':'wrong')
    const first={...saved.first,[step]:saved.first?.[step]??value}
    if(!correct)return update({first,assisted:true,message:choice?'Проверь ещё раз. '+hint:'Ход возможен. Попробуй решить именно эту задачу. '+hint})
    const done=step===steps.length-1
    const interval=saved.assisted?0:Math.min((saved.interval??-1)+1,2)
    const review=done?{interval,due:new Date().getTime()+[1,3,7][interval]*86400000}:{}
    update({...review,first,solved:true,message:'',done,completed:saved.completed||done})
  }
  function move(from,to,legal){
    attempt(same(from,target.mf)&&same(to,target.mt),[from,to],legal)
  }
  const options=choice&&((name.length+step)%2?[...answer].reverse():answer)
  return <div className="workspace">
    <div className="boardbox">
      <Board key={step+'-'+!!saved.solved} position={saved.solved&&target?target:position}
        black={black} animate={animate&&!!saved.solved} onMove={active&&target?move:null}
        marks={!step&&answer?answer.split(' ').map(coords):[]}
        arrow={active&&saved.hint&&target?[target.mf,target.mt]:null}/>
    </div>
    <section className="panel">
      <span className="eyebrow">{step?'Задание '+step+' из '+(steps.length-1):'Пример'} · {black?'За чёрных':'За белых'}</span>
      <div className="unit-title"><h2>{name}</h2>
        <button aria-label="Закладка" aria-pressed={!!book['star_'+unit]} onClick={()=>save({['star_'+unit]:!book['star_'+unit]})}>{book['star_'+unit]?'★':'☆'}</button>
      </div>
      {step>0&&unit.includes('-')&&<details><summary>Как возникла позиция</summary><p>{source.includes('|')?source.split('|')[1]||'Учебная расстановка':source}</p></details>}
      <p>{text}</p>
      {active&&choice&&<div className="actions">{options.map(value=><button key={value} onClick={()=>attempt(value===answer[0],value)}>{value}</button>)}</div>}
      <div aria-live="polite">
        {active&&<p>{saved.message||(saved.hint?hint:'')}</p>}
        {saved.solved&&<><h3>Верно · {target?.san||answer[0]}</h3><p>{why}</p></>}
      </div>
      {saved.done&&<strong>Урок пройден {saved.assisted?'с помощью':'самостоятельно'}</strong>}
      {saved.done&&saved.due&&<p>Следующее повторение — {new Date(saved.due).toLocaleDateString('ru-RU')}.</p>}
      <div className="actions">
        {active?<button className="primary" disabled={saved.hint} onClick={()=>update({hint:true,assisted:true,message:''})}>Подсказка</button>:
          saved.done?<button className="primary" onClick={back}>Назад</button>:
          <button className="primary" onClick={()=>update({step:step+1,solved:false,hint:false,message:''})}>{step?'Далее':'Попробовать'}</button>}
        {saved.done&&unit==='scotch'&&<button onClick={showScotch}>Шотландская партия →</button>}
        {step>0&&<button onClick={()=>save({[key(unit)]:restart(saved)})}>Сначала</button>}
      </div>
    </section>
  </div>
}
