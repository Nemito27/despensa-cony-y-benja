const $ = id => document.getElementById(id);
const sections = ['home','list','stores'];
const categories = ['Aseo','Repisa','Refrigerador','Verdura','Fruta','Congelador','Mascotas','Snacks','Personal','Extra'];
const retailers = {
  Jumbo: ['https://www.jumbo.cl/','busqueda','ft'],
  Lider: ['https://super.lider.cl/','search','q'],
  Unimarc: ['https://www.unimarc.cl/','search','q']
};
const money = n => new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP'}).format(n);
const subtotal = p => p.offer ?? (p.price === null ? null : p.price * p.quantity);
const escape = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const options = values => values.map(v=>'<option>'+escape(v)+'</option>').join('');
let token=localStorage.getItem('despensa-session'), lists=[], items=[], listId='', editing=null, store='Jumbo', timer, generation=0;
function notice(s){$('notice').textContent=s; $('notice').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,6000);}
function view(id){sections.forEach(s=>$(s).hidden=s!==id);$('nav').hidden=id==='home';if(id==='stores')renderStores();window.scrollTo(0,0);}
function clearSession(){localStorage.removeItem('despensa-session');token=null;lists=[];items=[];listId='';generation++;reset();view('home');}
async function api(path, method='GET', body){
  const headers={};
  if(token)headers.Authorization='Bearer '+token;
  if(body!==undefined)headers['Content-Type']='application/json';
  const response=await fetch(window.DESPENSA_API+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
  const data=await response.json();
  if(!response.ok){if(response.status===401 && token)clearSession();throw Error(data.error||'Error de conexión.');}
  return data;
}
async function busy(button,fn){if(button.disabled)return;button.disabled=true;try{await fn();}catch(e){notice(e.message);}finally{button.disabled=false;}}
async function enter(path,body){
  const data=await api(path,'POST',body);
  token=data.token;localStorage.setItem('despensa-session',token);await loadLists();view('list');
}
function reset(){editing=null;const category=$('category').value;$('productForm').reset();$('category').value=category||categories[0];
  $('formTitle').textContent=$('submitItem').textContent='Agregar producto';$('cancelEdit').hidden=true;estimate();}
function estimate(){
  const pending=$('pending').checked;
  $('price').disabled=$('offer').disabled=pending;
  $('price').required=!pending && $('offer').value==='';
  const value=subtotal(readItem());
  $('estimate').textContent=value===null?'Precio pendiente':'Subtotal '+money(value);
}
function readItem(){
  const pending=$('pending').checked;
  const number=id=>pending||$(id).value===''?null:Number($(id).value);
  return {name:$('name').value.trim(),category:$('category').value,measure:$('measure').value.trim(),quantity:Number($('quantity').value),price:number('price'),offer:number('offer'),pending};
}
async function loadLists(preferred){
  lists=await api('lists');$('selectList').innerHTML=lists.map(l=>'<option value="'+escape(l.id)+'">'+escape(l.name)+' · '+escape(l.day)+'</option>').join('');
  listId=preferred||lists[0]?.id||'';$('selectList').value=listId;
  $('workspace').hidden=!listId;$('empty').hidden=!!listId;
  if(listId)await loadItems();
}
async function loadItems(){
  const version=++generation, next=await api('lists/'+listId+'/items');
  if(version!==generation)return;
  items=next;render();renderStores();
}
function render(){
  let total=0,knownSavings=0,lines='';
  $('groups').innerHTML=categories.map(c=>{
    const group=items.filter(p=>p.category===c);
    if(!group.length)return '';
    const sum=group.reduce((sum,p)=>sum+(subtotal(p)??0),0);total+=sum;
    lines+='<div class="sum"><span>'+c+'</span><b>'+money(sum)+'</b></div>';
    return '<details open><summary>'+c+' <span>'+group.length+'</span></summary>'+group.map(p=>{
      const price=subtotal(p);
      if(p.offer!==null && p.price!==null)knownSavings+=Math.max(0,p.price*p.quantity-p.offer);
      return '<div class="row" data-id="'+escape(p.id)+'"><input type="checkbox" aria-label="Comprado: '+escape(p.name)+'" '+(p.done?'checked':'')+'><div class="info"><strong>'+escape(p.name)+'</strong><small>'+p.quantity+' × '+escape(p.measure)+(p.offer!==null?' · Oferta por lote':'')+'</small></div><b>'+(price===null?'Sin precio':money(price))+'</b><button class="light" data-act="edit">Editar</button><button class="light" data-act="remove" aria-label="Eliminar '+escape(p.name)+'">Quitar</button></div>';
    }).join('')+'</details>';
  }).join('')||'<p>Tu lista espera su primer producto.</p>';
  const missing=items.filter(p=>p.pending).length;
  const current=lists.find(l=>l.id===listId);
  $('receipt').innerHTML='<p>'+escape(current?.name||'')+' · '+escape(current?.day||'')+'</p>'+lines+'<div class="grand">'+(missing?'Subtotal conocido':'Total')+' <b>'+money(total)+'</b></div><p>'+items.filter(p=>p.done).length+' de '+items.length+' comprados'+(missing?' · '+missing+' sin precio':'')+'</p>'+(knownSavings?'<p>Ahorro en ofertas: '+money(knownSavings)+'</p>':'');
}
function renderStores(){
  $('tabs').innerHTML=Object.keys(retailers).map(s=>'<button data-store="'+s+'" aria-pressed="'+(s===store)+'">'+s+'</button>').join('');
  const [home,path,key]=retailers[store];$('storeHome').href=home;$('storeHome').textContent='Visitar '+store+' ↗';
  $('storeList').textContent=lists.find(l=>l.id===listId)?.name||'Primero crea una lista en Mis listas.';
  $('searchRows').innerHTML=items.map(p=>{
    const link=new URL(path,home);link.searchParams.set(key,p.name);
    return '<div class="searchrow"><div><strong>'+escape(p.name)+'</strong><small>'+p.quantity+' × '+escape(p.measure)+'</small></div><button class="light" data-copy="'+escape(p.id)+'">Copiar</button><a class="search" target="_blank" rel="noopener noreferrer" href="'+escape(link.href)+'">Buscar en '+store+' ↗</a></div>';
  }).join('')||'<p>Agrega productos para buscarlos en la tienda.</p>';
}
$('category').innerHTML=options(categories);
$('day').value=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));
document.querySelector('.brand').onclick=e=>{e.preventDefault();view(token?'list':'home');};
$('new').onclick=()=>{$('create').hidden=false;$('listName').focus();};
$('cancelList').onclick=()=>{$('create').hidden=true;};
$('create').onsubmit=e=>{e.preventDefault();busy(e.submitter,async()=>{
  const result=await api('lists','POST',{name:$('listName').value,day:$('day').value});
  reset();await loadLists(result.id);$('create').hidden=true;$('listName').value='';
});};
$('selectList').onchange=async()=>{const previous=listId;listId=$('selectList').value;reset();try{await loadItems();}catch(e){listId=previous;$('selectList').value=previous;notice(e.message);}};
$('refresh').onclick=e=>busy(e.currentTarget,async()=>{await loadLists(listId);reset();notice('Lista actualizada.');});
$('productForm').oninput=estimate;
$('productForm').onsubmit=e=>{e.preventDefault();busy($('submitItem'),async()=>{
  const item=readItem(), base='lists/'+listId+'/items';
  if(editing)item.revision=editing.revision;
  await api(base+(editing?'/'+editing.id:''),editing?'PUT':'POST',item);
  reset();await loadItems();$('name').focus();notice('Producto guardado.');
});};
$('cancelEdit').onclick=reset;
$('groups').onclick=e=>{
  const b=e.target.closest('button'),row=e.target.closest('.row');if(!b||!row)return;
  const p=items.find(p=>p.id===row.dataset.id);
  if(b.dataset.act==='edit'){editing={...p};
    for(const k of ['name','category','quantity','measure','price','offer'])$(k).value=p[k]??'';
    $('pending').checked=!!p.pending;$('formTitle').textContent='Editar producto';$('submitItem').textContent='Guardar cambios';$('cancelEdit').hidden=false;estimate();$('name').focus();return;}
  if(confirm('¿Quitar '+p.name+' de esta lista?'))busy(b,async()=>{await api('lists/'+listId+'/items/'+p.id+'?rev='+p.revision,'DELETE');if(editing?.id===p.id)reset();await loadItems();});
};
$('groups').onchange=e=>{const box=e.target,p=items.find(x=>x.id===box.closest('.row').dataset.id);
  busy(box,async()=>{try{await api('lists/'+listId+'/items/'+p.id,'PATCH',{done:box.checked,revision:p.revision});}catch(err){box.checked=!!p.done;throw err;}await loadItems();});};
