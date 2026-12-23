export function Strategy({plan,black,position}) {
  if(!plan)return null
  return <section className="strategy">
    <span className="eyebrow">Ход {position.fen.split(' ')[1]==='w'?'белых':'чёрных'}</span>
    <h3>Как играть дальше</h3>
    <p>{plan[0]}</p>
    <p><strong>Твой план за {black?'чёрных':'белых'}</strong> {plan[black?2:1]}</p>
    <p><strong>План соперника</strong> {plan[black?1:2]}</p>
  </section>
}
