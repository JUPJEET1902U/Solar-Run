const fs=require('fs'),{createCanvas}=require('@napi-rs/canvas')
let innerWidth=800,innerHeight=450,devicePixelRatio=1,canvas=createCanvas(800,450),nodes={c:canvas},document={createElement:()=>createCanvas(1,1),getElementById:id=>nodes[id]??={},querySelectorAll:()=>[]},localStorage={},matchMedia=()=>({matches:false}),requestAnimationFrame=()=>{}
eval(fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]+`
function shot(n){draw();fs.writeFileSync('/tmp/'+n+'.png',canvas.toBuffer('image/png'))}
for(let i=0;i<4;i++){demoAngle=i*PI/2;shot('angle'+i)}
demoAngle=null;start();keys.w=true
for(let j=0;j<760;j++){keys.d=j>705;keys[' ']=j>680;step(1/120)}
for(LEVEL=0;LEVEL<=9;LEVEL++){
 shot('level'+LEVEL)
 let begin=performance.now()
 for(let j=0;j<12;j++){draw();g.getImageData(0,0,1,1)}
 console.log(LEVEL,Math.round(12000/(performance.now()-begin)))
}
LEVEL=9;innerWidth=390;innerHeight=844;resize();shot('portrait')
`)
