
'use strict';
const paths={logo:'<path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="M7 16 17 6v10M7 8v8"/>',shield:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/>',lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',key:'<circle cx="7.5" cy="15.5" r="4.5"/><path d="m11 12 9-9 2 2-3 3 2 2-2 2-2-2-3 3"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',github:'<path d="M9 19c-4 1-4-2.5-6-3m12 6v-4c0-1 .1-1.6-.7-2.3 2.8-.3 5.7-1.4 5.7-6.1A4.8 4.8 0 0 0 18.7 6c.1-.3.6-1.6-.1-3.5 0 0-1-.3-3.6 1.4a12 12 0 0 0-6 0C6.5 2.2 5.4 2.5 5.4 2.5 4.7 4.4 5.2 5.7 5.3 6A4.8 4.8 0 0 0 4 9.6c0 4.7 2.9 5.8 5.7 6.1-.4.4-.7 1.1-.7 2.3v4"/>',token:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m8 10-2 2 2 2m8-4 2 2-2 2m-3-5-2 6"/>',star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3z"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.2 2.2m8.4 8.4 2.2 2.2m0-12.8-2.2 2.2M7.8 16.2l-2.2 2.2"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',plus:'<path d="M12 5v14M5 12h14"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',eyeoff:'<path d="m3 3 18 18M10.5 5.1A11 11 0 0 1 12 5c6 0 10 7 10 7a14 14 0 0 1-3 3.8M6.5 6.5A16 16 0 0 0 2 12s4 7 10 7a10 10 0 0 0 3.5-.6"/>',copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',chevron:'<path d="m9 18 6-6-6-6"/>',phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 19h4"/>',edit:'<path d="m14 4 6 6M4 20l5-1 12-12-5-5L4 14z"/>',trash:'<path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="m5 12 4 4L19 6"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',refresh:'<path d="M20 7a8.5 8.5 0 0 0-14-2L3 8m0-5v5h5m-4 9a8.5 8.5 0 0 0 14 2l3-3m0 5v-5h-5"/>'};
const ic=n=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+(paths[n]||paths.key)+'</svg>';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>document.querySelector(s);
const cats={nexus:{name:'Claves de Nexus',short:'Nexus',icon:'logo',desc:'Credenciales de aplicaciones y sistemas Nexus.'},email:{name:'Claves de correos',short:'Correos',icon:'mail',desc:'Cuentas de correo y accesos corporativos.'},github:{name:'Claves de GitHub',short:'GitHub',icon:'github',desc:'Usuarios y contraseñas de GitHub.'},tokens:{name:'Tokens de GitHub',short:'Tokens GitHub',icon:'token',desc:'Tokens personales y de automatización.'}};
let csrf=null,records=[],recoveryLeft=0,page='all',query='',selected=null,visibleSecret=null,mobile=false,modal=null,setup=null,initialized=false,screen='',unlocked=false,revealedTimer=null,idleTimer=null,toastTimer=null,requesting=false;
const btn=(text,icon,action,cls='primary')=>'<button type="button" class="btn '+cls+'" data-action="'+action+'">'+ic(icon)+esc(text)+'</button>';
const ib=(icon,action,label,cls='')=>'<button type="button" class="icon-btn '+cls+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" data-action="'+action+'">'+ic(icon)+'</button>';
const brand=()=>'<div class="brand"><div class="vj" aria-hidden="true"></div><div><div class="brand-name">NEXUS</div><div class="brand-sub">Venejugos</div></div></div>';
const wave=()=>'<svg class="wave" viewBox="0 0 1280 54" preserveAspectRatio="none" aria-hidden="true"><path d="M8 34 C280 7 514 55 799 26 S1130 11 1272 22" stroke="white"/><path d="M8 46 C280 19 514 67 799 38 S1130 23 1272 34" stroke="#f22340"/></svg>';
const note=t=>'<div class="note">'+ic('info')+'<span>'+esc(t)+'</span></div>';
const areas={gerencia:'Gerencia',ventas:'Ventas',cobranzas:'Cobranzas',compras:'Compras',almacen:'Almacén',rrhh:'Recursos Humanos'};
let role='gerencia',area='gerencia',enabled=[];
const manager=()=>role==='gerencia';
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2500)}
function err(message){const el=$('.error');if(el){el.textContent=message;el.classList.add('show')}else toast(message)}
function clearError(){const el=$('.error');if(el){el.textContent='';el.classList.remove('show')}}
function lockScreen(content){$('#app').innerHTML='<div class="bluehome"><header class="mast">'+brand()+'<strong>Bóveda de contraseñas</strong></header>'+wave()+'<main class="entry" id="main"><div class="lock-card">'+content+'</div></main></div>'}
let auth,F,sessionToken='',adminData={users:[],events:[]},hasTokens=false,epoch=0,absoluteTimer,challenge=null;
const aviso5 = {
 N500:'Solicitud bloqueada. Abre la dirección oficial del portal y actualiza la página.',
 N501:'Falta conectar el portal a Apps Script. Gerencia debe revisar la dirección de la aplicación.',
 N502:'Google pide iniciar sesión al servidor. Gerencia debe revisar el acceso a la implementación.',
 N503:'Apps Script no devolvió la respuesta esperada. Revisa la versión del puente y la dirección publicada.',
 N504:'Revisa la configuración del proyecto de Firebase en Apps Script.',
 N505:'El servidor no pudo completar la conexión con Apps Script. Vuelve a probar en un minuto.',
 N506:'Demasiadas solicitudes. Espera un minuto antes de volver a intentarlo.',
 N507:'Falta un archivo del portal. Comunícalo a Gerencia.',
 N508:'No se pudieron cargar los módulos de Firebase. Revisa la conexión con los servicios de Google.',
 N509:'Abre el enlace HTTPS oficial en una versión actualizada de Edge o Chrome.',
 N510:'No se pudo contactar con el portal. Comprueba tu conexión e inténtalo de nuevo.'
};
function avisoConexion5(code){
 const id=Object.hasOwn(aviso5,code)?code:'N510';
 return Object.assign(new Error(aviso5[id]+' ('+id+')'),{nexus:id});
}
async function rpc(action,token,query){
 const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),48000);
 let response,data;
 try{
   response=await fetch('/api',{method:'POST',mode:'same-origin',credentials:'omit',
     referrerPolicy:'same-origin',redirect:'error',cache:'no-store',signal:stop.signal,
     headers:{'Content-Type':'application/json;charset=UTF-8'},
     body:JSON.stringify({v:4,action,token,query})});
   data=await response.json();
   if(!response.ok)throw avisoConexion5(data?.code);
   if(!data||data.v!==4||typeof data.ok!=='boolean')throw avisoConexion5('N503');
   if(action==='configuracion'){
     if(!data.ok||!data.value?.projectId||data.value.authDomain!==data.value.projectId+'.firebaseapp.com'||!data.value.apiKey)throw avisoConexion5('N504');
     return data.value
   }
   return data
 }catch(e){
   const msg=e.nexus?e:avisoConexion5('N510');
   if(action==='operar' && ['create','edit','star','delete','setup','grant','setKey','remove'].includes(query?.op))
     throw Error('No se confirmó el cambio. Vuelve a abrir el panel antes de repetirlo. ('+msg.nexus+')');
   throw msg;
 }finally{clearTimeout(timer)}
}
const bytes32=new TextEncoder();
const encode32=b=>btoa(Array.from(b,c=>String.fromCharCode(c)).join(''));
const decode32=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function random32(){return encode32(crypto.getRandomValues(new Uint8Array(32)))}
async function box32(direction,key,scope,value){
 const k=await crypto.subtle.importKey('raw',decode32(key),'AES-GCM',false,[direction]);
 const payload=direction==='encrypt'?bytes32.encode(value):decode32(value);
 const iv=direction==='encrypt'?crypto.getRandomValues(new Uint8Array(12)):payload.slice(0,12);
 const config={name:'AES-GCM',iv,additionalData:bytes32.encode(JSON.stringify(['NEXUS32',...scope])),tagLength:128};
 if(direction==='encrypt'){
   const data=await crypto.subtle.encrypt(config,k,payload);
   return encode32(new Uint8Array([...iv,...new Uint8Array(data)]))
 }
 try{return new TextDecoder().decode(await crypto.subtle.decrypt(config,k,payload.slice(12)))}
 catch{throw Error('La integridad del registro no se pudo verificar. Consulta a TI.')}
}
async function call(op,params={}){
 const gen=epoch,zone=area,initialTicket=ticket33;
 const check=()=>{if(gen!==epoch||zone!==area||initialTicket!==ticket33)throw Error('Sesión o área modificada.')};
 const send=async(method,args)=>{check();const result=await remote32(method,args);check();return result};
 const scope=(row,kind)=>[zone,row.category,row.id,kind];
 if(op==='list'){
   const rows=await send(op,params);
   const result=await Promise.all(rows.map(async row=>{
     const {mk,meta,...rest}=row;
     const {title,username,notes,url,expiry}=JSON.parse(await box32('decrypt',mk,scope(row,'meta'),meta));
     return {...rest,title,username,notes,url,expiry,mk}
   }));
   check();return result
 }
 const row=records.find(r=>r.id===params.id);
 if(op==='read'){
   const {box,sk}=await send(op,{id:row.id,rev:row.rev});
   const clear=await box32('decrypt',sk,scope(row,'secret'),box);
   check();return clear
 }
 if(op!=='create'&&op!=='edit')return send(op,params);
 const {category,title,username,notes,url,expiry,secret}=params.data;
 if(!title.trim()||title.length>100||username.length>240||notes.length>2000||url.length>500||secret.length>16000||
   ((op==='create'||secret.length)&&!secret.trim()))throw Error('Revisa el título, la clave y la longitud de los campos.');
 const fresh=op==='create',id=fresh?crypto.randomUUID():row.id,ref={id,category};
 const mk=fresh?random32():row.mk;
 const meta=await box32('encrypt',mk,scope(ref,'meta'),JSON.stringify({title,username,notes,url,expiry}));
 const data={category,meta,secret:''};
 if(secret){
   const sk=fresh?random32():(await send('read',{id,rev:row.rev})).sk;
   data.secret=await box32('encrypt',sk,scope(ref,'secret'),secret);
   if(fresh)Object.assign(data,{mk,sk});
 }
 return send(op,{id,rev:params.rev||'',data})
}
async function remote32(op,params={}){
 const generation=epoch,result=await rpc('operar',sessionToken,{op,area,ticket:ticket33,...params});
 if(generation!==epoch)throw Error('Sesión finalizada.');
 if(!result.ok){if(result.error.startsWith('Panel bloqueado')&&unlocked)home33();if(/Acceso denegado|autorizar tu cuenta/.test(result.error))logout();throw Error(result.error)}
 return result.value
}
function showLogin(msg=''){
 lockScreen('<div class="kicker">Acceso corporativo</div><h2>Venejugos</h2><p>Usa tu cuenta de NEXUS y el código de Google Authenticator.</p><form id="login"><div class="field"><label for="email">Correo de NEXUS</label><input id="email" type="email" required autocomplete="username" placeholder="Correo autorizado"></div><div class="field"><label for="pass">Contraseña de NEXUS</label><input id="pass" type="password" required autocomplete="current-password"></div><div class="error" role="alert"></div><button type="submit" class="btn primary full">Iniciar sesión</button></form><div class="lock-links"><button class="text-link" data-action="reset">Restablecer mi contraseña</button></div>'+(msg?note(msg):''))
}
function logout(message=''){
 forget33();salts33={};epoch++;sessionToken='';challenge=null;unlocked=false;records=[];adminData={users:[],events:[]};selected=visibleSecret=null;query='';page='all';clearTimeout(idleTimer);clearTimeout(absoluteTimer);clearTimeout(revealedTimer);closeDialog();if(auth)F.signOut(auth).catch(()=>{});showLogin(message)
}
function lock(){logout('Sesión cerrada.')}
function emailValue(){const email=$('#email').value.trim().toLowerCase();if(!/^[^@\s]+@(?:venejugos\.com|gmail\.com)$/.test(email))throw Error('Escribe tu correo autorizado de NEXUS.');return email}
function promptOTP(seed){
 lockScreen('<div class="kicker">Segundo factor</div><h2>Google Authenticator</h2>'+(seed?'<p>Agrega una cuenta de NEXUS basada en tiempo con esta clave privada. No la compartas.</p><div class="setup-code"><span>'+esc(seed)+'</span></div>':'<p>Escribe el código vigente de tu cuenta de Venejugos.</p>')+'<form id="otp-form"><div class="field"><label for="code">Código de seis dígitos</label><input id="code" required pattern="[0-9]{6}" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></div><div class="error" role="alert"></div><button type="submit" class="btn primary full">Verificar</button></form><div class="lock-links"><button data-action="lock" class="text-link">Cancelar</button></div>');
 clearTimeout(idleTimer);idleTimer=setTimeout(lock,180000)
}
async function login(){
 const loginEpoch=epoch;
 const email=emailValue();let credential;
 try{credential=await F.signInWithEmailAndPassword(auth,email,$('#pass').value)}
 catch(e){
  if(loginEpoch!==epoch)return;
  if(e.code==='auth/network-request-failed')throw e;
  if(e.code!=='auth/multi-factor-auth-required')throw Error('No se pudo iniciar sesión. Revisa tu cuenta y contraseña.');
  const resolver=F.getMultiFactorResolver(auth,e),hint=resolver.hints.find(h=>h.factorId==='totp');
  if(!hint)throw Error('Consulta con TI para habilitar TOTP.');
  challenge={resolver,hint};promptOTP();return
 }
 if(loginEpoch!==epoch){await F.signOut(auth);return}
 const user=credential.user;
 if(!user.emailVerified){await F.sendEmailVerification(user);logout('Verifica el enlace recibido por correo y vuelve a entrar.');return}
 const factor=F.multiFactor(user);
 if(factor.enrolledFactors.length)throw Error('Vuelve a iniciar sesión con doble factor.');
 const seed=await F.TotpMultiFactorGenerator.generateSecret(await factor.getSession());
 if(loginEpoch!==epoch)return;
 challenge={factor,seed};promptOTP(seed.secretKey)
}
async function confirmOTP(){
 const ch=challenge,code=$('#code').value,gen=epoch;
 if(ch.seed){await ch.factor.enroll(F.TotpMultiFactorGenerator.assertionForEnrollment(ch.seed,code),'Venejugos');logout('Authenticator configurado. Inicia sesión con un código nuevo.');return}
 const c=await ch.resolver.resolveSignIn(F.TotpMultiFactorGenerator.assertionForSignIn(ch.hint.uid,code));
 const jwt=await c.user.getIdToken();if(gen!==epoch)return;
 sessionToken=jwt;challenge=null;
 const profile=await call('profile');role=area=profile.role;hasTokens=profile.tokens;enabled=Object.keys(areas);unlocked=true;salts33=profile.salts;resetIdle();absoluteTimer=setTimeout(lock,29*60000);home33();if(manager()&&!salts33.gerencia)ask33('security');else if(!manager()&&salts33[role])ask33(role)
}
async function init(){
 try{
  if(!window.isSecureContext || !window.crypto?.subtle || location.protocol!=='https:')throw avisoConexion5('N509');
  const config=await rpc('configuracion');
  const [app,authModule]=await Promise.all([import('https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js')]);
  F=authModule;auth=F.initializeAuth(app.initializeApp(config),{persistence:F.inMemoryPersistence});showLogin()
 }catch(e){
  const id=e.nexus||'N508';
  lockScreen('<div class="kicker">NEXUS · '+esc(id)+'</div><h2>Conexión pendiente</h2><p role="alert">'+esc(aviso5[id])+'</p><button class="btn primary full" id="retry5">Volver a intentar</button>');
  $('#retry5').addEventListener('click',()=>location.reload())
 }
}
let salts33={},ticket33='',gateTimer33,view33='',next33='';
async function derive33(pass,salt){
 const key=await crypto.subtle.importKey('raw',bytes32.encode(pass.normalize('NFC')),'PBKDF2',false,['deriveBits']);
 return encode32(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:decode32(salt),iterations:600000},key,256)));
}
function forget33(){
 clearTimeout(gateTimer33);
 if(ticket33&&sessionToken)rpc('operar',sessionToken,{op:'seal',ticket:ticket33}).catch(()=>{});
 ticket33='';view33='';records=[];adminData={users:[],events:[]};selected=visibleSecret=null;query='';clearTimeout(revealedTimer);
}
function home33(){
 forget33();closeDialog();area=role;page='admin';render();
}
function management(){
 return '<section class="departments">'+Object.entries(areas).filter(([id])=>manager()||id===role).map(([id,name])=>{
 const ready=!!salts33[id];
 return '<article class="panel"><div class="dept-top"><div class="service-icon">'+ic('lock')+'</div><strong>'+(ready?'Bloqueado':'Sin configurar')+'</strong></div><h2>'+esc(name)+'</h2><div class="dept-buttons">'+(ready?btn('Desbloquear','key','open-area:'+id):manager()?btn('Configurar clave','key','permissions'):'<p>Solicita la clave a Gerencia.</p>')+'</div></article>'
 }).join('')+'</section>'
}
function keys33(){
 return '<section class="panel keylist33"><h2>Claves por área</h2><p>Elige una clave diferente para cada departamento. El cambio bloquea los accesos anteriores en la siguiente consulta.</p>'+
 Object.entries(areas).map(([id,name])=>'<div class="record">'+ic('lock')+'<div class="record-info"><b>'+name+(id==='gerencia'?' · Maestra':'')+'</b><br>'+(salts33[id]?'Configurada':'Pendiente')+'</div>'+btn(salts33[id]?'Cambiar clave':'Crear clave','key','set-key:'+id,'secondary')+'</div>').join('')+'</section>'
}
function inputs33(){
 return '<p>Usa al menos 14 caracteres. Guarda una copia segura fuera del portal. El sistema no muestra las claves guardadas.</p>'+field('Nueva clave','pass33','','','password',true)+field('Repetir clave','again33','','','password',true)+'<div class="error" role="alert"></div>'
}
function change33(id){
 modal={type:'keys33',id};
 dialog((salts33[id]?'Cambiar':'Crear')+' clave · '+areas[id],'<form id="set33">'+inputs33()+'<button class="btn primary full">Guardar clave</button></form>');
 $('#pass33').focus()
}
function ask33(target){
 if(!manager()&&target!==role)return;
 home33();next33=target;
 const first=manager()&&!salts33.gerencia,managementView=target==='security';
 const master=managementView||target==='gerencia',name=managementView?'Seguridad de Gerencia':areas[target];
 if(!first&&!managementView&&!salts33[target]){toast('Gerencia debe crear la clave del área.');return}
 modal={type:'gate33'};
 const choice=manager()&&!master?'<label class="choice33"><input type="checkbox" id="master33"> Usar mi clave maestra de Gerencia</label>':'';
 const body=first?inputs33():field(master?'Clave maestra de Gerencia':'Clave de '+name,'pass33','','','password',true)+choice+'<div class="error" role="alert"></div>';
 dialog(first?'Crear clave maestra de Gerencia':'Desbloquear · '+name,'<form id="'+(first?'setup33':'unlock33')+'">'+body+'<button class="btn primary full">'+(first?'Crear clave maestra':'Desbloquear')+'</button></form>');
 $('#pass33').focus()
}
async function submit33(form){
 const gen=epoch,pass=$('#pass33').value,goal=next33;
 if(form!=='unlock33'){
   const id=form==='setup33'?'gerencia':modal.id;
   if(pass!==$('#again33').value)throw Error('Las claves no coinciden.');
   if(pass.trim().length<14||pass.length>128)throw Error('Usa entre 14 y 128 caracteres.');
   const salt=random32(),proof=await derive33(pass,salt);
   if(gen!==epoch||!unlocked)return;
   const profile=await remote32(form==='setup33'?'setup':'setKey',{target:id,salt,proof});
   salts33=profile.salts;closeDialog();
   if(id==='gerencia'){home33();ask33('security')}else render();
   toast('Clave guardada. '+(id==='gerencia'?'Ingresa la nueva clave maestra.':areas[id]+' queda bloqueado.'));return
 }
 const settings=goal==='security',master=settings||goal==='gerencia'||!!$('#master33')?.checked;
 const proof=await derive33(pass,salts33[master?'gerencia':goal]),ticket=random32();
 if(gen!==epoch||!unlocked)return;
 area=settings?'gerencia':goal;
 await remote32('unlock',{master,settings,proof,ticket});
 ticket33=ticket;view33=goal;closeDialog();
 gateTimer33=setTimeout(()=>{if(unlocked&&ticket33===ticket){epoch++;home33();toast('Panel bloqueado por tiempo.')}},595000);
 page=settings?'security':'all';
 try{await refresh()}catch(e){if(unlocked)home33();throw e}
}
function security(){
 const u=adminData.users.map(x=>'<div class="record"><div class="record-info"><b>'+esc(x.email)+'</b><br>'+esc(areas[x.role])+(x.tokens?' · Tokens habilitados':'')+'</div>'+btn('Editar','edit','access:'+x.uid,'secondary')+ib('trash','remove:'+x.uid,'Retirar acceso')+'</div>').join('');
 const events=adminData.events.map(x=>'<div class="record"><div class="record-info">'+esc(new Date(x.time).toLocaleString('es-VE',{timeZone:'America/Caracas'}))+' · '+esc(x.email)+'<br>'+esc(({apertura:'Apertura',intentoFallido:'Intento fallido',cambioClave:'Cambio de clave',read:'Consulta',consulta:'Consulta',star:'Favorito',create:'Creación',delete:'Eliminación',edit:'Edición',grant:'Autorización',remove:'Retiro de acceso'})[x.accion]||x.accion)+' · '+esc(areas[x.area]||"Seguridad")+' · '+esc(x.id)+'</div></div>').join('');
 return '<div class="settings">'+keys33()+'<section class="panel"><h2>Permisos del personal</h2><p>Registra el UID y el correo de una cuenta ya creada en Identity Platform.</p>'+btn('Autorizar usuario','plus','access')+u+'</section><section class="panel"><h2>Últimos 100 eventos</h2>'+events+'</section></div>'
}
function permissionForm(id){
 const user=adminData.users.find(x=>x.uid===id)||{};modal={type:'access'};
 dialog('Permiso individual','<form id="access-form" class="fields">'+field('UID de Identity Platform','uid',user.uid,'', 'text',true)+field('Correo corporativo','account',user.email,'','email',true)+'<div class="field"><label for="dept">Área</label><select id="dept">'+Object.entries(areas).slice(1).map(([key,title])=>'<option value="'+key+'" '+(user.role===key?'selected':'')+'>'+title+'</option>').join('')+'</select></div><label><input id="allow" type="checkbox" '+(user.tokens?'checked':'')+'> Permitir gestionar y copiar tokens de GitHub</label><div class="error" role="alert"></div></form>','<button class="btn primary" form="access-form" type="submit">Guardar permiso</button>');
 if(id)$('#uid').readOnly=true
}
async function refresh(){
 if(page==='security'){adminData=await call('admin')}else if(page!=='admin'){records=await call('list');if(!records.some(x=>x.id===selected))selected=null}
 render()
}
async function api(url,method='GET',data){
 const [, , ,id,sub]=url.split('/'),rev=records.find(x=>x.id===id)?.rev;
 if(sub==='secret')return {secret:await call('read',{id})};
 const op=sub==='favorite'?'star':method==='PUT'?'edit':method==='DELETE'?'delete':'create';
 return {record:await call(op,{id:id||'',rev:rev||'',data:data||{}})}
}
async function navigate(next){
 const prior=page;page=next;selected=null;query='';visibleSecret=null;closeDialog();
 try{await refresh()}catch(e){page=prior;throw e}
}
function resetIdle(){if(!unlocked)return;clearTimeout(idleTimer);idleTimer=setTimeout(lock,15*60*1000)}
function hideSecret(){visibleSecret=null;clearTimeout(revealedTimer);if(unlocked&&$('#details'))$('#details').innerHTML=details()}
function filtered(){return records.filter(r=>(page==='all'||page==='favorites'&&r.favorite||r.category===page)&&(!query||[r.title,r.username,r.category,r.url,r.notes].join(' ').toLowerCase().includes(query.toLowerCase())))}
function pageTitle(){if(page==='admin')return 'Panel gerencial';return page==='all'?'Todas las credenciales':page==='favorites'?'Favoritos':page==='security'?'Seguridad':cats[page]?.name||'Bóveda'}
const count=k=>records.filter(r=>r.category===k).length;
function navItem(p,i,t,n){return '<button type="button" data-nav="'+p+'" class="'+(page===p?'active':'')+'" '+(page===p?'aria-current="page"':'')+'>'+ic(i)+esc(t)+(n===undefined?'':'<span class="nav-count">'+n+'</span>')+'</button>'}
function headNav(){
 const primary=manager()?navItem('all','grid','General')+navItem('admin','shield','Gerencia')+navItem('security','settings','Admin'):'<strong>'+areas[role]+'</strong>';
 return '<header class="mast">'+brand()+'<div class="tools"><nav class="switch">'+primary+'</nav>'+btn('Cerrar sesión','lock','lock','logout')+'</div></header>'+wave()
}
function filters(){
 return '<nav class="pills">'+navItem('all','grid','Todas',records.length)+Object.entries(cats).filter(([k])=>hasTokens||k!=='tokens').map(([k,c])=>navItem(k,c.icon,c.short,count(k))).join('')+navItem('favorites','star','Favoritos',records.filter(r=>r.favorite).length)+'</nav>'
}
function departmentLinks(){
 return '<nav class="pills">'+Object.entries(areas).map(([id,name])=>'<button type="button" class="'+(id===area?'active':'')+'" data-action="open-area:'+id+'">'+(id===area?'':ic('lock'))+name+'</button>').join('')+'</nav>'
}
const svc=r=>'<div class="service-icon '+r.category+'">'+ic(cats[r.category].icon)+'</div>';
function listItems(){const list=filtered();if(!list.length)return '<div class="empty-list">'+ic(query?'search':'key')+'<strong>'+(query?'Sin coincidencias':page==='favorites'?'Aún no tienes favoritos':'Tu categoría está vacía')+'</strong><div>'+(query?'Prueba con otro término.':page==='favorites'?'Marca una credencial con la estrella.':'Agrega tu primera credencial a la bóveda.')+'</div>'+(!query&&page!=='favorites'?btn('Agregar credencial','plus','new','secondary'):'')+'</div>';return list.map(r=>'<div class="record '+(selected===r.id?'selected':'')+'" tabindex="0" role="group" aria-label="'+esc(r.title)+'" data-action="select:'+r.id+'">'+svc(r)+'<div class="record-info"><div class="record-title">'+esc(r.title)+'</div><div class="record-sub">'+esc(r.username||cats[r.category].name)+'</div></div><div class="record-actions">'+ib('star','favorite:'+r.id,r.favorite?'Quitar de favoritos':'Marcar favorito','simple '+(r.favorite?'fav':''))+ib('copy','copy:'+r.id,'Copiar '+(r.category==='tokens'?'token':'contraseña'),'simple')+'</div></div>').join('')}
function valBox(label,value,action,secret=false){return '<div class="detail-field"><label>'+esc(label)+'</label><div class="value-box '+(secret?'secret-value':'')+'"><span>'+esc(value||'—')+'</span>'+(action?ib('copy',action,'Copiar '+label,'simple'):'')+'</div></div>'}
function formatDate(d){return new Intl.DateTimeFormat('es-VE',{day:'numeric',month:'short',year:'numeric',timeZone:'America/Caracas'}).format(new Date(d))}
function details(){const r=records.find(x=>x.id===selected);if(!r)return '<div class="detail-empty"><div class="detail-emblem">'+ic('shield')+'</div><h2>Detalle de credencial</h2><p>Selecciona una credencial para consultar, editar o copiar su clave.</p></div>';const secretName=r.category==='tokens'?'Token de acceso':'Contraseña';return '<div class="detail-head">'+svc(r)+'<div class="record-info"><h2>'+esc(r.title)+'</h2><p>'+esc(cats[r.category].name)+'</p></div>'+ib('star','favorite:'+r.id,r.favorite?'Quitar de favoritos':'Marcar favorito',r.favorite?'fav':'')+'</div><div class="detail-body">'+valBox('Usuario',r.username,r.username?'copy-user:'+r.id:'')+'<div class="detail-field"><label>'+secretName+'</label><div class="value-box secret-value"><span id="secret-display">'+esc(visibleSecret??'••••••••••••••••')+'</span>'+ib(visibleSecret===null?'eye':'eyeoff','reveal:'+r.id,visibleSecret===null?'Mostrar clave':'Ocultar clave','simple')+ib('copy','copy:'+r.id,'Copiar '+secretName,'simple')+'</div></div>'+valBox('Sitio o repositorio',r.url,r.url?'copy-url:'+r.id:'')+valBox('Notas',r.notes,'')+(r.expiry?valBox('Vencimiento',r.expiry+(r.expiry<new Date().toISOString().slice(0,10)?' · Vencida':''),''):'')+'<div class="detail-meta"><div>Creación<span>'+formatDate(r.created)+'</span></div><div>Última edición<span>'+formatDate(r.updated)+'</span></div></div></div><div class="detail-actions">'+btn('Copiar clave','copy','copy:'+r.id)+btn('Editar','edit','edit:'+r.id,'secondary')+(manager()?btn('Eliminar','trash','delete:'+r.id,'danger'):'')+'</div>'}
function render(){
 if(!unlocked)return;
 const admin=page==='admin',settings=page==='security',listing=!admin&&!settings;
 const title=admin?(manager()?'Panel de gerencia':'Acceso de '+areas[role]):settings?'Seguridad de Gerencia':'Contraseñas de '+areas[area];
 const desc=admin?(manager()?'Administra las claves en Seguridad. Cada panel requiere desbloqueo.':'Utiliza la clave de tu área para abrir el panel.'):settings?'Administra permisos individuales y revisa la actividad reciente.':'Sesión de '+areas[role]+' · '+records.length+' credenciales en este panel';
 const tabs=manager()?'<nav class="tabs">'+navItem('admin','grid','Departamentos')+'<button class="'+(listing?'active':'')+'" data-nav="all">Contraseñas</button>'+navItem('security','shield','Seguridad')+'</nav>':'';
 const list='<div class="filterrow"><div class="search-wrap">'+ic('search')+'<input autocomplete="off" type="search" id="search" aria-label="Buscar credenciales" placeholder="Buscar credencial" value="'+esc(query)+'"></div>'+filters()+'</div><div class="vault-workspace"><section class="panel"><div class="panel-head"><h2>'+esc(pageTitle())+'</h2>'+ib('plus','new','Agregar credencial')+'</div><div id="list" class="record-list">'+listItems()+'</div><div id="record-count" class="record-foot">'+filtered().length+' credenciales</div></section><section id="details" class="panel detail-panel '+(selected?'has-selection':'')+'">'+details()+'</section></div>';
 $('#app').innerHTML='<div class="bluehome">'+headNav()+'<main id="main" class="content"><section class="page-head"><div><h1>'+title+'</h1><p>'+desc+'</p></div>'+'<div class="dept-buttons">'+(ticket33?btn('Bloquear panel','lock','seal','secondary'):manager()?btn('Claves por área','key','permissions'):'')+(listing?btn('Nueva credencial','plus','new'):'')+'</div>'+'</section>'+tabs+(admin?management():settings?security():(manager()?departmentLinks():'')+list)+'</main></div>'
}
function refreshList(){if($('#list')){$('#list').innerHTML=listItems();$('#record-count').textContent=filtered().length+' credenciales'}}
function closeDialog(){$('#app').inert=false;modal=null;$('#dialog-root').innerHTML=''}
function dialog(title,body,footer='',closable=true){$('#app').inert=true;$('#dialog-root').innerHTML='<div class="dialog-backdrop" '+(closable?'data-action="backdrop"':'')+'><section class="dialog" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><header class="dialog-header"><h2>'+esc(title)+'</h2>'+(closable?ib('close','close','Cerrar'):'')+'</header><div class="dialog-body">'+body+'</div>'+(footer?'<footer class="dialog-footer">'+footer+'</footer>':'')+'</section></div>';const d=$('.dialog');(d.querySelector('input, button')||d).focus()}
function field(label,id,value='',placeholder='',type='text',required=false){return '<div class="field"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="'+type+'" value="'+esc(value)+'" placeholder="'+esc(placeholder)+'" '+(required?'required':'')+' autocomplete="off"></div>'}
function recordForm(id){const r=records.find(x=>x.id===id);const cat=r?.category||(cats[page]?page:'nexus');modal={type:'record',id};dialog(r?'Editar credencial':'Nueva credencial','<form id="record-form" class="fields" autocomplete="off"><div class="field"><label for="category">Categoría</label><select id="category" '+(r?'disabled':'')+'>'+Object.entries(cats).filter(([k])=>hasTokens||k!=='tokens').map(([k,c])=>'<option value="'+k+'" '+(k===cat?'selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></div>'+field('Nombre','title',r?.title,'Ej. Cuenta corporativa','text',true)+field('Usuario o propietario','username',r?.username,'usuario@empresa.com')+'<div class="field"><label for="credential-secret" id="secret-label">'+(cat==='tokens'?'Token de GitHub':'Contraseña')+'</label><div class="input-wrap"><input id="credential-secret" type="password" '+(r?'':'required')+' placeholder="'+(r?'Dejar en blanco para mantener la clave':'Introduce la clave')+'" maxlength="16384" autocomplete="off">'+ib('eye','toggle-secret-input','Mostrar clave','simple inset-btn')+'</div><div id="generate-row" class="generator-row '+(cat==='tokens'?'hidden':'')+'">'+btn('Generar contraseña','refresh','generate','secondary')+'</div><small>El navegador cifra la credencial antes de guardarla en Firestore.</small></div>'+field('Sitio o repositorio (opcional)','url',r?.url,'https://ejemplo.com')+field('Fecha de vencimiento (opcional)','expiry',r?.expiry,'','date')+'<div class="field"><label for="notes">Notas</label><textarea id="notes" maxlength="2000" placeholder="Información de la cuenta">'+esc(r?.notes||'')+'</textarea></div><div class="error" role="alert"></div></form>',btn('Cancelar','close','close','secondary')+'<button type="submit" form="record-form" class="btn primary">'+ic('check')+' Guardar</button>')}
function deleteDialog(id){const r=records.find(x=>x.id===id);if(!r)return;modal={type:'delete',id};dialog('Eliminar credencial','<p>¿Eliminar <strong>'+esc(r.title)+'</strong> de la bóveda? Esta acción no se puede deshacer desde la interfaz.</p><div class="error" role="alert"></div>',btn('Cancelar','close','close','secondary')+btn('Eliminar','trash','confirm-delete:'+id,'danger'))}
async function copy(t,message='Copiado al portapapeles.'){if(!t)return;try{await navigator.clipboard.writeText(t);toast(message)}catch{toast('El navegador bloqueó la copia. Muestra la clave y cópiala manualmente.');}}
function randomPassword(){const sets=['abcdefghijkmnopqrstuvwxyz','ABCDEFGHJKLMNPQRSTUVWXYZ','23456789','!@#$%&*+-_='];function ri(n){let a=new Uint32Array(1),lim=Math.floor(2**32/n)*n;do{crypto.getRandomValues(a)}while(a[0]>=lim);return a[0]%n}const all=sets.join(''),out=sets.map(s=>s[ri(s.length)]);while(out.length<24)out.push(all[ri(all.length)]);for(let i=out.length-1;i>0;i--){let j=ri(i+1);[out[i],out[j]]=[out[j],out[i]]}return out.join('')}

function safeError(e){if(e.code==='auth/network-request-failed')return 'No se pudo conectar con Firebase. Comprueba tu conexión.';return e.code?'No se completó la verificación. Revisa el código o consulta a TI.':e.message}
document.addEventListener('submit',async e=>{
 e.preventDefault();if(requesting)return;
 const f=e.target;requesting=true;clearError();const b=f.querySelector('button:not([type="button"])')||document.querySelector('[form="'+f.id+'"]');if(b)b.disabled=true;
 try{
 if(['setup33','unlock33','set33'].includes(f.id))await submit33(f.id);else if(f.id==='login')await login();
 else if(f.id==='otp-form')await confirmOTP();
 else if(f.id==='access-form'){
 await call('grant',{uid:$('#uid').value.trim(),email:$('#account').value.trim().toLowerCase(),role:$('#dept').value,tokens:$('#allow').checked});closeDialog();await refresh()
 }
 else if(f.id==='record-form'){const current=records.find(x=>x.id===modal?.id),data={category:$('#category').value,title:$('#title').value,username:$('#username').value,secret:$('#credential-secret').value,url:$('#url').value,expiry:$('#expiry').value,notes:$('#notes').value,favorite:!!current?.favorite};const r=await api(current?'/api/records/'+current.id:'/api/records',current?'PUT':'POST',data);if(page!=='all'&&page!==data.category)page=data.category;selected=r.record.id;query='';visibleSecret=null;closeDialog();await refresh();toast('Credencial cifrada y guardada.')}

 }catch(e){if(f.id==='otp-form'&&!challenge){logout();}err(safeError(e))}finally{requesting=false;if(b)b.disabled=false}
});
document.addEventListener('click',async e=>{
 const t=e.target.closest('[data-action],[data-nav]');if(!t||requesting)return;
 const [a,id]=(t.dataset.action||'').split(':');if(a==='backdrop'&&t!==e.target)return;
 const r=records.find(x=>x.id===id);requesting=true;
 try{
 if(t.dataset.nav){
   const dest=t.dataset.nav;
   if(dest==='admin')home33();
   else if(dest==='security')ask33('security');
   else if(!ticket33||view33==='security')ask33(role);
   else await navigate(dest);
   return
 }
 switch(a){
 case 'permissions':ask33('security');break;
 case 'set-key':change33(id);break;
 case 'seal':home33();break;
 case 'access':permissionForm(id);break;
 case 'remove':if(confirm('¿Retirar el acceso de esta cuenta a NEXUS?')){await call('remove',{uid:id});await refresh()}break;
 case 'generate':{const slot=$('#credential-secret');if(slot){slot.value=randomPassword();slot.type='password';const toggle=$('[data-action="toggle-secret-input"]');if(toggle)toggle.innerHTML=ic('eye');toast('Contraseña generada. Puedes verla con el botón del ojo.')}break}
 case 'reset':{const email=emailValue();await F.sendPasswordResetEmail(auth,email);toast('Si la cuenta existe, revisa tu correo.');break}
 case 'open-area':ask33(id);break;
 case 'toggle-secret-input':{const el=$('#credential-secret');el.type=el.type==='text'?'password':'text';t.innerHTML=ic(el.type==='text'?'eyeoff':'eye');break}
 case 'lock':lock();break;case 'new':recordForm();break;case 'edit':recordForm(id);break;case 'close':case 'backdrop':closeDialog();break;
 case'select':selected=id;visibleSecret=null;clearTimeout(revealedTimer);render();if(window.innerWidth<=690)$('#details').scrollIntoView({block:'start',behavior:'smooth'});break;
 case'copy':if(r){requesting=true;const x=await api('/api/records/'+id+'/secret','POST');if(!unlocked)break;await copy(x.secret,r.category==='tokens'?'Token copiado.':'Contraseña copiada.')}break;
 case'copy-user':if(r)await copy(r.username,'Usuario copiado.');break;case'copy-url':if(r)await copy(r.url,'Referencia copiada.');break;
 case'reveal':if(r){if(visibleSecret!==null){hideSecret();break}requesting=true;const x=await api('/api/records/'+id+'/secret','POST');if(selected===id&&unlocked){visibleSecret=x.secret;$('#details').innerHTML=details();clearTimeout(revealedTimer);revealedTimer=setTimeout(hideSecret,30000)}}break;
 case'favorite':if(r){requesting=true;await api('/api/records/'+id+'/favorite','POST');visibleSecret=null;await refresh()}break;
 case'delete':deleteDialog(id);break;case'confirm-delete':if(r){requesting=true;await api('/api/records/'+id,'DELETE');selected=null;visibleSecret=null;closeDialog();await refresh();toast('Credencial eliminada.')}break;case'generate':if($('#credential-secret')){const el=$('#credential-secret');el.value=randomPassword();el.type='text'}break;
 default:break}
 }catch(e){err(e.message)}finally{requesting=false}});
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;refreshList()}});
document.addEventListener('change',e=>{if(e.target.id==='category'){const token=e.target.value==='tokens';$('#secret-label').textContent=token?'Token de GitHub':'Contraseña';$('#generate-row').classList.toggle('hidden',token)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!requesting){if(modal&&!['department-key','recovery'].includes(modal.type))closeDialog();else if(mobile){mobile=false;render()}}if(e.key==='Enter'&&e.target.matches('.record')){e.preventDefault();e.target.click()}if(e.key==='Tab'&&modal){const list=[...document.querySelectorAll('.dialog button,.dialog input,.dialog select,.dialog textarea')].filter(x=>!x.disabled&&x.offsetParent!==null);if(list.length&&e.shiftKey&&document.activeElement===list[0]){e.preventDefault();list.at(-1).focus()}else if(list.length&&!e.shiftKey&&document.activeElement===list.at(-1)){e.preventDefault();list[0].focus()}}});
for(const event of ['pointerdown','keydown','touchstart'])document.addEventListener(event,resetIdle,{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)hideSecret()});
window.addEventListener('pagehide',()=>{if(unlocked||challenge)logout()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
init();
