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
 await call('Page.navigate',{url:'http://127.0.0.1:8080/'})
 for(let i=0;i<60;i++){await delay(500);if(await js('window.solarStats?.renderer==="webgl2"'))break}
 console.log('startup',await js('window.solarStats'))
 assert.equal(await js('window.solarStats?.renderer'),'webgl2')
 await js("document.querySelector('#menu .primary').click();toggle()")
 assert.equal(await js('mode'),'pause')
 await js("toggle();keys.w=true;time=2;v=42;keys[' ']=true")
 for(let n=0;n<10;n++){
  const state=await js('manualTier('+n+');draw();[stats.tier,stats.calls,stats.dimensions,stats.renderer,world.getContext("webgl2").getError()]')
  console.log(n,state)
  assert.equal(state[0],n);assert(state[1]>0);assert.equal(state[3],'webgl2');assert.equal(state[4],0)
 }
 await call('Emulation.setDeviceMetricsOverride',{width:360,height:720,deviceScaleFactor:1,mobile:true})
 await js('home();track=1;choose(1);start();time=3;v=52;keys.w=true;draw()')
 await delay(800)
 console.log('portrait',await js('window.solarStats'))
 const ext=await js('window.testLoss=world.getContext("webgl2").getExtension("WEBGL_lose_context");if(testLoss)testLoss.loseContext();!!testLoss')
 if(ext){
  await delay(700);assert.equal(await js('mode'),'pause')
  await js('testLoss.restoreContext()')
  for(let i=0;i<30;i++){await delay(500);if(await js('!lost && stats.renderer==="webgl2"'))break}
  assert(await js('!lost && stats.renderer==="webgl2"'));console.log('Context restored')
 }
 assert.deepEqual(errors,[])
 console.log('Chrome checks completed');ws.close()
}
run().then(()=>{chrome.kill();process.exit(0)},e=>{console.error(e);chrome.kill();process.exit(1)})
