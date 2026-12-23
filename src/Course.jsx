import { Board } from './Board'
import { course, groups, diagram, solution } from './course'

const key=id=>'course_'+id
const coords=s=>[8-Number(s[1]),'abcdefgh'.indexOf(s[0])]
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]

export function Contents({book,open}){
  return <>
    <div className="row"><h2>Короткие уроки</h2><span>2–5 мин</span></div>
    {groups.map((name,i)=>{
      const items=course.slice(i*5,i*5+5)
      return <details key={name}>
        <summary>{name} · {items.filter(([id])=>book[key(id)]?.completed).length}/5</summary>
        {items.map(([id,title],n)=>{
          const progress=book[key(id)]
          return <button key={id} onClick={()=>open({name:title,unit:id})}>
            <span>{n+1}. {title}</span>
            <small>{progress?.done?progress.assisted?'С помощью ✓':'Самостоятельно ✓':progress?.step?'Продолжить':'→'}</small>
          </button>
        })}
      </details>
    })}
  </>
}

export function Unit({unit,showScotch,book,save,sound,animate,back}){
  const [,name,...steps]=course.find(([id])=>id===unit)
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
    update({first,solved:true,message:'',done,completed:saved.completed||done})
  }
  function move(from,to,legal){
    attempt(same(from,target.mf)&&same(to,target.mt),[from,to],legal)
  }
  const options=choice&&((name.length+step)%2?[...answer].reverse():answer)
  return <div className="workspace">
    <div className="boardbox">
      <Board key={step+'-'+!!saved.solved} position={saved.solved&&target?target:position}
        black={black} animate={animate&&!!saved.solved} onMove={active&&target?move:null}
        marks={!step?answer.split(' ').map(coords):[]}
        arrow={active&&saved.hint&&target?[target.mf,target.mt]:null}/>
    </div>
    <section className="panel">
      <span className="eyebrow">{step?'Задание '+step+' из '+(steps.length-1):'Пример'} · {black?'За чёрных':'За белых'}</span>
      <h2>{name}</h2>
      <p>{text}</p>
      {active&&choice&&<div className="actions">{options.map(value=><button key={value} onClick={()=>attempt(value===answer[0],value)}>{value}</button>)}</div>}
      <div aria-live="polite">
        {active&&<p>{saved.message||(saved.hint?hint:'')}</p>}
        {saved.solved&&<><h3>Верно · {target?.san||answer[0]}</h3><p>{why}</p></>}
      </div>
      {saved.done&&<strong>Урок пройден {saved.assisted?'с помощью':'самостоятельно'}</strong>}
      <div className="actions">
        {active?<button disabled={saved.hint} onClick={()=>update({hint:true,assisted:true,message:''})}>Подсказка</button>:
          saved.done?<button className="primary" onClick={back}>К учебнику</button>:
          <button className="primary" onClick={()=>update({step:step+1,solved:false,hint:false,message:''})}>{step?'Далее':'Попробовать'}</button>}
        {saved.done&&unit==='scotch'&&<button onClick={showScotch}>Шотландская партия →</button>}
        {step>0&&<button onClick={()=>save({[key(unit)]:{step:0,completed:saved.completed,first:saved.first}})}>Сначала</button>}
      </div>
    </section>
  </div>
}
