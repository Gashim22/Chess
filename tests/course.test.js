import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import { diagram, solution, course } from '../src/course.js'
import { OPENINGS } from '../src/openings.js'
import { plans } from '../src/plans.js'
import { buildPositions } from '../src/chess.js'

test('all final diagrams have plans for both sides',()=>{
  for(const o of OPENINGS)for(const v of o.variations){
    buildPositions(v.moves)
    assert.equal(plans[o.id+'/'+v.id]?.filter(Boolean).length,3,v.id)
  }
})
for(const [id,,example,...tasks] of course)test(id,()=>{
  diagram(example[0])
  for(const [source,,answer] of tasks){
    const position=diagram(source)
    if(typeof answer==='string')assert.equal(solution(position,answer).san,answer)
    if(answer[0]==='Пат')assert.ok(new Chess(position.fen).isStalemate())
    if(id==='castle' && Array.isArray(answer))assert.ok(!new Chess(position.fen).moves().includes('O-O'))
  }
})

import { calculation } from '../src/calculation.js'
for(const [id,,example,...tasks] of calculation)test(id,()=>{
  diagram(example[0])
  for(const [source,,answer] of tasks){
    const position=diagram(source)
    const result=solution(position,answer)
    assert.equal(result.san,answer)
    if(answer.endsWith('#'))assert.ok(new Chess(result.fen).isCheckmate())
  }
})
