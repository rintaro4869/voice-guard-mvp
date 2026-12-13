import {performance} from "node:perf_hooks";
import {strict as assert} from "node:assert";
import {fixture,range} from "./fixture.mjs";
const result={node:process.version};
const ui=fixture();
ui.select();
const start=performance.now();
for(let i=0;i<10000;i++)ui.scroll(i%1001);
result.preset_scroll={sources:ui.sources.length,layout_reads:ui.layout(),ms:+(performance.now()-start).toFixed(4)};
async function run(size,header,loops) {
  const bytes=new Uint8Array(size).fill(3);
  const req=new Request("https://example.org/a.mp3",{headers:{Range:header}});
  const samples=[];
  let peak=0;
  global.gc?.();
  const cpu0=process.cpuUsage();
  for(let i=0;i<loops+1;i++){
    const original=new Response(bytes,{headers:{"Content-Type":"audio/mpeg","Content-Length":String(size)}});
    const start=performance.now();
    const response=await range(req,original);
    const data=await response.arrayBuffer();
    if(i) samples.push(performance.now()-start);
    peak=Math.max(peak,process.memoryUsage().arrayBuffers);
    assert.equal(data.byteLength,header==="bytes=0-"?size:2);
    assert.equal(response.status,206);
  }
  const cpu=process.cpuUsage(cpu0);
  return {median_ms:+samples.sort((a,b)=>a-b)[loops>>1].toFixed(5),
    cpu_ms:+((cpu.user+cpu.system)/1000/(loops+1)).toFixed(5),sampled_buffers:peak};
}
for (const [name,size,loops] of [["typical",29968,101],["large",2*1024*1024,13]]){
  result[name+"_full"]=await run(size,"bytes=0-",loops);
  result[name+"_probe"]=await run(size,"bytes=0-1",loops);
}
console.log(JSON.stringify(result));