$('tabs').onclick=e=>{if(e.target.dataset.store){store=e.target.dataset.store;renderStores();}};
$('searchRows').onclick=async e=>{const p=items.find(x=>x.id===e.target.dataset.copy);if(p)try{await navigator.clipboard.writeText(p.name);notice('Nombre copiado.');}catch{notice('Puedes seleccionar y copiar el nombre del producto.');}};
$('print').onclick=()=>{document.querySelectorAll('details').forEach(d=>d.open=true);window.print();};
$('guest').onclick=e=>busy(e.currentTarget,()=>enter('guest',{}));
$('exit').onclick=e=>busy(e.currentTarget,async()=>{if(!confirm('¿Cerrar sesión? Si entraste como invitado, perderás el acceso a tus listas de invitado.'))return;await api('logout','POST',{});clearSession();});
async function start(){
  estimate();
  try{
    const config=await api('config');
    if(config.clientId){
      const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';
      script.onload=()=>{google.accounts.id.initialize({client_id:config.clientId,callback:r=>enter('login',{credential:r.credential}).catch(e=>notice(e.message))});
        google.accounts.id.renderButton($('google'),{type:'standard',theme:'outline',size:'large',locale:'es'});
        $('googleSetup').hidden=true;$('googleNote').textContent='Accede a tus listas desde cualquier dispositivo.';};
      script.onerror=()=>{$('googleNote').textContent='No se pudo cargar Google. Recarga la página.';};document.head.append(script);
    }else $('googleNote').textContent='Google pendiente de activación. Puedes probar la app como invitado.';
    if(token){await loadLists();view('list');}
  }catch(e){$('googleNote').textContent='No se pudo conectar con el servidor. Recarga la página para reintentar.';notice(e.message);}
}
start();
