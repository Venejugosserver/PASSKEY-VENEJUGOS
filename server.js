'use strict';
// Local single-owner vault. No network dependencies, telemetry or external APIs.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const {promisify} = require('node:util');
const scrypt = promisify(crypto.scrypt);
const PORT = Number(process.env.VAULT_PORT || 8787);
const HOST = '127.0.0.1';
const ORIGIN = 'http://' + HOST + ':' + PORT;
const DATA = process.env.VAULT_DATA_DIR || path.join(__dirname,'data');
const FILE = path.join(DATA,'vault.enc.json');
const PUBLIC = path.join(__dirname,'public');
const KDF = {N:131072,r:8,p:1,maxmem:256*1024*1024};
const AAD = Buffer.from('NEXUS-VAULT-LOCAL/v1','utf8');
const IDLE = 15*60*1000, ABSOLUTE = 8*60*60*1000;
const CATEGORIES = ['nexus','email','github','tokens'];
const ALPHABET='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
let encrypted = null, setting = null, attempt = {count:0, since:0};
let session = null, busy=false;
const fail=(status,message)=>Object.assign(new Error(message),{status});
const random = (n=32)=>crypto.randomBytes(n).toString('base64url');
function encode32(buf){let n=0,v=0,s='';for(const b of buf){v=(v<<8)|b;n+=8;while(n>=5){s+=ALPHABET[(v>>>(n-5))&31];n-=5}}if(n)s+=ALPHABET[(v<<(5-n))&31];return s}
function decode32(s){let n=0,v=0,out=[];for(const c of s){const i=ALPHABET.indexOf(c);if(i<0)throw Error('Invalid base32');v=(v<<5)|i;n+=5;if(n>=8){out.push((v>>>(n-8))&255);n-=8}}return Buffer.from(out)}
function otp(secret,step,digits=6){const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(step));const hash=crypto.createHmac('sha1',decode32(secret)).update(counter).digest();const p=hash[hash.length-1]&15;return String((hash.readUInt32BE(p)&0x7fffffff)%10**digits).padStart(digits,'0')}
function eq(a,b){const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y)}
function totpStep(secret,code,last=-1,now=Date.now()){if(!/^\d{6}$/.test(code))return null;const t=Math.floor(now/30000);for(const d of [0,-1,1])if(t+d>last&&eq(otp(secret,t+d),code))return t+d;return null}
async function derive(master,salt){return scrypt(master,salt,32,KDF)}
function seal(key,salt,vault){const iv=crypto.randomBytes(12);const c=crypto.createCipheriv('aes-256-gcm',key,iv);c.setAAD(AAD);const ciphertext=Buffer.concat([c.update(JSON.stringify(vault),'utf8'),c.final()]);return {v:1,kdf:'scrypt-131072-8-1',salt:salt.toString('base64'),iv:iv.toString('base64'),tag:c.getAuthTag().toString('base64'),data:ciphertext.toString('base64')}}
function open(key,blob){if(blob.v!==1||blob.kdf!=='scrypt-131072-8-1')throw Error('Unsupported vault');const d=crypto.createDecipheriv('aes-256-gcm',key,Buffer.from(blob.iv,'base64'));d.setAAD(AAD);d.setAuthTag(Buffer.from(blob.tag,'base64'));return JSON.parse(Buffer.concat([d.update(Buffer.from(blob.data,'base64')),d.final()]).toString('utf8'))}
const areas=['ventas','cobranzas','compras','almacen','rrhh'];
async function save(key,salt,vault){return writeVault({...seal(key,salt,vault),areas:encrypted?.areas||{}})}
async function writeVault(value){const tmp=FILE+'.'+random(6)+'.tmp';try{const fd=await fs.open(tmp,'wx',0o600);try{await fd.writeFile(JSON.stringify(value));await fd.sync()}finally{await fd.close()}await fs.rename(tmp,FILE);encrypted=value}finally{await fs.unlink(tmp).catch(()=>{})}}
function invalidate(){if(session){session.key.fill(0);session=null}}
function createSession(key,salt,vault){invalidate();const now=Date.now();session={id:random(),csrf:random(),key,salt,vault,start:now,touched:now};return session}
function cookie(req){const match=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('nexus_session='));return match?match.slice('nexus_session='.length):''}
function active(req,touch=true){if(!session)return null;const now=Date.now();if(now-session.touched>IDLE||now-session.start>ABSOLUTE){invalidate();return null}if(!eq(cookie(req),session.id))return null;if(touch)session.touched=now;return session}
function checkAttempt(){const now=Date.now();if(now-attempt.since>60*1000)attempt={count:0,since:now};if(attempt.count>=5)throw fail(429,'Demasiados intentos. Espera un minuto.');attempt.count++}
function resetAttempt(){attempt={count:0,since:Date.now()}}
const recoveryHash=c=>crypto.createHash('sha256').update(c.toUpperCase().replace(/\s/g,'')).digest('hex');
function recoveryCodes(){return Array.from({length:8},()=>{const h=crypto.randomBytes(10).toString('hex').toUpperCase();return h.match(/.{1,5}/g).join('-')})}
function validateMaster(p){if(typeof p!=='string'||p.length<16||p.length>256)throw fail(400,'La frase maestra debe tener entre 16 y 256 caracteres. Usa una nueva, larga y única.')}
function str(s,max=300,required=false){if(typeof s!=='string'||s.length>max||(required&&!s.trim()))throw fail(400,'Revisa los campos de la credencial.');return s}
function validateRecord(b){if(!CATEGORIES.includes(b.category))throw fail(400,'Categoría inválida.');return {category:b.category,title:str(b.title,120,true).trim(),username:str(b.username||'',240),secret:str(b.secret,16384,true),url:str(b.url||'',500),notes:str(b.notes||'',2000),favorite:!!b.favorite}}
function meta(r){const {secret,...data}=r;return data}
function headers(res){res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cross-Origin-Resource-Policy','same-origin');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()')}
function json(res,obj,status=200,extra={}){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8',...extra});res.end(JSON.stringify(obj))}
function setCookie(s){return 'nexus_session='+s.id+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800'}
const expireCookie='nexus_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0';
async function body(req){if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw fail(415,'Formato no válido.');let n=0,chunks=[];for await(const chunk of req){n+=chunk.length;if(n>128*1024)throw fail(413,'Solicitud demasiado grande.');chunks.push(chunk)}try{const b=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!b||typeof b!=='object'||Array.isArray(b))throw Error();return b}catch{throw fail(400,'Solicitud inválida.')}}
async function persist(s,newVault){if(!s.area||s.area==='gerencia')await save(s.key,s.salt,newVault);
 else await writeVault({...encrypted,areas:{...encrypted.areas,[s.area]:seal(s.key,s.salt,newVault)}});s.vault=newVault}
async function api(req,res,url){const m=req.method,p=url.pathname;
 if(m!=='GET'&&req.headers.origin!==ORIGIN)throw fail(403,'Origen no autorizado.');
 if(req.headers['sec-fetch-site']&& !['same-origin','none'].includes(req.headers['sec-fetch-site']))throw fail(403,'Origen no autorizado.');
 if(p==='/api/status'&&m==='GET'){const s=active(req,false);return json(res,{initialized:!!encrypted,unlocked:!!s})}
 if(p==='/api/setup/begin'&&m==='POST'){
  if(encrypted)throw fail(409,'La bóveda ya está configurada.');
  if(!setting||Date.now()>setting.expires)setting={id:random(),secret:encode32(crypto.randomBytes(20)),expires:Date.now()+10*60*1000};
  return json(res,{enrollment:setting.id,secret:setting.secret})
 }
 if(p==='/api/setup/finish'&&m==='POST'){
  if(encrypted)throw fail(409,'La bóveda ya está configurada.');const b=await body(req);
  if(!setting||Date.now()>setting.expires||!eq(b.enrollment,setting.id))throw fail(400,'La configuración expiró. Vuelve a iniciarla.');
  validateMaster(b.master);checkAttempt();const step=totpStep(setting.secret,String(b.code||''));if(step===null)throw fail(401,'Código de verificación incorrecto.');
  const codes=recoveryCodes(),salt=crypto.randomBytes(16),key=await derive(b.master,salt);const vault={records:[],totp:setting.secret,lastStep:step,recovery:codes.map(recoveryHash),created:new Date().toISOString()};
  try{await save(key,salt,vault)}catch(e){key.fill(0);throw e}setting=null;resetAttempt();const s=createSession(key,salt,vault);return json(res,{csrf:s.csrf,recovery:codes},200,{'Set-Cookie':setCookie(s)})
 }
 if(p==='/api/unlock'&&m==='POST'){
  if(!encrypted)throw fail(409,'Primero configura la bóveda.');const b=await body(req);checkAttempt();if(typeof b.master!=='string'||b.master.length>256||typeof b.code!=='string'||b.code.length>50)throw fail(401,'Credenciales incorrectas.');
  const area=b.area??'gerencia';
  if(area!=='gerencia'&&!areas.includes(area))throw fail(400,'Área inválida.');
  const blob=area==='gerencia'?encrypted:encrypted.areas?.[area];
  if(!blob)throw fail(401,'Área sin configurar o credenciales incorrectas.');
  const salt=Buffer.from(blob.salt,'base64'),key=await derive(b.master,salt);let v;
  try{v=open(key,blob);if((v.area??"gerencia")!==area)throw Error()}catch{key.fill(0);throw fail(401,'Contraseña o código incorrecto.')}
  const step=totpStep(v.totp,b.code,v.lastStep);const h=recoveryHash(b.code),idx=v.recovery.findIndex(x=>eq(x,h));
  if(step===null&&idx<0){key.fill(0);throw fail(401,'Contraseña o código incorrecto. Usa un código nuevo.')}
  if(idx>=0)v.recovery.splice(idx,1);else v.lastStep=step;
  try{await persist({key,salt,area},v)}catch(e){key.fill(0);throw e}resetAttempt();const s=createSession(key,salt,v);s.area=area;return json(res,{csrf:s.csrf,recoveryUsed:idx>=0},200,{'Set-Cookie':setCookie(s)})
 }
 let s=active(req);if(!s)throw fail(401,'La bóveda está bloqueada.');
 if(!eq(req.headers['x-vault-csrf']||'',s.csrf))throw fail(401,'Sesión no válida.');
 if(p==='/api/lock'&&m==='POST'){invalidate();return json(res,{ok:true},200,{'Set-Cookie':expireCookie})}
 const role=s.area||'gerencia',manager=role==='gerencia';
 if(p==='/api/profile'&&m==='GET')return json(res,{role,enabled:manager?areas.filter(a=>!!s.vault.keys?.[a]):[role]});
 if(!manager && (p.startsWith('/api/security/')||p.startsWith('/api/admin/')))throw fail(403,'Solo Gerencia.');
 if(p==='/api/admin/password'&&m==='POST'){
  const b=await body(req),area=b.area;
  if(!areas.includes(area))throw fail(400,'Área inválida.');
  validateMaster(b.password);
  checkAttempt();
  const step=totpStep(s.vault.totp,String(b.code||''),s.vault.lastStep);
  if(step===null)throw fail(400,'Usa un código nuevo de Gerencia.');
  const keys={...s.vault.keys};
  for(const [name,blob] of [['gerencia',encrypted],...Object.entries(encrypted.areas||{})]){
   const candidate=await derive(b.password,Buffer.from(blob.salt,'base64'));
   const same=crypto.timingSafeEqual(candidate,name==='gerencia'?s.key:Buffer.from(keys[name],'base64'));candidate.fill(0);
   if(same)throw fail(400,'Elige una contraseña distinta de todas las actuales.');
  }
  const old=keys[area]?open(Buffer.from(keys[area],'base64'),encrypted.areas[area]):null;
  if(old&&old.area!==area)throw fail(409,'Área inconsistente.');
  const rotate=!old||b.rotate===true;
  const v=rotate?{area,records:old?.records||[],totp:encode32(crypto.randomBytes(20)),lastStep:-1,recovery:[],created:old?.created||new Date().toISOString()}:old;
  const salt=crypto.randomBytes(16),k=await derive(b.password,salt);
  keys[area]=k.toString('base64');
  const next={...s.vault,keys,lastStep:step};
  await writeVault({...seal(s.key,s.salt,next),areas:{...encrypted.areas,[area]:seal(k,salt,v)}});
  k.fill(0);s.vault=next;resetAttempt();
  return json(res,{secret:rotate?v.totp:null});
 }
 if(p.startsWith('/api/records')){
  const area=req.headers['x-vault-area']??role;
  if(area!==role){
   if(!manager||!areas.includes(area)||!s.vault.keys?.[area])throw fail(403,'Acceso no autorizado.');
   const key=Buffer.from(s.vault.keys[area],'base64'),blob=encrypted.areas[area],vault=open(key,blob);
   if(vault.area!==area)throw fail(409,'Área inconsistente.');
   s={area,key,vault,salt:Buffer.from(blob.salt,'base64')};
  }
 }
 if(p==='/api/records'&&m==='GET')return json(res,{records:s.vault.records.map(meta),recoveryLeft:s.vault.recovery.length});
 if(p==='/api/records'&&m==='POST'){const r={...validateRecord(await body(req)),id:crypto.randomUUID(),created:new Date().toISOString(),updated:new Date().toISOString()};await persist(s,{...s.vault,records:[r,...s.vault.records]});return json(res,{record:meta(r)},201)}
 if(p==='/api/security/totp/begin'&&m==='POST'){
  const b=await body(req);checkAttempt();if(typeof b.master!=='string'||b.master.length>256||typeof b.code!=='string'||b.code.length>50)throw fail(401,'Verificación incorrecta.');
  const k=await derive(b.master,s.salt);const match=crypto.timingSafeEqual(k,s.key);k.fill(0);if(!match)throw fail(401,'Verificación incorrecta.');
  const step=totpStep(s.vault.totp,b.code,s.vault.lastStep),idx=s.vault.recovery.findIndex(x=>eq(x,recoveryHash(b.code)));
  if(step===null&&idx<0)throw fail(401,'Usa un código nuevo o un código de recuperación sin utilizar.');
  const next={...s.vault,recovery:[...s.vault.recovery]};if(idx>=0)next.recovery.splice(idx,1);else next.lastStep=step;await persist(s,next);
  s.enroll={id:random(),secret:encode32(crypto.randomBytes(20)),expires:Date.now()+10*60*1000};resetAttempt();return json(res,{enrollment:s.enroll.id,secret:s.enroll.secret})
 }
 if(p==='/api/security/totp/finish'&&m==='POST'){
  const b=await body(req);if(!s.enroll||Date.now()>s.enroll.expires||!eq(b.enrollment,s.enroll.id))throw fail(400,'La configuración expiró. Vuelve a iniciarla.');
  checkAttempt();const step=totpStep(s.enroll.secret,String(b.code||''));if(step===null)throw fail(401,'Código nuevo incorrecto.');
  const codes=recoveryCodes();await persist(s,{...s.vault,totp:s.enroll.secret,lastStep:step,recovery:codes.map(recoveryHash)});s.enroll=null;resetAttempt();return json(res,{recovery:codes})
 }
 if(p==='/api/security/recovery'&&m==='POST'){
  const b=await body(req);checkAttempt();const step=totpStep(s.vault.totp,String(b.code||''),s.vault.lastStep);if(step===null)throw fail(401,'Usa un código nuevo de Authenticator.');const codes=recoveryCodes();await persist(s,{...s.vault,lastStep:step,recovery:codes.map(recoveryHash)});resetAttempt();return json(res,{recovery:codes})
 }
 if(p==='/api/security/backup'&&m==='GET'){res.writeHead(200,{'Content-Type':'application/json','Content-Disposition':'attachment; filename="nexus-vault-backup.enc.json"'});return res.end(JSON.stringify(encrypted))}
 const match=p.match(/^\/api\/records\/([a-f0-9-]{36})(\/secret|\/favorite)?$/);
 if(match){const [,id,sub]=match;const r=s.vault.records.find(x=>x.id===id);if(!r)throw fail(404,'Credencial no encontrada.');
  if(sub==='/secret'&&m==='POST')return json(res,{secret:r.secret});
  if(sub==='/favorite'&&m==='POST'){const updated={...r,favorite:!r.favorite};await persist(s,{...s.vault,records:s.vault.records.map(x=>x.id===id?updated:x)});return json(res,{record:meta(updated)})}
  if(!sub&&m==='PUT'){const b=await body(req);const updated={...r,...validateRecord({...b,secret:b.secret||r.secret}),id,created:r.created,updated:new Date().toISOString()};await persist(s,{...s.vault,records:s.vault.records.map(x=>x.id===id?updated:x)});return json(res,{record:meta(updated)})}
  if(!sub&&m==='DELETE'){await persist(s,{...s.vault,records:s.vault.records.filter(x=>x.id!==id)});return json(res,{ok:true})}
 }
 throw fail(404,'Ruta no encontrada.')
}
const STATIC={'/nexus.webp':'nexus.webp','/':'index.html','/index.html':'index.html','/style.css':'style.css','/app.js':'app.js','/favicon.svg':'favicon.svg'};
const TYPES={'.webp':'image/webp','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml'};
async function handler(req,res){headers(res);try{
 if(req.headers.host!==HOST+':'+PORT)throw fail(403,'Host no autorizado. Abre '+ORIGIN);
 const url=new URL(req.url,ORIGIN);
 if(url.pathname.startsWith('/api/')){
  if(busy)throw fail(503,'La bóveda está procesando otra solicitud. Reintenta.');
  busy=true;try{await api(req,res,url)}finally{busy=false}
 }else{if(req.method!=='GET'||!STATIC[url.pathname])throw fail(404,'No encontrado.');const f=STATIC[url.pathname];const bytes=await fs.readFile(path.join(PUBLIC,f));res.writeHead(200,{'Content-Type':TYPES[path.extname(f)]});res.end(bytes)}
 }catch(e){if(!res.headersSent)json(res,{error:e.status?e.message:'No se pudo completar la operación.'},e.status||500);else res.end()}
}
async function start(){if(!Number.isInteger(PORT)||PORT<1024||PORT>65535)throw Error('Puerto no válido');await fs.mkdir(DATA,{recursive:true,mode:0o700});
 try{const b=await fs.readFile(FILE,'utf8');encrypted=JSON.parse(b);if(encrypted.v!==1||encrypted.kdf!=='scrypt-131072-8-1'||typeof encrypted.data!=='string')throw Error('Archivo cifrado inválido')}catch(e){if(e.code!=='ENOENT')throw e}
 const server=http.createServer(handler);server.requestTimeout=15000;server.headersTimeout=10000;server.listen(PORT,HOST,()=>console.log('Nexus Vault: '+ORIGIN));server.on('error',()=>{console.error('No se pudo abrir el puerto local.');process.exitCode=1});
 setInterval(()=>{if(!busy&&session&&(Date.now()-session.touched>IDLE||Date.now()-session.start>ABSOLUTE))invalidate()},10000).unref();
 process.on('SIGINT',()=>{invalidate();server.close(()=>process.exit(0))});process.on('SIGTERM',()=>{invalidate();server.close(()=>process.exit(0))});
}
if(require.main===module)start().catch(()=>{console.error('No se pudo iniciar Nexus Vault. Verifica el archivo cifrado y los permisos.');process.exit(1)});
module.exports={encode32,decode32,otp,totpStep,seal,open};
