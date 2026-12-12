const $=s=>document.querySelector(s),canvas=gpu.domElement
const svg={
 晨光:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M19 19l-1.5-1.5M5 19l1.5-1.5M19 5l-1.5 1.5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 夕照:'M2 16h20M6 20h12M6 16a6 6 0 1 1 12 0M12 3v3M3 7l2 2M21 7l-2 2',
 月夜:'M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12Z M17 3v6m-3-3h6',
 环览:'M3 14c-7-8 25-8 18 0-3 3-13 3-16 1m3-3-3 3 3 4M12 4v4m0 9v3',
 上桥:'M14 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M6 13l1-4 5-2 4 4 3 1M12 7l-2 7 5 3 1 5M10 14l-2 4-4 3',
 自动游览:'M7 4l13 8-13 8Z',暂停游览:'M8 5v14M16 5v14',
 留影:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 地图:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15',
 沉浸:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+svg[k]+'"/></svg>'
function button(parent,title,action,label=icon(title)+title){
 const el=document.createElement('button');el.innerHTML=label;el.onclick=action;el.title=title;$(parent).append(el);return el
}
const stops=[
 ['楼桥映雪','五孔桥横卧碧水，得月楼遥映玉龙。',V(33,8.2,95),V(26.6,5.1,23),40],
 ['五孔桥','中央高、两侧低的五道石拱，在水中合成圆。',bridgePoint(0,3.85,39),bridgePoint(0,2.13,0),40],
 ['得月楼','三重飞檐逐层收起，金顶临风。',V(-2,6.15,37),V(P.x,8.15,P.z),38],
 ['楼下回廊','朱柱之间，抬头看檐下的彩绘与匾额。',tower.localToWorld(V(1.7,3.05,10.9)),tower.localToWorld(V(0,3.94,4.95)),46],
 ['桥上观澜','从桥心向西北望，近看水榭，远看雪峰。',bridgePoint(-6,deck(-6)+1.68),V(-3,5,2),40],
 ['象山全景','沿潭向北，楼桥相映。',V(-310,198,235),V(7,88,-65),64]
]
const times=[
 ['晨光',0x4d9eca,0xfff5d8,0x0d7473,0xffead1,1.38,.9,.07,[-43,79,54],0xe1eef2],
 ['夕照',0x6569a1,0xffc190,0x235257,0xffa155,1.81,.67,.58,[-78,32,15],0xffd8bc],
 ['月夜',0x061431,0x3a6388,0x0c2c42,0x86b6ff,.58,.31,1.48,[44,79,-46],0x81a5d7]]
const lamps=[[-3,3,5],[3,3,5],[1,8,4]].map(p=>{let l=new T.PointLight(0xffa040,0,9,1.6);l.position.fromArray(p);tower.add(l);return l})
let station=0,mode=0,timeIndex=0,lightBlend=null,move=null,dwell=0,walkX=-18,yaw=0,pitch=0,pressed=0,pointer=null,wish=0,last=0,keys=new Set()
const colors=[skyM.uniforms.zen.value,skyM.uniforms.low.value,mirror.material.uniforms.color.value,sun.color,ambient.color]
function lighting(i){
 timeIndex=i;const q=times[i]
 lightBlend={t:0,start:colors.map(c=>c.clone()),end:[1,2,3,4,9].map(k=>C(q[k])),pos:sun.position.clone(),power:[sun.intensity,ambient.intensity,paper.emissiveIntensity]}
 timeBtns.forEach((b,k)=>b.setAttribute('aria-pressed',i===k))
}
function fadeLight(dt){
 if(!lightBlend)return
 const l=lightBlend,q=times[timeIndex],u=T.MathUtils.smoothstep(l.t=min(1,l.t+dt),0,1)
 colors.forEach((c,j)=>c.lerpColors(l.start[j],l.end[j],u))
 sun.position.lerpVectors(l.pos,V(...q[8]),u);gpu.shadowMap.needsUpdate=true
 const [sunI,ambientI,lit]=l.power.map((v,j)=>T.MathUtils.lerp(v,q[5+j],u))
 sun.intensity=sunI;ambient.intensity=ambientI;paper.emissiveIntensity=lit;glow.emissiveIntensity=lit*1.5
 ambient.groundColor.copy(ambient.color).multiplyScalar(.56)
 scene.fog.color.copy(colors[1]);skyM.uniforms.aura.value.copy(sun.color);mirror.material.uniforms.haze.value.copy(sun.color)
 lamps.forEach(a=>a.intensity=lit*2.9)
 if(u===1)lightBlend=null
}
const timeBtns=times.map((q,i)=>button('#times',q[0],()=>lighting(i)))
function framing(f){return min(83,2*Math.atan(Math.tan(f*PI/360)*max(1,1.46/cam.aspect))*180/PI)}
function go(i,instant=false){
 station=i;controls.maxDistance=i===5?720:125;let [name,caption,p,t,f]=stops[i]
 $('#counter').textContent='0'+(i+1)+'  /  06';$('h1').textContent=name;$('#story p').textContent=caption
 places.forEach((b,k)=>b.setAttribute('aria-pressed',k===i))
 menu(false);$('#mapBox').hidden=true;$('#mapBtn').setAttribute('aria-expanded','false')
 let eye=p.clone()
 if(cam.aspect<.96&&i===5)eye.lerp(t,-.29)
 if(cam.aspect<.96&&i<2)eye.lerp(t,i===0?-.22:-.39)
 move={u:0,from:cam.position.clone(),to:eye,a:controls.target.clone(),b:t.clone(),fov:cam.fov,f:framing(f),lift:0}
 move.lift=min(17,move.from.distanceTo(eye)*.26);controls.enabled=false
 if(instant)fly(2.5)
}
function fly(dt){
 let m=move,s=T.MathUtils.smootherstep(m.u=min(1,m.u+dt/2.3),0,1)
 cam.position.lerpVectors(m.from,m.to,s);cam.position.y+=sin(s*PI)*m.lift
 controls.target.lerpVectors(m.a,m.b,s);cam.lookAt(controls.target);cam.fov=T.MathUtils.lerp(m.fov,m.f,s);cam.updateProjectionMatrix()
 if(s===1){move=null;controls.enabled=true;controls.maxPolarAngle=PI*.5+Math.atan2(Math.max(0,controls.target.y-1.7),cam.position.distanceTo(controls.target));controls.update();dwell=0}
}
function menu(open){
 $('#stops').hidden=!open;$('#browse').setAttribute('aria-expanded',open)
 if(open){$('#mapBox').hidden=true;$('#mapBtn').setAttribute('aria-expanded',false)}
}
$('#browse').innerHTML='<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>景点'
$('#browse').onclick=()=>menu($('#stops').hidden)
canvas.addEventListener('pointerdown',()=>{menu(false);$('#mapBox').hidden=true;$('#mapBtn').setAttribute('aria-expanded',false)})
function select(i){setMode(0);go(i)}
const places=stops.map(([name],i)=>button('#stops',name,()=>select(i),'<i>0'+(i+1)+'</i>'+name))
function walk(dt){
 const input=pressed+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))
 walkX=T.MathUtils.clamp(walkX+input*dt*3.1,-half+.8,half-.8)
 cam.position.copy(bridgePoint(walkX,deck(walkX)+1.69))
 let head=bridgePoint(walkX+cos(yaw),deck(walkX)+1.69+Math.tan(pitch),sin(yaw))
 controls.target.copy(head);cam.lookAt(head)
}
function setMode(m){
 const old=mode
 if(old===3)lens.stop()
 mode=m;$('#shots').hidden=m!==3;document.body.classList.toggle("following",m===3)
 $('#meet').setAttribute("aria-pressed",m===3);dwell=0;pointer=null;pressed=0;keys.clear()
 document.body.classList.toggle('walk',m===1);$('#step').hidden=m!==1
 modeBtns.forEach((b,i)=>{if(i<3)b.setAttribute('aria-pressed',i===m)})
 modeBtns[2].innerHTML=m===2?icon('暂停游览')+'暂停游览':icon('自动游览')+'自动游览'
 $('#hint').textContent=m===1?'拖动看四周 · 按住加减号或 ↑ ↓ 移动':m===2?'按景点顺序自动游览':'拖动旋转 · 双指或滚轮缩放'
 if(m===3){
  menu(false);$('#mapBox').hidden=true;move=null;controls.enabled=true
  $('h1').textContent='桥上来人';$('#story p').textContent='一缕红，一潭碧。';$('#counter').textContent='读给雪听'
  $('#hint').textContent='拖动环绕 · 双指或滚轮推近 · 再点主角退出'
  lens.choose(0);return
 }
 if(m===1){go(4,true);walkX=-17.3;yaw=-.16;pitch=.13;move=null;controls.enabled=false;cam.fov=cam.aspect<1?80:59;cam.updateProjectionMatrix();walk(0);$('h1').textContent='五孔桥';$('#story p').textContent='拖动转头，向左看得月楼。';$('#counter').textContent='步 行'}
 else if(old===1||old===3){go(station,true)}
 if(m===2)go((station+1)%stops.length)
}
function save(){
 lens.draw();let a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='黑龙潭-'+(mode===3?'桥上来人':stops[station][0])+'-'+times[timeIndex][0]+'.png';a.click()
}
const modeBtns=['环览','上桥','自动游览','留影'].map((s,i)=>button('#modes',s,()=>{if(i===3)return save();if(i===0&&mode!==1){setMode(0);go(0)}else setMode(i===mode?0:i)}))
const meet=button('#modes','主角',()=>setMode(mode===3?0:3),'<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>主角')
meet.id='meet'
$('#shots').onclick=e=>{let i=[...$('#shots').children].indexOf(e.target);if(i===2)lens.toggle();else if(i>=0)lens.choose(i)}
controls.addEventListener('start',()=>{if(mode===2)setMode(0)})
canvas.addEventListener('pointerdown',e=>{if(mode===1){canvas.setPointerCapture(e.pointerId);pointer=[e.clientX,e.clientY]}})
canvas.addEventListener('pointermove',e=>{if(!pointer)return;yaw-=(e.clientX-pointer[0])*.005;pitch=T.MathUtils.clamp(pitch+(e.clientY-pointer[1])*.005,-1.13,1.15);pointer=[e.clientX,e.clientY]})
for(let e of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(e,()=>pointer=null)
for(let b of document.querySelectorAll('[data-d]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);pressed=Number(b.dataset.d)}
 b.onpointerup=b.onlostpointercapture=b.onpointercancel=()=>pressed=0
}
addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyH')$('#focus').click();keys.add(e.code);if(e.key==='Escape'){menu(false);document.body.classList.remove('clean');$('#mapBox').hidden=true;setMode(0)}})
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();pressed=0})
$('#focus').innerHTML=icon('沉浸');$('#focus').onclick=()=>document.body.classList.toggle('clean')
$('#mapBtn').innerHTML=icon('地图')
$('#mapBtn').onclick=$('#close').onclick=()=>{menu(false);$('#mapBox').hidden=!$('#mapBox').hidden;$('#mapBtn').setAttribute('aria-expanded',!$('#mapBox').hidden)}
const plan=$('#plan')
const printPath=p=>'M'+p.map(o=>o.x.toFixed(2)+' '+o.z.toFixed(2)).join('L')+'Z'
plan.innerHTML='<path fill="#77b8b7" fill-rule="evenodd" d="'+[outline,...isles].map(printPath).join('')+'"/>'+[bridgePath,pathOf('129476739')].map(p=>'<path stroke="#fff6dc" stroke-width="3.3" fill="none" d="M'+p.map(v=>v.x+' '+v.z).join('L')+'"/>').join('')+'<path fill="#99523b" d="'+printPath(bp)+'"/>'
;[[24,76],[41,44],[-4,1],[2,15],[17,38],[-29,-17]].forEach(([x,z],i)=>{
 let g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('transform','translate('+x+' '+z+')');g.setAttribute('role','button');g.setAttribute('tabindex',0)
 g.innerHTML='<rect x="-4" y="-5" width="33" height="10" rx="4" fill="#16483d"/><text fill="white" y="1.8" font-size="5">'+stops[i][0]+'</text>';g.onclick=()=>select(i);g.onkeydown=e=>{if(e.key==='Enter')select(i)};plan.append(g)
})
function resize(){
 cam.aspect=innerWidth/innerHeight;gpu.setSize(innerWidth,innerHeight,false)
 if(mode===3)lens.track(true);else if(mode!==1)go(station,true);else{cam.fov=cam.aspect<1?80:59;cam.updateProjectionMatrix()}
}
addEventListener('resize',resize)
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault();$('#wait').textContent='绘图暂时中断，正在恢复…';$('#wait').hidden=false
})
canvas.addEventListener('webglcontextrestored',()=>{
 gpu.shadowMap.autoUpdate=false;gpu.shadowMap.needsUpdate=true;$('#wait').hidden=true
})
function frame(ms){
 const dt=min(.085,(ms-last)/1000);last=ms
 if(!lens.paused)cast.advance(dt)
 shoreLife(cast.clock)
 if(mode===3)lens.track();else if(move)fly(dt);else if(mode===1)walk(dt);else{controls.maxPolarAngle=PI*.5+Math.asin(min(.97,Math.max(0,controls.target.y-1.6)/cam.position.distanceTo(controls.target)));controls.update();if(mode===2&&(dwell+=dt)>5)go((station+1)%stops.length)}
 fadeLight(dt);mirror.material.uniforms.time.value+=dt
 scene.fog.density=.0038/(1+cam.position.y*.022)
 lens.draw();requestAnimationFrame(frame)
}
setMode(0);resize();lighting(0);fadeLight(1);frame(0);$('#wait').hidden=true
