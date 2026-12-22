/* Turns speech into text on this device. Moonshine Tiny (MIT licence) run by ONNX Runtime Web (MIT licence).
   In:  {type:'load'} or {type:'run', id, pcm: Float32Array at 16 kHz}
   Out: {type:'progress', done, total}, {type:'ready'}, {type:'text', id, text}, {type:'error', where, message} */
importScripts('ort.wasm.min.js');
ort.env.wasm.wasmPaths=new URL('./',location.href).href;ort.env.wasm.numThreads=1;ort.env.logLevel='error';
const FILES={'encoder.ort':13281600,'decoder.ort':30412256,'tokens.txt':549350},TOTAL=Object.values(FILES).reduce((a,b)=>a+b);
let enc,dec,words,loading,queue=Promise.resolve();
const got={},tell=()=>postMessage({type:'progress',done:Object.values(got).reduce((a,b)=>a+b,0),total:TOTAL});

async function grab(name){ // from this device if it's here already, otherwise download it and keep it
 const url=new URL(name,location.href).href;let box=null;try{box=await caches.open('stt-1')}catch(e){}
 const kept=box&&await box.match(url);
 if(kept){const b=new Uint8Array(await kept.arrayBuffer());if(b.length===FILES[name]){got[name]=b.length;tell();return b}}
 for(let go=1;;go++){
  try{
   const r=await fetch(url);if(!r.ok)throw Error(name+' '+r.status);
   const out=new Uint8Array(FILES[name]),rd=r.body.getReader();let n=0,last=0;
   for(;;){const{done,value}=await rd.read();if(done)break;if(n+value.length>out.length)throw Error(name+' too long');out.set(value,n);n+=value.length;got[name]=n;if(n-last>400000){last=n;tell()}}
   if(n!==out.length)throw Error(name+' stopped early');tell();
   if(box)try{await box.put(url,new Response(out))}catch(e){} // no room to keep it: still works this time
   return out;
  }catch(e){got[name]=0;if(go===3)throw e;await new Promise(f=>setTimeout(f,1500*go))}
 }
}
const load=()=>loading=loading||(async()=>{
 const[a,b,t]=await Promise.all(Object.keys(FILES).map(grab));
 words=new TextDecoder().decode(t).split('\n').map(l=>Uint8Array.from(atob(l.split(/\s/)[0]||''),c=>c.charCodeAt(0)));
 const o={executionProviders:['wasm'],graphOptimizationLevel:'all'};
 enc=await ort.InferenceSession.create(a,o);dec=await ort.InferenceSession.create(b,o);
})().catch(e=>{loading=null;throw e});

const big=n=>BigInt64Array.from(n,BigInt),T=(t,d,s)=>new ort.Tensor(t,d,s);
async function run(pcm){
 const N=pcm.length,h=(await enc.run({input_values:T('float32',pcm,[1,N]),attention_mask:T('int64',new BigInt64Array(N).fill(1n),[1,N])})).last_hidden_state;
 const len=h.dims[1],mask=T('int64',new BigInt64Array(len).fill(1n),[1,len]);
 const names=dec.inputNames.filter(n=>n.startsWith('past_')),past=Object.fromEntries(names.map(n=>[n,T('float32',new Float32Array(0),[1,8,0,36])]));
 const out=[],max=Math.ceil(N/16000*8)+8;let tok=1;
 for(let i=0;i<max;i++){
  const r=await dec.run({input_ids:T('int64',big([tok]),[1,1]),encoder_hidden_states:h,encoder_attention_mask:mask,use_cache_branch:T('bool',[i>0],[1]),...past});
  const L=r.logits.data;let best=0;for(let k=1;k<L.length;k++)if(L[k]>L[best])best=k;
  if(best===2)break;out.push(tok=best);
  if(out.length>24){const s=out.slice(-24).join();if(s===out.slice(-8).concat(out.slice(-8),out.slice(-8)).join())break} // stuck in a loop
  for(const n of names)if(!n.includes('.encoder.')||i===0)past[n]=r[n.replace('past_key_values','present')];
 }
 const bytes=out.filter(t=>t>2).flatMap(t=>[...words[t]]);
 return new TextDecoder().decode(new Uint8Array(bytes)).replace(/\u2581/g,' ').replace(/<[^>]*>/g,'').trim();
}
/* The model takes about nine seconds at most, so longer speech is split at its quietest moment. */
const MOST=8.6*16000,LEAST=5*16000,STEP=800;
async function runAll(pcm){
 const said=[];
 while(pcm.length>MOST){
  let at=LEAST,low=Infinity;
  for(let i=LEAST;i<MOST-STEP*2;i+=STEP){let e=0;for(let k=i-STEP;k<i+STEP*2;k++)e+=pcm[k]*pcm[k];if(e<low){low=e;at=i+STEP/2}}
  said.push(await run(pcm.slice(0,at)));pcm=pcm.slice(at);
 }
 if(pcm.length>3200){let x=pcm;if(x.length<16000){x=new Float32Array(16000);x.set(pcm)}said.push(await run(x))}
 return said.filter(Boolean).join(' ');
}
onmessage=({data:d})=>{
 if(d.type==='load')load().then(()=>postMessage({type:'ready'}),e=>postMessage({type:'error',where:'load',message:String(e&&e.message||e).slice(0,160)}));
 else queue=queue.then(load).then(()=>runAll(d.pcm)).then(text=>postMessage({type:'text',id:d.id,text}),e=>postMessage({type:'error',where:'run',id:d.id,message:String(e&&e.message||e).slice(0,160)}));
};
