import {googleSubject,digest} from './auth.js';
const categories = ['Aseo','Repisa','Refrigerador','Verdura','Fruta','Congelador','Mascotas','Snacks','Personal','Extra'];
const validText = (s,max) => typeof s==='string' && s.trim().length>0 && s.trim().length<=max;
const integer = (n,min,max) => Number.isSafeInteger(n) && n>=min && n<=max;
function reject(code,message) { throw Object.assign(new Error(message),{code}); }
function validateItem(p) {
  if (!validText(p.name,100) || !validText(p.measure,35) || !categories.includes(p.category) || !integer(p.quantity,1,10000))
    reject(400,'Revisa el producto, la categoría, la medida y la cantidad.');
  if (![p.price,p.offer].every(x=>x===null || integer(x,0,100000000)) || typeof p.pending!=='boolean' ||
      p.pending !== (p.price===null && p.offer===null)) reject(400,'Ingresa un precio u oferta, o activa «Sin precio».');
  return [p.name.trim(),p.category,p.measure.trim(),p.quantity,p.price,p.offer,Number(p.pending)];
}
export async function api(request,env) {
  const url=new URL(request.url), path=url.pathname.slice(5), method=request.method;
  const origin=request.headers.get('Origin');
  const headers={'Cache-Control':'no-store','Vary':'Origin','Access-Control-Allow-Methods':'GET,POST,PUT,PATCH,DELETE,OPTIONS','Access-Control-Allow-Headers':'Authorization,Content-Type'};
  if (origin && ![url.origin,env.FRONTEND_ORIGIN].includes(origin)) return new Response(null,{status:403});
  if(origin) headers['Access-Control-Allow-Origin']=origin;
  const json=(v,status=200)=>Response.json(v,{status,headers});
  if(method==='OPTIONS') return new Response(null,{status:204,headers});
  try {
    if(path==='config' && method==='GET') return json({clientId:env.GOOGLE_CLIENT_ID||''});
    const db=env.DB, sql=(q,...values)=>db.prepare(q).bind(...values);
    let data={};
    if(['POST','PUT','PATCH'].includes(method)){
      if(!request.headers.get('Content-Type')?.startsWith('application/json')) reject(415,'Envía JSON.');
      const raw=await request.text();
      if(raw.length>16000) reject(413,'Solicitud demasiado grande.');
      try{data=JSON.parse(raw);if(!data||typeof data!=='object')throw Error();}catch{reject(400,'Solicitud inválida.');}
    }
    if(method==='POST' && ['login','guest'].includes(path)){
      let owner=crypto.randomUUID(), sub=null;
      if(path==='login'){
        if(!env.GOOGLE_CLIENT_ID) reject(503,'El administrador debe activar Google.');
        try{sub=await googleSubject(data.credential,env.GOOGLE_CLIENT_ID);}catch{reject(401,'Google no pudo verificar esta cuenta.');}
        await sql('INSERT INTO accounts(id,google_sub) VALUES(?,?) ON CONFLICT(google_sub) DO NOTHING',owner,sub).run();
        owner=(await sql('SELECT id FROM accounts WHERE google_sub=?',sub).first()).id;
      } else await sql('INSERT INTO accounts(id) VALUES(?)',owner).run();
      const token=crypto.randomUUID()+crypto.randomUUID();
      await sql('INSERT INTO sessions VALUES(?,?,?)',await digest(token),owner,Date.now()+30*86400000).run();
      return json({token,guest:!sub});
    }
    const auth=request.headers.get('Authorization')||'';
    if(!auth.startsWith('Bearer ')) reject(401,'Ingresa para continuar.');
    const hash=await digest(auth.slice(7));
    const session=await sql('SELECT owner FROM sessions WHERE digest=? AND expires>?',hash,Date.now()).first();
    if(!session) reject(401,'Tu sesión terminó. Ingresa nuevamente.');
    const owner=session.owner;
    if(path==='logout' && method==='POST'){await sql('DELETE FROM sessions WHERE digest=?',hash).run();return json({ok:true});}
    if(path==='lists' && method==='GET') return json((await sql('SELECT id,name,day FROM lists WHERE owner=? ORDER BY created_at DESC,rowid DESC',owner).all()).results);
    if(path==='lists' && method==='POST'){
      if(!validText(data.name,100) || !/^\d{4}-\d{2}-\d{2}$/.test(data.day) || !Number.isFinite(Date.parse(data.day)) || new Date(data.day).toISOString().slice(0,10)!==data.day) reject(400,'Revisa el nombre y la fecha.');
      const id=crypto.randomUUID();
      await sql('INSERT INTO lists(id,owner,name,day) VALUES(?,?,?,?)',id,owner,data.name.trim(),data.day).run();
      return json({id},201);
    }
    const match=/^lists\/([\w-]+)\/items(?:\/([\w-]+))?$/.exec(path);
    if(!match || !await sql('SELECT id FROM lists WHERE id=? AND owner=?',match[1],owner).first()) reject(404,'Lista no encontrada.');
    const [,list,id]=match;
    if(!id && method==='GET') return json((await sql('SELECT * FROM items WHERE list_id=? ORDER BY rowid',list).all()).results);
    if(!id && method==='POST'){
      const fields=validateItem(data), newId=crypto.randomUUID();
      await sql('INSERT INTO items(id,list_id,name,category,measure,quantity,price,offer,pending) VALUES(?,?,?,?,?,?,?,?,?)',newId,list,...fields).run();
      return json({id:newId},201);
    }
    let action;
    const rev=method==='DELETE'?Number(url.searchParams.get('rev')):data.revision;
    if(!id || !integer(rev,1,Number.MAX_SAFE_INTEGER)) reject(400,'Versión de producto inválida.');
    if(method==='PUT') action=sql('UPDATE items SET name=?,category=?,measure=?,quantity=?,price=?,offer=?,pending=?,revision=revision+1 WHERE id=? AND list_id=? AND revision=?',...validateItem(data),id,list,rev);
    if(method==='PATCH' && typeof data.done==='boolean') action=sql('UPDATE items SET done=?,revision=revision+1 WHERE id=? AND list_id=? AND revision=?',Number(data.done),id,list,rev);
    if(method==='DELETE') action=sql('DELETE FROM items WHERE id=? AND list_id=? AND revision=?',id,list,rev);
    if(!action) reject(405,'Acción desconocida.');
    if(!(await action.run()).meta.changes) reject(409,'El producto cambió en otro dispositivo. Actualiza la lista antes de editar.');
    return json({ok:true});
  } catch(e){return json({error:e.code && Number.isInteger(e.code)?e.message:'No se pudo completar la operación.'},Number.isInteger(e.code)&&e.code>=400&&e.code<=599?e.code:500);}
}
