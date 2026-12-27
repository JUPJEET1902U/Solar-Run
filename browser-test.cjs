// CI only. Uses the runner's Chrome and Node 22+, with no game dependencies.
const {spawn}=require('node:child_process'),assert=require('node:assert/strict')
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const chrome=spawn('google-chrome',['--headless','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--remote-debugging-port=9222','--user-data-dir=/tmp/solar-test','--autoplay-policy=no-user-gesture-required','about:blank'],{stdio:'ignore'})
async function run(){
 let page
 for(let i=0;i<50&&!page;i++){
  await delay(200)
  try{page=(await (await fetch('http://127.0.0.1:9222/json/list')).json()).find(p=>p.type==='page')}catch{}
 }
 assert(page,'Missing Chrome')
 const ws=new WebSocket(page.webSocketDebuggerUrl),pending=new Map(),errors=[]
 let seq=0
 await new Promise(resolve=>ws.onopen=resolve)
 ws.onmessage=({data})=>{
  const {id,method,params,result,error}=JSON.parse(data)
  if(id){pending.get(id)(error||result);pending.delete(id)}
  if(method==='Runtime.exceptionThrown')errors.push(params.exceptionDetails.exception?.description||params.exceptionDetails.text)
  if(method==='Runtime.consoleAPICalled'&&['error','warning'].includes(params.type)){
   const s=params.args.map(x=>x.description||x.value).join(' ')
   console.log(s.slice(0,1800))
   if(params.type==='error'||s.includes('switched to Canvas'))errors.push(s)
  }
  if(method==='Log.entryAdded'&&params.entry.level==='error')console.log(params.entry.text,params.entry.url)
 }
 const call=(method,params={})=>new Promise(resolve=>{pending.set(++seq,resolve);ws.send(JSON.stringify({id:seq,method,params}))})
 const js=async expression=>{
  let res=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
  if(res.exceptionDetails)throw Error(res.exceptionDetails.exception?.description||res.exceptionDetails.text)
  return res.result?.value
 }
 await call('Runtime.enable');await call('Log.enable');await call('Page.enable')
 await call('Emulation.setDeviceMetricsOverride',{width:640,height:360,deviceScaleFactor:1,mobile:false})
 await call('Page.navigate',{url:'http://127.0.0.1:8080/?revision=12'})
 for(let i=0;i<60;i++){await delay(500);if(await js('window.solarStats?.renderer==="webgl2"'))break}
 console.log('startup',await js('window.solarStats'))
 assert.equal(await js('window.solarStats?.renderer'),'webgl2')
 const shot=async name=>{
  const result=await call('Page.captureScreenshot',{format:'jpeg',quality:78})
  require('node:fs').writeFileSync(name+'.jpg',Buffer.from(result.data,'base64'))
 }
 await shot('garage')
 for(const course of [0,1]){
  await js('home();track='+course+';choose(0);start();keys.w=true')
  const result=await js(`(()=>{
   let contacts=0,boosted=false
   for(let j=0;j<20000&&mode==='race';j++){
    keys.d=x<-.03;keys.a=x>.03;keys[' ']=fuel>.2
    const h=hit;step(1/120)
    if(j%2)recordPose()
    if(hit>h)contacts++
    if(nitro)boosted=true
   }
   return {mode,distance:z,time,contacts,boosted,replay,best:localStorage['solar'+track]}
  })()`)
  console.log('finish',course,result)
  assert.equal(result.mode,'end')
  assert.equal(result.distance,course?4200:3000)
  assert(result.boosted&&result.time>0&&Number(result.best)>0)
  const after=await js('filmFrame(.02);[z,time,mode]')
  console.log('after replay frame',after)
  assert.deepEqual(after,[result.distance,result.time,'end'])
  await js('skipFilm()')
 }
 await js('home();track=0;choose(0)')
 await js("document.querySelector('#menu .primary').click();toggle()")
 assert.equal(await js('mode'),'pause')
 await js("toggle();keys.w=true;time=2;v=42;keys[' ']=true")
 for(let n=0;n<10;n++){
  const state=await js('manualTier('+n+');draw();[stats.tier,stats.calls,stats.dimensions,stats.renderer,world.getContext("webgl2").getError()]')
  console.log(n,state)
  assert.equal(state[0],n);assert(state[1]>0);assert.equal(state[3],'webgl2');assert.equal(state[4],0)
 }
 await js('keys.w=false;skipFilm();filmFrame(.02)')
 await shot('day')
 await js('changeCamera();filmFrame(.02)')
 await shot('driver')
 await js('changeCamera()')
 await call('Emulation.setDeviceMetricsOverride',{width:360,height:720,deviceScaleFactor:1,mobile:true})
 await js('home();track=1;choose(1);start();time=3;v=52;keys.w=true;draw()')
 await delay(800)
 await shot('night')
 console.log('portrait',await js('window.solarStats'))
 const ext=await js('window.testLoss=world.getContext("webgl2").getExtension("WEBGL_lose_context");if(testLoss)testLoss.loseContext();!!testLoss')
 if(ext){
  await delay(700);assert.equal(await js('mode'),'pause')
  await js('testLoss.restoreContext()')
  for(let i=0;i<30;i++){await delay(500);if(await js('!lost && stats.renderer==="webgl2"'))break}
  assert(await js('!lost && stats.renderer==="webgl2"'));assert.equal(await js('world.getContext(\"webgl2\").getError()'),0);console.log('Context restored')
 }
 await js('skipFilm();home();settings();$("shake").value=20;$("shake").dispatchEvent(new Event("input"));$("config").close()')
 await delay(250)
 assert.equal(await js('prefs.shake'),20)
 await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
 await call('Page.reload',{ignoreCache:true})
 for(let i=0;i<60;i++){await delay(500);if(await js('window.solarStats?.renderer==="webgl2"&&stats.mobile'))break}
 const mobile=await js('window.solarStats')
 console.log('touch build',mobile)
 assert(mobile.mobile&&mobile.maxMap<=1024&&mobile.shellTriangles<10000)
 assert.equal(await js('prefs.shake'),20)
 await js('start();skipFilm();keys.w=true;time=1;v=45;keys[" "]=true;step(1/120);filmFrame(.016)')
 assert.equal(await js('nitro&&!!mixer&&!$("pad").hidden'),true)
 assert.equal(await js('world.getContext("webgl2").getError()'),0)
 assert.deepEqual(errors,[])
 console.log('Chrome checks completed');ws.close()
}
run().then(()=>{chrome.kill();process.exit(0)},e=>{console.error(e);chrome.kill();process.exit(1)})
