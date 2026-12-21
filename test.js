'use strict';
// Automated tests use disposable generated credentials only; never use real vault data.
const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const {encode32,otp,totpStep}=require('./server');
(async()=>{
 const rfc=encode32(Buffer.from('12345678901234567890'));assert.equal(otp(rfc,1,8),'94287082');assert.equal(otp(rfc,Math.floor(1111111109/30),8),'07081804');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'nexus-test-'));const port=String(20000+crypto.randomInt(20000));const base='http://127.0.0.1:'+port;
 const clock=path.join(dir,'clock.cjs'),timeFile=path.join(dir,'time');
 let step=Math.floor(Date.now()/30000);
 async function tick(){await fs.writeFile(timeFile,String(++step*30000+5000))}
 await tick();await fs.writeFile(clock,"Date.now=()=>Number(require('fs').readFileSync("+JSON.stringify(timeFile)+",'utf8'))");
 let server,cookie='',csrf='',recovery=[];const master=crypto.randomBytes(24).toString('base64url'),secret='DUMMY_TOKEN_'+crypto.randomBytes(16).toString('hex');
 async function start(){server=spawn(process.execPath,['--require',clock,path.join(__dirname,'server.js')],{env:{...process.env,VAULT_PORT:port,VAULT_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error('Server timeout')),7000);server.stdout.on('data',d=>{if(d.toString().includes('Nexus Vault:')){clearTimeout(timer);ok()}});server.on('exit',c=>{clearTimeout(timer);no(Error('Server exit '+c))})})}
 async function stop(){if(server&&!server.killed){server.kill();await new Promise(r=>server.once('exit',r))}}
 async function request(url,method='GET',body,expected=200,extra={}){const headers={Origin:base,...(cookie?{Cookie:cookie}:{}),...(csrf?{'X-Vault-CSRF':csrf}:{}),...(body===undefined?{}:{'Content-Type':'application/json'}),...extra};const res=await fetch(base+url,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});const b=await res.json();assert.equal(res.status,expected,JSON.stringify(b));const c=res.headers.get('set-cookie');if(c)cookie=c.split(';')[0];if(b.csrf)csrf=b.csrf;return b}
 try{
 await start(); assert.equal((await request('/api/status')).initialized,false);await request('/api/records','GET',undefined,401);
 await request('/api/setup/begin','POST',{},403,{Origin:'https://evil.example'});const setup=await request('/api/setup/begin','POST',{});const now=step,code=otp(setup.secret,now);assert.equal(totpStep(setup.secret,code,-1,step*30000),now);
 const result=await request('/api/setup/finish','POST',{master,code,enrollment:setup.enrollment});recovery=result.recovery;assert.equal(recovery.length,8);
 assert.equal((await request('/api/status')).unlocked,true);
 await request('/api/records','GET',undefined,401,{'X-Vault-CSRF':'bad'});
 const r=await request('/api/records','POST',{category:'tokens',title:'Dummy GitHub',username:'dummy.example',secret,url:'https://example.test',notes:'dummy note',favorite:false},201);const id=r.record.id;assert.equal(r.record.secret,undefined);
 const list=await request('/api/records');assert.equal(list.records.length,1);assert.equal(list.records[0].secret,undefined);
 assert.equal((await request('/api/records/'+id+'/secret','POST')).secret,secret);
 await request('/api/records/'+id+'/favorite','POST');assert.equal((await request('/api/records')).records[0].favorite,true);
 await request('/api/records/'+id,'PUT',{category:'github',title:'Edited',username:'dummy',secret:'',url:'',notes:'updated',favorite:true});
 assert.equal((await request('/api/records/'+id+'/secret','POST')).secret,secret);
 const raw=await fs.readFile(path.join(dir,'vault.enc.json'),'utf8');for(const check of [master,secret,setup.secret,'Dummy GitHub','Edited','dummy note','updated',recovery[0]])assert(!raw.includes(check),'Plaintext found');
 const backup=await request('/api/security/backup');assert.equal(backup.kdf,'scrypt-131072-8-1');
 await request('/api/lock','POST');csrf='';assert.equal((await request('/api/status')).unlocked,false);await request('/api/records/'+id+'/secret','POST',undefined,401);
 await request('/api/unlock','POST',{master:'wrong',code:recovery[0]},401);await request('/api/unlock','POST',{master,code},401); // Reject replay
 await request('/api/unlock','POST',{master,code:recovery[0]});assert.equal((await request('/api/records')).recoveryLeft,7);
 await stop();await start();cookie='';csrf='';assert.equal((await request('/api/status')).initialized,true);
 await request('/api/unlock','POST',{master,code:recovery[0]},401);await request('/api/unlock','POST',{master,code:recovery[1]});assert.equal((await request('/api/records/'+id+'/secret','POST')).secret,secret);
 const renewal=await request('/api/security/totp/begin','POST',{master,code:recovery[2]});const nextCode=otp(renewal.secret,step);
 const rotated=await request('/api/security/totp/finish','POST',{enrollment:renewal.enrollment,code:nextCode});assert.equal(rotated.recovery.length,8);
 await request('/api/lock','POST');csrf='';await request('/api/unlock','POST',{master,code:recovery[3]},401);await request('/api/unlock','POST',{master,code:rotated.recovery[0]});
 await request('/api/records/'+id,'DELETE');assert.equal((await request('/api/records')).records.length,0);
 const logins={};
 for(const area of ['ventas','cobranzas','compras','almacen','rrhh']){
  await tick();const password=crypto.randomBytes(22).toString('hex');
  const result=await request('/api/admin/password','POST',{area,password,code:otp(renewal.secret,step)});
  logins[area]={password,seed:result.secret};
  const item=await request('/api/records','POST',{category:'email',title:'Private '+area,secret},201,{'X-Vault-Area':area});logins[area].id=item.record.id;
 }
 await stop();await start();cookie='';csrf='';
 for(const [area,data] of Object.entries(logins)){
  await tick();await request('/api/unlock','POST',{area,master:data.password,code:otp(data.seed,step)});
  assert.equal((await request('/api/profile')).role,area);
  assert.deepEqual((await request('/api/records')).records.map(x=>x.title),['Private '+area]);
  await request('/api/admin/password','POST',{},403);await request('/api/security/backup','GET',undefined,403);
  for(const other of ['gerencia',...Object.keys(logins)])if(other!==area)await request('/api/records','GET',undefined,403,{'X-Vault-Area':other});
  if(area!=='ventas')await request('/api/records/'+logins.ventas.id+'/secret','POST',{},404);
  await request('/api/lock','POST');csrf='';
 }
 await tick();await request('/api/unlock','POST',{master,code:otp(renewal.secret,step)});
 await tick();const password=crypto.randomBytes(22).toString('hex');
 await request('/api/admin/password','POST',{area:'ventas',password,code:otp(renewal.secret,step)});
 await request('/api/lock','POST');csrf='';await tick();
 const codeV=otp(logins.ventas.seed,step);
 await request('/api/unlock','POST',{area:'ventas',master:logins.ventas.password,code:codeV},401);
 await request('/api/unlock','POST',{area:'ventas',master:password,code:codeV});
 assert.equal((await request('/api/records/'+logins.ventas.id+'/secret','POST')).secret,secret);
 console.log('PASS: all five departments, access isolation, management, password rotation and preservation.');
 console.log('PASS: RFC TOTP, setup, origin/CSRF, login, anti-replay, CRUD, encrypted persistence, recovery, restart, backup and lock.');
 }finally{await stop();await fs.rm(dir,{recursive:true,force:true})}
})().catch(error=>{console.error(error);process.exit(1)});
