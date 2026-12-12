'use strict';
const T=THREE, V=(...p)=>new T.Vector3(...p), C=c=>new T.Color(c), PI=Math.PI, {sin,cos,abs,pow,exp,min,max}=Math;
T.ColorManagement.legacyMode=false;
let seed=811;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const lakeY=.08,platformY=lakeY+.66
const small=matchMedia('(pointer:coarse), (max-width:760px)').matches;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.075,2950);
const gpu=new T.WebGLRenderer({antialias:true,canvas:document.querySelector('#lake'),preserveDrawingBuffer:true});
gpu.outputEncoding=T.sRGBEncoding;gpu.setPixelRatio(min(devicePixelRatio,small?1.35:1.7));
gpu.shadowMap.enabled=true;gpu.shadowMap.type=T.PCFSoftShadowMap;gpu.shadowMap.autoUpdate=false;
const controls=new T.OrbitControls(cam,gpu.domElement);controls.enableDamping=true;controls.enablePan=false;controls.maxPolarAngle=PI*.49;controls.minDistance=4;controls.maxDistance=125;
const sun=new T.DirectionalLight(),ambient=new T.HemisphereLight();scene.add(sun,ambient,sun.target);sun.target.position.set(20,0,15)
sun.castShadow=true;sun.shadow.mapSize.setScalar(small?1024:2048)
Object.assign(sun.shadow.camera,{left:-59,right:59,top:59,bottom:-59,near:1,far:265});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.042;sun.shadow.bias=-.00025
scene.fog=new T.FogExp2(0xdbe3db,.0038);
const data=window.parkMapData,geo=([x,y])=>V((x-data.origin[0])*111320*cos(data.origin[1]*PI/180),0,(data.origin[1]-y)*111320);
const pathOf=id=>data.features.find(f=>f.id===id).coordinates.map(geo),bridgePath=pathOf('129476846'),A=bridgePath[0],B=bridgePath.at(-1),half=A.distanceTo(B)/2;
const bp=pathOf('129476847').slice(0,-1),P=bp.reduce((a,b)=>a.add(b),V()).divideScalar(bp.length);
const rings=data.waters.find(w=>w.id==='1748149').rings,outline=rings.find(r=>r.role==='outer').coordinates.map(geo),isles=rings.filter(r=>r.role==='inner').map(r=>r.coordinates.map(geo));
function group(parent,x=0,y=0,z=0,ry=0){const g=new T.Group();parent.add(g);g.position.set(x,y,z);g.rotation.y=ry;return g}
const bridge=group(scene,(A.x+B.x)/2,0,(A.z+B.z)/2,-Math.atan2(B.z-A.z,B.x-A.x)),tower=group(scene,P.x,0,P.z,.59);
bridge.name='五孔桥';tower.name='得月楼';
function bridgePoint(x,y,z=0){return bridge.localToWorld(V(x,y,z))}
function texture(w,h,fn){let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
function surface(type){
 return texture(512,512,(g,w,h)=>{
  g.fillStyle='#ddd9d2';g.fillRect(0,0,w,h)
  for(let i=0;i<3200;i++){
   let x=rnd()*w,y=rnd()*h,r=1+rnd()**4*55;g.fillStyle=rnd()<.5?'#34280e0a':'#ffffff1d'
   g.beginPath();g.ellipse(x,y,r,type==='wood'?r*.046:r*.58,0,0,PI*2);g.fill()
  }
  if(type==='ashlar')for(let j=0;j<6;j++)for(let i=-1;i<4;i++){
   let x=(i+j%2*.5)*128,y=j*h/6;g.fillStyle='rgba(60,51,36,'+rnd()*.13+')';g.fillRect(x,y,128,h/6)
   g.lineWidth=2;g.strokeStyle='#6d665c';g.strokeRect(x,y,128,h/6);g.strokeStyle='#eee6d6';g.strokeRect(x+2,y+2,124,h/6-4)
  }
  let im=g.getImageData(0,0,w,h);for(let i=0;i<im.data.length;i+=4){let d=(rnd()-.5)*47;for(let k=0;k<3;k++)im.data[i+k]+=d}g.putImageData(im,0,0)
 })
}
const grain=surface('stone'),blocks=surface('ashlar'),woodgrain=surface('wood');blocks.repeat.set(.218,.218)
const mat=(color,map=null,opt={})=>new T.MeshStandardMaterial({color,map,roughness:.87,...opt})
const rock=mat(0xdcd6bd,grain),pale=mat(0xfff9e6,grain),base=mat(0xd1cebf,blocks,{side:T.DoubleSide}),dark=mat(0x676a63,grain),red=mat(0xa43d23,woodgrain),timber=mat(0x69291e,woodgrain),ink=mat(0x192e32),tile=mat(0x425352,grain,{side:T.DoubleSide}),jade=mat(0x24605b),gilt=mat(0xe8b45d),paper=mat(0xf8cf8f,null,{emissive:0xffa336,emissiveIntensity:.1}),glow=mat(0xd02813,null,{emissive:0xff3803,emissiveIntensity:.3});
const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,10),thin=new T.CylinderGeometry(1,1,1,6),sphere=new T.SphereGeometry(1,small?7:10,small?5:7),lump=small?new T.IcosahedronGeometry(1):new T.DodecahedronGeometry(1),branch=new T.CylinderGeometry(1,1,1,small?4:6,1,true);
function mesh(g,geo,m,x=0,y=0,z=0){let a=new T.Mesh(geo,m);g.add(a);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;return a}
function part(g,geo,m,x,y,z,w,h,d){let o=mesh(g,geo,m,x,y,z);o.scale.set(w,h,d);return o}
const box=(g,m,...a)=>part(g,cube,m,...a),ball=(g,m,...a)=>part(g,sphere,m,...a),col=(g,m,x,y,z,r,h)=>part(g,small&&r<.075?thin:cyl,m,x,y,z,r,h,r);
let barkMaterial
function strut(g,m,a,b,r,rect=false){let d=b.clone().sub(a),c=a.clone().lerp(b,.5),o=part(g,rect?cube:m===barkMaterial?branch:r<.115?thin:cyl,m,...c.toArray(),r,d.length()+.008,r);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
// Batch repeated building pieces by geometry and finish.
function pack(g){
 g.updateWorldMatrix(true,true);let inv=g.matrixWorld.clone().invert(),batches=new Map();
 g.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;let id=o.geometry.uuid+o.material.uuid;if(!batches.has(id))batches.set(id,[]);batches.get(id).push(o)})
 for(let set of batches.values()){if(set.length<3)continue;let o=set[0],b=new T.InstancedMesh(o.geometry,o.material,set.length);b.castShadow=o.castShadow;b.receiveShadow=o.receiveShadow
 set.forEach((a,i)=>{b.setMatrixAt(i,inv.clone().multiply(a.matrixWorld));a.removeFromParent()});g.add(b)}
}
function board(g,label,x,y,z,w,h){
 const map=texture(768,256,(c,W,H)=>{c.fillStyle='#142c2e';c.fillRect(0,0,W,H);c.strokeStyle='#e1b765';c.lineWidth=9;c.strokeRect(7,7,W-14,H-14);c.lineWidth=2;c.strokeRect(22,22,W-44,H-44);c.textAlign='center';c.font='bold 172px KaiTi,STKaiti,serif';c.fillStyle='#ffeeaf';c.fillText(label,W/2,184)})
 box(g,timber,x,y,z,w+.1,h+.09,.13);mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z+.071)
}
const deck=x=>1.06+3.86*(1-Math.min(1,x*x/441))
// Subtle stone relief on the inner face of each bridge post.
const relief=mat(0xf3ead3,texture(128,512,(c,w,h)=>{
 c.fillStyle='#b2aa95';c.fillRect(0,0,w,h)
 for(let [dy,col] of [[3,'#7d796c'],[-2,'#f2efde']]){
  c.save();c.translate(0,dy);c.strokeStyle=col;c.lineWidth=5;c.strokeRect(5,6,118,500);c.strokeRect(12,13,104,486)
  for(let i=0;i<3;i++){
   c.save();c.translate(64,87+167*i)
   for(let s of [-1,1]){c.save();c.scale(s,1);c.beginPath();c.moveTo(0,56);c.bezierCurveTo(7,10,59,32,34,-18);c.bezierCurveTo(21,-4,34,8,0,19);c.stroke();c.restore()}
   c.beginPath();c.ellipse(0,-19,11,29,0,0,PI*2);c.stroke();c.restore()
  }
  c.restore()
 }
}))
const plaque=new T.PlaneGeometry(.143,.65)
function archBridge(){
 const sh=new T.Shape();sh.moveTo(-half,-.75);sh.lineTo(-half,deck(-half))
 for(let i=0;i<=96;i++){let x=-21+i*42/96;sh.lineTo(x,deck(x))}
 sh.lineTo(half,1.06);sh.lineTo(half,-.75)
 const holes=[[-16,2.12],[-8.2,2.98],[0,3.71],[8.2,2.98],[16,2.12]]
 for(let [x,r] of [...holes].reverse()){
  sh.lineTo(x+r,-.75);sh.lineTo(x+r,.08);sh.absarc(x,.08,r,0,PI,false);sh.lineTo(x-r,-.75)
  let n=2*Math.ceil(r*2.9)+1
  for(let j=0;j<n;j++){
   const a=j*PI/n+.003,b=(j+1)*PI/n-.003,R=r+(j===Math.floor(n/2)?.51:.405),w=new T.Shape()
   w.absarc(0,0,R,a,b,false);w.absarc(0,0,r-.016,b,a,true);w.closePath()
   let geo=new T.ExtrudeGeometry(w,{depth:.115,bevelEnabled:false,curveSegments:4})
   for(let s of [-1,1])mesh(bridge,geo,j%3?pale:rock,x,.08,s*1.793-.058)
  }
 }
 sh.closePath();mesh(bridge,new T.ExtrudeGeometry(sh,{depth:3.5,bevelEnabled:false,curveSegments:32}),base,0,0,-1.75)
 const slab=[0xd6d3c7,0xded9c8,0xcac8bd,0xdad5c4].map(c=>mat(c,grain))
 const count=116,dx=half*2/count
 for(let i=0;i<count;i++){
  let x=-half+dx*(i+.5),y=deck(x),a=Math.atan((deck(x+dx/2)-deck(x-dx/2))/dx)
  let row=group(bridge,x,y,0);row.rotation.z=a
  for(let k=-1;k<=1;k++)box(row,slab[Math.floor(rnd()*4)],0,.036,k*1.038,dx/cos(a)-.014,.093,1.024)
  for(let s of [-1,1]){
   box(row,pale,0,.113,s*1.64,dx/cos(a)-.006,.22,.28)
   box(row,rock,0,-.052,s*1.76,dx/cos(a),.123,.145)
  }
 }
 for(let s of [-1,1])for(let i=0;i<=48;i++){
  let x=-half+i*half/24,y=deck(x),z=1.61*s
  box(bridge,pale,x,y+.671,z,.168,1.12,.168);mesh(bridge,plaque,relief,x,y+.707,z-s*.0855).rotation.y=s===1?PI:0
  for(const [h,w] of [[.32,.235],[1.096,.211],[1.18,.24],[1.248,.17]])box(bridge,rock,x,y+h,z,w,.078,w)
  ball(bridge,pale,x,y+1.355,z,.121,.124,.121);col(bridge,rock,x,y+1.287,z,.129,.046);for(let k=0;k<8;k++)ball(bridge,rock,x+.092*cos(k*PI/4),y+1.357,z+.092*sin(k*PI/4),.036,.079,.036)
  if(i===48)continue
  let end=x+half/24
  for(let h of [.384,.95,1.01])strut(bridge,h>.9?pale:rock,V(x,y+h,z),V(end,deck(end)+h,z),h===1.01?.061:.084,h!==1.01)
  for(let j=1;j<=3;j++){let t=j/4;box(bridge,pale,x+t*half/24,y+(deck(end)-y)*t+.66,z,.074,.56,.074)}
 }
 pack(bridge)
}
archBridge()
