import http from 'node:http';
import https from 'node:https';
import {readFile} from 'node:fs/promises';
import path from 'node:path';

// Fixed backend destination. Submitted URLs are never used as proxy destinations.
export function createTeamServer({root=path.resolve('dist-team'),backend='http://127.0.0.1:8080'}={}){
 const destination=new URL(backend);
 if(!['http:','https:'].includes(destination.protocol))throw new Error('Invalid backend protocol');
 const allowedGet=new Set(['/api/tests','/api/health','/api/config','/api/statistics','/api/campaigns','/api/alerts']);
 const allowedPost=new Set(['/api/prepare/email','/api/tests/examples','/api/tests/evaluate','/api/tests/delete','/api/prepare/image','/api/analyze/text','/api/analyze/url','/api/analyze/phone','/api/analyze/image','/api/reports']);
 const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.ttf':'font/ttf','.png':'image/png','.json':'application/json'};
 function error(res,status,code){if(!res.headersSent)res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify({code}));}
 return http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');
  try{
   const url=new URL(req.url,'http://localhost');
   if(url.pathname.startsWith('/api/')){
    if(!(req.method==='GET'&&allowedGet.has(url.pathname))&&!(req.method==='POST'&&allowedPost.has(url.pathname))){error(res,404,'NOT_FOUND');return;}
    if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host){error(res,403,'ORIGIN_NOT_ALLOWED');return;}
    if(Number(req.headers['content-length']||0)>9*1024*1024){error(res,413,'IMAGE_TOO_LARGE');return;}
    const target=new URL(url.pathname+url.search,destination);
    const headers={accept:'application/json'};
    for(const key of ['content-type','content-length','x-team-token'])if(req.headers[key])headers[key]=req.headers[key];
    const upstream=(destination.protocol==='https:'?https:http).request(target,{method:req.method,headers,timeout:100000},reply=>{
     res.writeHead(reply.statusCode||502,{'Content-Type':reply.headers['content-type']||'application/json','Cache-Control':'no-store'});
     reply.on('error',()=>res.destroy());reply.pipe(res);
    });
    let bytes=0;
    req.on('data',chunk=>{bytes+=chunk.length;if(bytes>9*1024*1024){error(res,413,'IMAGE_TOO_LARGE');upstream.destroy();req.unpipe(upstream);req.resume();}});
    req.on('aborted',()=>upstream.destroy());
    res.on('close',()=>{if(!res.writableFinished)upstream.destroy();});
    upstream.on('timeout',()=>upstream.destroy());
    upstream.on('error',()=>{if(!res.writableEnded)error(res,502,'BACKEND_UNREACHABLE');});
    req.pipe(upstream);return;
   }
   if(req.method!=='GET'&&req.method!=='HEAD'){error(res,405,'METHOD_NOT_ALLOWED');return;}
   const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
   if(!file.startsWith(root+path.sep)){error(res,403,'NOT_FOUND');return;}
   const data=await readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(req.method==='HEAD'?undefined:data);
  }catch{error(res,404,'NOT_FOUND');}
 });
}
