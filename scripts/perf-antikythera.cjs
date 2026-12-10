// Kullanım: npm run build && npx vite preview --port 4173, sonra: node scripts/perf-antikythera.cjs
// 4× CPU, 6 s animasyon: read() ve masterpiece kodunda geçen JS süresi
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const out=[];
for(let i=0;i<5;i++){const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true});const p=await ctx.newPage();const cdp=await ctx.newCDPSession(p);
await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
await p.goto('http://localhost:4173/gearsgears/#/station/antikythera',{waitUntil:'load'});await p.waitForTimeout(1500);await p.evaluate(()=>{const b=document.querySelector('[data-play]');b.scrollIntoView({block:'center'});b.click();});await p.waitForTimeout(500);
await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});await cdp.send('Profiler.start');
await p.waitForTimeout(6000);
const {profile}=await cdp.send('Profiler.stop');const byId=new Map(profile.nodes.map(n=>[n.id,n]));
// read ve altındaki her şey: üst düğüm zinciri
const parent=new Map();for(const n of profile.nodes)for(const c of n.children||[])parent.set(c,n.id);
let tRead=0,tAll=0;for(let k=0;k<profile.samples.length;k++){const d=(profile.timeDeltas[k]||0)/1000;let id=profile.samples[k];const n0=byId.get(id);if(!['(idle)','(program)','(garbage collector)'].includes(n0.callFrame.functionName))tAll+=d;
while(id){const n=byId.get(id);if(n.callFrame.functionName==='read'){tRead+=d;break;}id=parent.get(id);}}
out.push([Math.round(tRead),Math.round(tAll)]);await ctx.close();}
out.sort((a,b)=>a[0]-b[0]);console.log('read ms (5 runs, sorted):',out.map(o=>o[0]).join(' '),'| JS total ms:',out.map(o=>o[1]).join(' '));await b.close();})();
