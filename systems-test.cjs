// Deterministic unit tests. No GPU or extra packages required.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const nodes={},storage={},pad={connected:true,axes:[0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))}
const doc={getElementById(id){
 return nodes[id]??={setAttribute(){},getContext(){return {setTransform(){},createLinearGradient(){return {addColorStop(){}}}}}}
},querySelectorAll:()=>[],hidden:false}
const ctx={assert,console,document:doc,localStorage:storage,window:{},innerWidth:640,innerHeight:360,
 navigator:{maxTouchPoints:0,getGamepads:()=>[pad]},pad,matchMedia:()=>({matches:false}),requestAnimationFrame(){},devicePixelRatio:1}
const source=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]
vm.runInNewContext(source+`
start();time=1;stats.renderer='webgl2'
let ms=0
function feed(n,dt,cpu=5){for(let j=0;j<n;j++){ms+=dt;sampleFrame(ms,cpu)}}
feed(200,1000/60)
assert.equal(stats.fps,60);assert.equal(stats.p50Ms,16.67)
feed(160,25);assert.equal(resolution,.85);assert.equal(LEVEL,9)
feed(200,25);assert.equal(LEVEL,8)
feed(1200,1000/60);assert.equal(LEVEL,8)
feed(2000,1000/60);assert.equal(LEVEL,9);assert.equal(resolution,1)
manualTier(4);feed(600,40);assert.equal(LEVEL,4)
setAutomatic(true);toggle();feed(600,30);assert.equal(LEVEL,4)
toggle();feed(180,16);feed(1,550);feed(200,16)
assert.equal(LEVEL,4)
document.hidden=true;feed(120,300);assert.equal(stats.frames,0);document.hidden=false
console.log('Frame distribution, adaptive resolution, tier changes, stall and pause checks passed')
capture=0;capturePad=false;assign('i')
onkeydown({key:'i',type:'keydown',preventDefault(){}})
assert(keys.w)
onkeyup({key:'i',type:'keyup',preventDefault(){}})
assert(!keys.w)
capture=4;capturePad=true;assign(2)
pad.buttons[2].pressed=true;pad.axes[0]=-.7;pollController()
assert(keys[' ']&&keys.a&&!keys.d)
pad.connected=false;pollController();assert(!keys[' ']&&!keys.a)
assert.equal(JSON.parse(localStorage.solarDrive).buttons[4],2)
defaults();assert.equal(bindings[0],'w')
console.log('Keyboard and simulated gamepad bindings passed')
for(track=0;track<2;track++)for(car=0;car<3;car++){
 choose(0);start();skipFilm();assert(skipIntro)
 view={render(){}}
 keys.w=true
 for(let j=0;j<20000&&mode==='race';j++){
  keys.d=x<-.025;keys.a=x>.025;keys[' ']=fuel>.27
  step(1/120)
  if(j%2)recordPose()
  for(const b of bots)assert(Number.isFinite(b.z)&&abs(b.x)<1)
 }
 assert.equal(mode,'end');assert.equal(z,lengthOf());assert(replay)
 const before=JSON.stringify([x,z,v,time,hit,bots,rank(),localStorage])
 for(let j=0;j<120;j++){
  replayTime=j/30;const offset=sampleWorld()
  assert(tape[offset+1]<=lengthOf()&&tape[offset+1]>lengthOf()-300)
 }
 skipFilm();assert(!replay)
 assert.equal(JSON.stringify([x,z,v,time,hit,bots,rank(),localStorage]),before)
 assert(+localStorage['solar'+track]<=time)
}
console.log('Six finishes, replay isolation and persistent best times passed')
car=0;track=0;start();time=4;v=62;z=400;keys.w=true;bots[0].x=x;bots[0].z=z+1
step(1/120);assert(hit>0&&impactClock>0&&v<50)
const speed=v
step(1/120);assert(v>speed)
track=1;assert.equal(inTunnel(770),true);track=0;assert.equal(inTunnel(770),false)
console.log('Contact penalty, cooldown and tunnel boundaries passed')
`,ctx)
