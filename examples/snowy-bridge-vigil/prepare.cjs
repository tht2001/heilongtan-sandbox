const fs=require('fs'),path=require('path');
const base=path.resolve(__dirname,'../..');
fs.mkdirSync(path.join(__dirname,'assets'),{recursive:true});
for(const file of ['map-data.js','model-helpers.js'])fs.copyFileSync(path.join(base,file),path.join(__dirname,'assets',file));
let source=fs.readFileSync(path.join(base,'scene-v2.js'),'utf8');
source=source.replace('antialias:!mobileRendering','antialias:true, preserveDrawingBuffer:true');
source=source.replace('camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 2, 70000)','camera = new THREE.PerspectiveCamera(38, 16/9, .08, 70000)');
source=source.replace('renderer.setPixelRatio(Math.min(devicePixelRatio,mobileRendering?1.25:1.6));renderer.setSize(innerWidth, innerHeight);','renderer.setPixelRatio(1);renderer.setSize(1920,1080);');
source=source.replace(/function animate\(now\)\{[^\n]+\}/,'');
source=source.replace('animate(performance.now());','');
source=source.replace('buildHillForest();','/* film: distant hill forest omitted to keep close shots efficient */');
source=source.replace('buildFlow();','');
source=source.replace('musicTimer=setInterval(musicPhrase,4800);','');
fs.writeFileSync(path.join(__dirname,'assets','sandbox-scene.js'),source);
const original=fs.readFileSync(path.join(base,'index.html'),'utf8');
const ui=original.split('<body>')[1].split('<script src=')[0];
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=1920,height=1080"><title>桥上，雪又落了</title>
<style>*{box-sizing:border-box}html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:#111c23}#root{position:relative;width:1920px;height:1080px;overflow:hidden}#film{position:absolute;inset:0}canvas{display:block;width:1920px;height:1080px}.sandbox-ui{display:none}#shade{position:absolute;inset:0;background:#101c25;opacity:0;pointer-events:none}#letterbox-top,#letterbox-bottom{position:absolute;left:0;width:1920px;height:72px;background:#10171d;pointer-events:none}#letterbox-top{top:0}#letterbox-bottom{bottom:0}</style>
</head><body><div id="root" data-composition-id="main" data-start="0" data-duration="40" data-width="1920" data-height="1080" data-fps="30"><section id="film" class="clip" data-start="0" data-duration="40" data-track-index="0" data-layout-allow-overlap><div id="shade"></div><div id="letterbox-top"></div><div id="letterbox-bottom"></div></section><audio id="vigil-music" class="clip" data-start="0" data-duration="39.7335" data-track-index="1" src="assets/snowy-bridge-vigil.mp3"></audio></div><div class="sandbox-ui">${ui}</div>
<script src="assets/gsap.min.js"></script><script src="assets/three.min.js"></script><script src="assets/OrbitControls.js"></script><script src="assets/Reflector.js"></script><script src="assets/map-data.js"></script><script src="assets/model-helpers.js"></script><script src="assets/sandbox-scene.js"></script><script src="film.js"></script></body></html>`;
fs.writeFileSync(path.join(__dirname,'index.html'),html);
