/* GP_VEGA Store v17.5 — Supabase client bridge.
   This file contains only the public anon key. Never place service_role here. */
(()=>{
 'use strict';
 const C=window.GP_CONFIG||{};
 const ready=!!(C.SUPABASE_URL&&C.SUPABASE_ANON_KEY&&window.supabase);
 window.GP_CLOUD={ready,isAdmin:false,user:null};
 if(!ready){console.warn('[GP_VEGA] Supabase is not configured. Production actions remain unavailable.');return;}
 const sb=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY,{
  auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}
 });
 window.sb=sb;
 let user=null,isAdmin=false,statsData=null;
 const fail=e=>{console.error('[GP_VEGA cloud]',e);if(typeof toast==='function')toast('Error de conexión con el servidor.');};
 const emitAuth=()=>{
  window.GP_CLOUD={ready:true,isAdmin,user};
  window.dispatchEvent(new Event('gp-cloud-auth'));
  const toggle=document.getElementById('adminToggle');
  if(toggle)toggle.style.display=isAdmin?'block':'none';
  const admin=document.getElementById('admin');
  if(!isAdmin&&admin)admin.classList.remove('show');
  if(typeof window.renderProfile==='function')window.renderProfile();
 };
 const toLocal=r=>({id:r.ref,uid:r.uid,diamonds:r.diamonds,product:r.product,region:r.region,pay:r.pay_method,payMethod:'',price:r.price_text,vgSpent:0,status:r.status,iso:r.created_at});
 async function pullOrders(){
  if(!user)return;
  const {data,error}=await sb.from('orders').select('ref,uid,diamonds,product,region,pay_method,price_text,status,created_at').order('created_at',{ascending:false}).limit(500);
  if(error)return fail(error);
  if(typeof saveOrders==='function')saveOrders((data||[]).map(toLocal));
  if(typeof render==='function')render();
  if(typeof renderAdmin==='function'&&isAdmin)renderAdmin();
 }
 async function pullSettings(){
  const {data,error}=await sb.from('settings').select('key,value').in('key',['rates','catalog','notice']);
  if(error){fail(error);return;}
  (data||[]).forEach(({key,value})=>{
   if(key==='rates'&&value&&typeof rates!=='undefined'){
    Object.keys(rates).forEach(k=>{if(Number(value[k])>0)rates[k]=Number(value[k]);});
    try{localStorage.setItem(ratesKey,JSON.stringify(rates));}catch(e){}
   }
   if(key==='notice'&&value&&typeof value==='object'){
    try{localStorage.setItem('gp17_notice',JSON.stringify(value));}catch(e){}
    if(window.gp17ApplyNotice)window.gp17ApplyNotice();
   }
   if(key==='catalog'&&Array.isArray(value)&&typeof products!=='undefined'){
    value.forEach((c,i)=>{if(products[i]&&c){if(Number(c.saldo)>0)products[i].saldo=Number(c.saldo);if(Number(c.card)>0)products[i].card=Number(c.card);products[i].active=c.active!==false;}});
    try{localStorage.setItem(catalogKey,JSON.stringify(value));}catch(e){}
   }
  });
  if(typeof update==='function')update();
  try{if(typeof renderPriceEditor==='function')renderPriceEditor();}catch(e){}
 }
 async function pushSettings(){
  if(!isAdmin){toast('No tienes permisos de administrador.');return;}
  const rows=[];
  try{const r=JSON.parse(localStorage.getItem(ratesKey));if(r)rows.push({key:'rates',value:r});}catch(e){}
  try{const c=JSON.parse(localStorage.getItem(catalogKey));if(c)rows.push({key:'catalog',value:c});}catch(e){}
  try{const n=JSON.parse(localStorage.getItem('gp17_notice'));if(n)rows.push({key:'notice',value:n});}catch(e){}
  if(!rows.length)return;
  const {error}=await sb.from('settings').upsert(rows.map(r=>({...r,updated_at:new Date().toISOString()})),{onConflict:'key'});
  if(error)fail(error);else toast('Configuración sincronizada.');
 }
 async function pullStats(){
  const {data,error}=await sb.rpc('live_stats');
  if(error){console.warn('[GP_VEGA] live_stats unavailable:',error.message);return;}
  statsData=data;
  const total=document.getElementById('liveTotal'),today=document.getElementById('liveToday');
  if(total&&data)total.textContent=Number(data.total||0).toLocaleString('es-ES');
  if(today&&data)today.textContent='+'+Number(data.today||0).toLocaleString('es-ES')+' hoy';
 }
 async function onUser(u){
  user=u||null;isAdmin=false;
  if(user){
   const {data,error}=await sb.from('profiles').select('id,name,username,phone,is_admin').eq('id',user.id).maybeSingle();
   if(error)fail(error);
   if(data){
    isAdmin=data.is_admin===true;
    if(typeof prof!=='undefined'){
     Object.assign(prof,{name:data.name||'Invitado',user:data.username||'',phone:data.phone||'',email:user.email||''});
     if(typeof savep==='function')savep();
    }
   }
   await pullOrders();
  }else if(typeof prof!=='undefined'&&typeof savep==='function'){
   Object.assign(prof,{name:'Invitado',user:'',phone:'',email:'',avatarImg:''});savep();
  }
  emitAuth();
 }
 sb.auth.getSession().then(({data,error})=>{if(error)fail(error);onUser(data&&data.session?data.session.user:null);});
 sb.auth.onAuthStateChange((event,session)=>{
  if(['SIGNED_IN','SIGNED_OUT','TOKEN_REFRESHED','USER_UPDATED','INITIAL_SESSION'].includes(event)){
   // Defer profile I/O out of the auth callback to avoid blocking Supabase's auth lock.
   Promise.resolve().then(()=>onUser(session&&session.user?session.user:null));
  }
 });
 const oldSaved=ACT.savedatos;
 if(typeof oldSaved==='function')ACT.savedatos=async()=>{
  oldSaved();
  if(!user)return;
  const {error}=await sb.from('profiles').update({name:prof.name,username:prof.user,phone:prof.phone}).eq('id',user.id);
  if(error)fail(error);
 };
 document.addEventListener('click',e=>{
  if(e.target.closest('#saveRate,#saveCatalog,#liveSave,#g17NoticeSave'))setTimeout(pushSettings,100);
 });
 pullSettings();pullStats();
 setInterval(()=>{if(user)pullOrders();pullStats();},45000);
})();
