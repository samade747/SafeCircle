import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {action} from './api.js'
import {assess} from './engine.js'
import worker from './dist/server/index.js'
function setup(){
 let sql=new DatabaseSync(':memory:')
 sql.exec(readFileSync('drizzle/0000_circles.sql','utf8'))
 const db={prepare(q){let s=sql.prepare(q);return {bind(...params){return {first:()=>s.get(...params),run:()=>({meta:s.run(...params)})}}}}}
 return (uid,op='read',rest={},at=100000)=>action(db,uid,{...rest,op},at)
}
async function circle(){
 let a=setup()
 await a('1','create',{name:'A',title:'Family'})
 let {code}=await a('1','invite')
 await a('2','join',{code,name:'B'})
 return {a,code}
}
test('anonymous API requests denied and home loads',async()=>{
 assert.equal((await worker.fetch(new Request('https://example.org/api'))).status,401)
 assert.match(await (await worker.fetch(new Request('https://example.org/'))).text(),/SafeCircle/)
})
test('one use, private state, owner role, removal',async()=>{
 let {a,code}=await circle()
 await assert.rejects(a('3','join',{code,name:'C'}))
 assert.equal((await a('3')).c,undefined)
 await assert.rejects(a('2','invite'))
 let {id}=await a('2');await a('1','remove',{target:id})
 assert.equal((await a('2')).c,undefined)
})
test('server enforces location modes and expiry',async()=>{
 let {a}=await circle(),pos={lat:12.345,lng:12.345,at:99999,accuracy:4}
 await assert.rejects(a('1','pulse',{mode:'Status only',pos}))
 let {id}=await a('1','mode',{mode:'Journey',minutes:1})
 await a('1','pulse',{mode:'Journey',pos})
 assert.equal((await a('2')).c.members[id].pos.lat,12.345)
 assert.equal((await a('2','read',{},160000)).c.members[id].pos,undefined)
})
test('offline deadline, backup, task race and resolution',async()=>{
 let {a}=await circle()
 await a('1','start',{kind:'Walk',minutes:1})
 let {c}=await a('2','read',{},160001)
 assert.equal(c.cases.length,1)
 assert.match((await a('2','read',{},220002)).c.events[0].msg,/Backup/)
 let b={case:c.cases[0].id,job:'Call'}
 let res=await Promise.allSettled(['1','2'].map(i=>a(i,'task',b,220003)))
 assert.equal(res.filter(x=>x.status==='fulfilled').length,1)
 assert.equal((await a('2','close',{...b,reason:'Called'},220004)).c.cases[0].end,220004)
})
test('GPS accuracy, duplicates and high risk',()=>{
 let z={lat:0,lng:0,r:100,state:'inside'},p={lat:0,lng:.001,accuracy:50,at:1}
 assert.equal(assess(z,p,1),'uncertain')
 p.lng=.003
 assert.equal(assess(z,{...p,at:2},2),'checking')
 assert.equal(assess(z,{...p,at:3},3),'outside')
 assert.equal(assess(z,{...p,at:4},4),undefined)
 assert.equal(assess({...z,care:true,state:'inside'},{...p,at:5},5),'outside')
})
test('SOS inside a zone with sharing paused',async()=>{
 let {a}=await circle();await a('1','mode',{mode:'Paused'});await a('1','sos')
 assert.equal((await a('2')).c.cases[0].reason,'SOS')
})
