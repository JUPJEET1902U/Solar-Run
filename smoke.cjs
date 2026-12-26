const fs=require('fs'),assert=require('assert'),{createCanvas}=require('@napi-rs/canvas')
let innerWidth=1000,innerHeight=600,devicePixelRatio=1,canvas=createCanvas(1000,600),nodes={c:canvas},document={createElement:()=>createCanvas(1,1),getElementById:id=>nodes[id]??={},querySelectorAll:()=>[]},localStorage={},matchMedia=()=>({matches:false}),requestAnimationFrame=()=>{}
eval(fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]+`
function shot(n){draw();fs.writeFileSync('/tmp/'+n+'.png',canvas.toBuffer('image/png'))}
shot('menu')
for(track=0;track<2;track++)for(car=0;car<3;car++){
 choose(0);start();toggle();assert(mode==='pause');toggle();keys.w=true
 for(let j=0;j<20000&&mode==='race';j++){
 let aim=car===0?0:.31;keys.d=x<aim-.03;keys.a=x>aim+.03;keys[' ']=fuel>.2;step(1/120)
 if(j===920)shot('play'+track)
 }
 assert(mode==='end'&&isFinite(time));console.log(track,car,rank(),time)
}
`)
