import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from '../server/api.js';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../drizzle/0000_despensa.sql',import.meta.url),'utf8'));
const env={DB:{prepare(q){return {bind(...params){let s=db.prepare(q);return {first:()=>s.get(...params),all:()=>({results:s.all(...params)}),run:()=>({meta:s.run(...params)})};}};}}};
async function call(path,method='GET',data,token){
  const req=new Request('https://example.org/api/'+path,{method,headers:{'Content-Type':'application/json','Authorization':'Bearer '+(token||'')},body:data===undefined?undefined:JSON.stringify(data)});
  const res=await api(req,env);return [res.status,await res.json()];
}
test('lista privada, precios, edición, concurrencia y cierre de sesión',async()=>{
  const a=(await call('guest','POST',{}))[1].token,b=(await call('guest','POST',{}))[1].token;
  const created=await call('lists','POST',{name:'Casa',day:'2026-11-13'},a);assert.equal(created[0],201);
  const path='lists/'+created[1].id+'/items';
  assert.equal((await call(path,'GET',undefined,b))[0],404);
  const item={name:'Leche',category:'Refrigerador',quantity:6,measure:'1 L',price:null,offer:null,pending:false};
  assert.equal((await call(path,'POST',item,a))[0],400);
  const [,p]=await call(path,'POST',{...item,pending:true},a);
  const row=path+'/'+p.id;
  assert.equal((await call(row,'PUT',{...item,offer:5990,revision:1},a))[0],200);
  assert.equal((await call(row,'PATCH',{done:true,revision:1},a))[0],409);
  assert.equal((await call(row,'PATCH',{done:true,revision:2},a))[0],200);
  const saved=(await call(path,'GET',undefined,a))[1][0];assert.equal(saved.price,null);assert.equal(saved.offer,5990);assert.equal(saved.done,1);
  assert.equal((await call(path,'POST',{...item,price:1190},a))[0],201);
  assert.equal((await call(row+'?rev=3','DELETE',undefined,a))[0],200);
  await call('logout','POST',{},a);
  assert.equal((await call('lists','GET',undefined,a))[0],401);
});
