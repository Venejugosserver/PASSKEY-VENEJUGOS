// NEXUS 5. La URL de Apps Script se configura en el entorno de ejecución.
// No registrar solicitudes, respuestas, excepciones, claves ni redirecciones.
const CSP = [
  "default-src 'none'",
  "script-src 'self' https://www.gstatic.com/firebasejs/",
  "style-src 'self'",
  "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firebaseinstallations.googleapis.com https://www.gstatic.com",
  "img-src 'self' data:",
  "frame-ancestors 'none'",
  "form-action 'none'",
  "base-uri 'none'",
  "object-src 'none'"
].join('; ');
const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Referrer-Policy': 'same-origin',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Strict-Transport-Security': 'max-age=31536000'
};
function respuesta(body, status, type='application/json; charset=utf-8') {
  return new Response(body,{status,headers:{...headers,'Content-Type':type}});
}
const problema = (status,code) => respuesta(JSON.stringify({v:4,ok:false,code}),status);
const ops = new Set(['profile','seal','setup','unlock','setKey','admin','grant','remove','list','read','create','edit','star','delete']);
const archivos = new Set(['/','/nexus.css','/nexus.js']);
const destino = /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]{30,180}\/exec$/;
async function leerJSON(mensaje,limite) {
  if(!mensaje.body || Number(mensaje.headers.get('Content-Length'))>limite) throw Error();
  const stream=mensaje.body.getReader(), dec=new TextDecoder('utf-8',{fatal:true});
  let texto='',bytes=0;
  try {
    for(;;) {
      const {done,value}=await stream.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>limite)throw Error();
      texto+=dec.decode(value,{stream:true});
    }
    return JSON.parse(texto+dec.decode());
  } catch(e) { await stream.cancel().catch(()=>{}); throw e; }
  finally { stream.releaseLock(); }
}
function consultar(input) {
  if(!input || input.v!==4)return null;
  if(input.action==='configuracion')return {v:4,action:'configuracion'};
  const {token,query}=input;
  if(input.action!=='operar' || typeof token!=='string' || token.length>12000 ||
     !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) || !ops.has(query?.op))return null;
  return {v:4,action:'operar',token,query};
}
async function enviar(url,msg,signal,proyecto) {
  // La segunda petición recupera el resultado. Nunca reenvía el cuerpo, el token ni cabeceras del visitante.
  let r=await fetch(url,{
    method:'POST',redirect:'manual',signal,
    headers:{'Content-Type':'text/plain;charset=UTF-8','Accept':'application/json'},
    body:JSON.stringify(msg)
  });
  if(r.status===302 || r.status===303) {
    const next=new URL(r.headers.get('location')||'/',url);
    if(next.hostname==='accounts.google.com')return problema(502,'N502');
    if(next.origin!=='https://script.googleusercontent.com' || next.username || next.password ||
      next.pathname!=='/macros/echo')return problema(502,'N503');
    r=await fetch(next.href,{method:'GET',redirect:'manual',signal});
  }
  if([401,403].includes(r.status))return problema(502,'N502');
  if(r.status===429)return problema(429,'N506');
  if(r.status!==200 || !/^application\/json(?:;|$)/i.test(r.headers.get('content-type')||''))return problema(502,'N503');
  const data=await leerJSON(r,2*1024*1024);
  if(data?.v!==4 || typeof data.ok!=='boolean')return problema(502,'N503');
  if(msg.action==='configuracion') {
    const cfg=data.value;
    if(!data.ok || cfg?.projectId!==proyecto || cfg?.authDomain!==proyecto+'.firebaseapp.com' ||
        typeof cfg.apiKey!=='string' || !/^[\w-]{25,100}$/.test(cfg.apiKey))return problema(502,'N504');
    return respuesta(JSON.stringify({v:4,ok:true,value:{projectId:proyecto,authDomain:cfg.authDomain,apiKey:cfg.apiKey}}),200);
  }
  if(!data.ok && typeof data.error!=='string')return problema(502,'N503');
  return respuesta(JSON.stringify(data.ok?{v:4,ok:true,value:data.value}:{v:4,ok:false,error:data.error.slice(0,240)}),200);
}
async function procesar(req,env) {
  const url=new URL(req.url);
  if(url.protocol!=='https:')return problema(403,'N500');
  if(url.search)return problema(400,'N500');
  if(archivos.has(url.pathname) && ['GET','HEAD'].includes(req.method)) {
    const r=await env.ASSETS.fetch(new Request(url.href,{method:req.method}));
    if(r.status!==200)return problema(503,'N507');
    return respuesta(r.body,200,r.headers.get('content-type')||'application/octet-stream');
  }
  if(url.pathname!=='/api')return problema(404,'N500');
  if(req.method!=='POST')return problema(405,'N500');
  if(req.headers.get('Origin')!==url.origin ||
    (req.headers.has('Sec-Fetch-Site') && req.headers.get('Sec-Fetch-Site')!=='same-origin') ||
    !/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))return problema(403,'N500');
  let config;
  try { config=JSON.parse(env.NEXUS_CONFIG); }
  catch { return problema(503,'N501'); }
  const endpoint=config?.url, proyecto=config?.projectId;
  if(typeof endpoint!=='string' || !destino.test(endpoint) || typeof proyecto!=='string' ||
      !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(proyecto))return problema(503,'N501');
  const ip=req.headers.get('CF-Connecting-IP') || 'sin-ip';
  const cuota=await env.PETICIONES.limit({key:ip});
  if(!cuota.success)return problema(429,'N506');
  let msg;
  try { msg=consultar(await leerJSON(req,160000)); }
  catch {return problema(400,'N500');}
  if(!msg)return problema(400,'N500');
  const ac=new AbortController(), timer=setTimeout(()=>ac.abort(),42000);
  try {return await enviar(endpoint,msg,ac.signal,proyecto);}
  finally {clearTimeout(timer);}
}
export default {
  async fetch(req,env) {
    try{return await procesar(req,env);}
    catch{return problema(502,'N505');}
  }
};
