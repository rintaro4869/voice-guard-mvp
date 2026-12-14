// Node 24, --expose-gc. Exercise real Fetch and Web Stream objects with a deterministic byte source.
import {strict as assert} from 'node:assert';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
const {range}=await import(pathToFileURL(resolve(process.argv[2], 'performance/fixture.mjs')));
const mode=process.argv[3]||'baseline';
function response(length,chunk=16384,offset=0){
  const m={read:0,pulls:0,cancellations:0};
  const body=new ReadableStream({
    pull(c){
      if(m.read===length){c.close();return;}
      const n=Math.min(length-m.read,chunk);
      const data=new Uint8Array(n);
      for(let i=0;i<n;i++)data[i]=(offset+m.read+i)%251;
      c.enqueue(data);
      m.read+=n; m.pulls++;
    },
    cancel(){m.cancellations++;}
  }, {highWaterMark:0});
  return {m, original:new Response(body,{headers:{'Content-Type':'audio/mpeg','Content-Length':String(length)}})};
}
const request=spec=>({headers:new Headers({Range:'bytes='+spec})});
const digest=createHash('sha256');
async function check(length,from,to,chunk,tag,suffix=false){
  const {m,original}=response(length,chunk,tag);
  const spec=suffix?'-'+(length-from):from+'-'+(to===null?'':to);
  const result=await range(request(spec),original);
  const end=Math.min(length-1,to??(length-1));
  const expected=Math.max(0,end-from+1);
  assert.equal(result.status,expected?206:416);
  assert.equal(result.headers.get('content-length'),String(expected));
  assert.equal(result.headers.get('content-range'),'bytes '+(expected?from+'-'+end:'*')+'/'+length);
  assert.equal(result.headers.get('accept-ranges'),'bytes');
  const bytes=new Uint8Array(await result.arrayBuffer());
  assert.equal(bytes.byteLength,expected);
  for(let i=0;i<bytes.length;i++)if(bytes[i]!==(i+from+tag)%251)throw Error('Byte mismatch');
  digest.update(spec+':'+result.status+':'+length+',');
  digest.update(bytes);
  return m;
}
function quantile(numbers,p){return [...numbers].sort((a,b)=>a-b)[Math.ceil(p*numbers.length)-1];}
if(mode==='edges'){
 let requests=0;
 for(const size of [2,29968,65535,65536,65537,128*1024,2**20+7]){
   for(const chunk of [1021,8192,64000]){
    const mid=Math.floor(size/2);
    for(const [a,b,suffix]of [[0,1],[0,null],[0,4095],[0,4096],[mid,mid+1],[mid,mid+4095],
    [size-1,size+100],[size,size+1],[size-1,null,true],[size+20,null],[17,16]]){
     await check(size,a,b,chunk,requests++,suffix);
    }
   }
 }
 const malformed=['x','-','0-2,6-7','invalid','1.1-4'];
 for(const item of malformed){
   const {original}=response(100000);
   const passed=await range(request(item),original);
   assert.equal(passed,original);
   assert.equal(passed.bodyUsed,false);await passed.body.cancel();requests++;
 }
 console.log(JSON.stringify({requests,hash:digest.digest('hex')}));
} else {
 const cases=mode==='long'?[['tail',2097152,2097152-3000,2097151,8,10],['seek',2097152,8192,65535,8,10]]:
   [['probe',29968,0,1,1,60],['full',29968,0,null,1,42],['largeProbe',2097152,0,1,1,48],
    ['seek',2097152,65536,69631,1,17],['middle',2097152,1048576,1077247,1,13],
    ['parallel',2097152,32768,36863,8,6],['sleeping',2097152,2097151,null,1,11]];
 const out={};
 for(const [key,n,a,b,clients,batches]of cases) {
   global.gc();
   const heap=[],ms=[],read=[],cancel=[];
   for(let j=0;j<batches;j++){
    const t=performance.now();
    const metrics=await Promise.all(Array.from({length:clients},(_,k)=>check(n,a,b,16384,k)));
    ms.push(performance.now()-t);
    read.push(metrics.reduce((s,v)=>s+v.read,0));
    cancel.push(metrics.reduce((s,v)=>s+v.cancellations,0));
    heap.push(process.memoryUsage().arrayBuffers);
   }
   global.gc();
   out[key]={size:n,clients,batches,p50:quantile(ms,.5),p95:quantile(ms,.95),
     bytes:Math.max(...read),cancels:Math.min(...cancel),max_array_bytes:Math.max(...heap),
     after_gc:process.memoryUsage().arrayBuffers};
 }
 console.log(JSON.stringify({hash:digest.digest('hex'),cases:out,rss:process.resourceUsage().maxRSS*1024}));
}
