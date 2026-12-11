/* 地图依据重建版：平面坐标采用局部等距近似，单位约为米。
 * OSM为社区数据；建筑高度、树形、桥拱与地形为照片估计，非测绘复原。
 */
'use strict';
THREE.ColorManagement.legacyMode = false;
const data = window.parkMapData;
const compactScreen=()=>window.matchMedia('(max-width:700px), (max-height:480px) and (max-width:950px)').matches;
const mobileRendering=compactScreen()||window.matchMedia('(pointer:coarse)').matches;
const parkLayout = {
  pavilion: { baseTop: 0.72, baseBottom: -0.1 },
  water: { surfaceY: 0.08, reflectionStrength: 0.65, rippleStrength: 0.00065, rippleSpeed: 0.45 },
  personHeight: 1.7, pathWidth: 2.8, birdLength: 1.05
};
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9ced2);
scene.fog = new THREE.Fog(0xb9ced2, 1100, 36000);
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 2, 70000);
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:!mobileRendering});}
catch(error){const el=document.getElementById('error');el.style.display='grid';el.textContent='三维画布暂时无法启动，请关闭其他大型三维页面后重新打开。';throw error;}
renderer.setPixelRatio(Math.min(devicePixelRatio,mobileRendering?1.25:1.6));renderer.setSize(innerWidth, innerHeight);renderer.outputEncoding=THREE.sRGBEncoding;
document.body.prepend(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();const el=document.getElementById('error');el.style.display='grid';el.textContent='三维画布正在恢复，请稍候。';});
renderer.domElement.addEventListener('webglcontextrestored',()=>{document.getElementById('error').style.display='none';document.getElementById('error').textContent='';});
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping=true;controls.dampingFactor=.065;controls.minDistance=5;controls.maxDistance=3800;controls.maxPolarAngle=Math.PI/2-.015;
controls.touches.ONE=THREE.TOUCH.ROTATE;controls.touches.TWO=THREE.TOUCH.DOLLY_PAN;
const hemi=new THREE.HemisphereLight(0xe1edf0,0x65704c,1.0);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0d3,1.1);sun.position.set(-250,500,150);scene.add(sun);
const warmLights=[], waterMeshes=[], labels=[], walkers=[], birds=[], flowParticles=[];
let reflector=null,waterSeconds=0,lastTime=null,walkerTime=0,birdTime=0,nightMode=false,dayTransition=null,viewTransition=null;
let tourRunning=false,tourPaused=false,tourIndex=0,tourWait=0,selectedLabel=null,flowVisible=true,pausedWalkers=false,pausedBirds=false;
let audioContext=null,musicGain=null,musicTimer=null,musicPlaying=false,musicStep=0;
const parkStats={pathCount:0,trees:0,flowers:0,buildingCount:0};
const svgNS='http://www.w3.org/2000/svg';
const rad=Math.PI/180, eastScale=111320*Math.cos(data.origin[1]*rad);
function geo(p){return new THREE.Vector3((p[0]-data.origin[0])*eastScale,0,-(p[1]-data.origin[1])*111320);}
function feature(id){return data.features.find(f=>f.id===id);}
function coords(f){return f.coordinates.map(geo);}
function polygonContains(x,z,points){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside;}return inside;}
function polygonShape(points){const s=new THREE.Shape();points.forEach((p,i)=>i?s.lineTo(p.x,-p.z):s.moveTo(p.x,-p.z));s.closePath();return s;}
function addPolygon(points,y,mat,parent=scene){const g=new THREE.ShapeGeometry(polygonShape(points));g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,mat);m.position.y=y;parent.add(m);return m;}
function ribbon(points,width,y,mat,parent=scene){const vertices=[],indices=[];for(let i=0;i<points.length;i++){const p=points[i],prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)];const t=next.clone().sub(prev).normalize(),normal=new THREE.Vector3(-t.z,0,t.x).multiplyScalar(width/2);for(const side of [-1,1])vertices.push(p.x+normal.x*side,y===null?hillHeight(p.x+normal.x*side,p.z+normal.z*side)+.12:y,p.z+normal.z*side);if(i<points.length-1){const n=i*2;indices.push(n,n+1,n+2,n+1,n+3,n+2);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);parent.add(m);return m;}
function line(points,color,width=.1,parent=scene){const path=new THREE.CatmullRomCurve3(points,false,'centripetal');const mesh=new THREE.Mesh(new THREE.TubeGeometry(path,Math.min(240,points.length*4),width,5,false),material(color));parent.add(mesh);return mesh;}
const mainWaterData=data.waters.find(w=>w.id==='1748149');
const mainOuter=mainWaterData.rings.find(r=>r.role==='outer').coordinates.map(geo);
const mainHoles=mainWaterData.rings.filter(r=>r.role==='inner').map(r=>r.coordinates.map(geo));
const otherWater=data.features.filter(f=>f.tags.natural==='water').map(f=>coords(f));
function inMainWater(x,z){return polygonContains(x,z,mainOuter)&&!mainHoles.some(p=>polygonContains(x,z,p));}
function inWater(x,z){return inMainWater(x,z)||otherWater.some(p=>polygonContains(x,z,p));}
const parkBoundary=coords(data.features.find(f=>f.tags.name==='黑龙潭公园'));
const roadWays=data.features.filter(f=>f.tags.highway==='footway'&&f.tags.bridge!=='yes').map(f=>({feature:f,points:coords(f)})).filter(w=>w.points.every(p=>p.z>-820&&p.z<225&&p.x>-245&&p.x<300));
function nearPath(x,z,distance){return roadWays.some(w=>w.points.some((a,i)=>{if(i===0)return false;const b=w.points[i-1],dx=b.x-a.x,dz=b.z-a.z;const t=THREE.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<distance;}));}
const xiangshanRidge=[[-1050,0],[-880,12],[-730,65],[-580,145],[-460,220],[-370,240],[-265,216],[-195,227],[-112,268],[-45,261],[30,198],[105,98],[195,34],[300,0]];
function ridgeHeight(z){
  if(z<=xiangshanRidge[0][0]||z>=xiangshanRidge[xiangshanRidge.length-1][0])return 0;
  let i=1;while(xiangshanRidge[i][0]<z)i++;
  const a=xiangshanRidge[i-1],b=xiangshanRidge[i],t=THREE.MathUtils.smoothstep((z-a[0])/(b[0]-a[0]),0,1);
  return THREE.MathUtils.lerp(a[1],b[1],t);
}
function hillHeight(x,z){
  // 用户侧影中的长背、浅鞍部和较集中的前峰；仅依照片提炼，不冒称DEM。
  const height=ridgeHeight(z);if(!height||x<82)return 0;
  const head=THREE.MathUtils.smoothstep(z,-270,-70),crest=THREE.MathUtils.lerp(365,280,head);
  const foot=82+Math.max(0,-z-180)*.065;
  let section;
  if(x<=crest){const t=THREE.MathUtils.clamp((x-foot)/(crest-foot),0,1);section=Math.pow(Math.sin(t*Math.PI/2),1.7);}
  else {const t=THREE.MathUtils.clamp((x-crest)/600,0,1);section=Math.pow(Math.cos(t*Math.PI/2),1.4);}
  const folds=(Math.sin(x*.034+z*.017)+.45*Math.sin(z*.061-x*.023))*3.4*Math.sin(Math.PI*section);
  const trunk=23*Math.exp(-Math.pow((x-155)/48,2)-Math.pow((z-143)/125,2));
  return Math.max(0,height*section+folds+trunk);
}
let seed=20261211;function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
function buildGround(){
  const base=new THREE.Mesh(new THREE.PlaneGeometry(1450,2100),material(0x6f805b));base.rotation.x=-Math.PI/2;base.position.set(160,-.35,-250);base.name='terrain-base';scene.add(base);
  addPolygon(parkBoundary,-.08,material(0x7d8e67));
  const g=new THREE.PlaneGeometry(1100,1500,138,188);g.rotateX(-Math.PI/2);g.translate(590,0,-350);const a=g.attributes.position,colors=[];
  const green=new THREE.Color(0x40573b),rock=new THREE.Color(0x99846a),low=new THREE.Color(0x526c44);
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),z=a.getZ(i),h=hillHeight(x,z);a.setY(i,h-.2);
    const slope=Math.hypot(hillHeight(x+3,z)-hillHeight(x-3,z),hillHeight(x,z+3)-hillHeight(x,z-3))/6;
    const patch=(Math.sin(x*.048+Math.sin(z*.019)*2)+Math.sin(z*.075-x*.023)+2)/4;
    const exposed=THREE.MathUtils.smoothstep(slope,.45,1.3)*THREE.MathUtils.smoothstep(patch,.45,.85)*.72;
    const c=green.clone().lerp(low,THREE.MathUtils.clamp(1-h/90,0,1)).lerp(rock,exposed);colors.push(c.r,c.g,c.b);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();const hill=new THREE.Mesh(g,material(0xffffff,{vertexColors:true}));hill.name='xiangshan-slope';scene.add(hill);
}
function buildWater(){
  const s=polygonShape(mainOuter);mainHoles.forEach(p=>{const h=new THREE.Path();p.forEach((v,i)=>i?h.lineTo(v.x,-v.z):h.moveTo(v.x,-v.z));h.closePath();s.holes.push(h);});
  const geometry=new THREE.ShapeGeometry(s);geometry.rotateX(-Math.PI/2);
  const plain=new THREE.Mesh(geometry,material(0x477f79,{roughness:.3,metalness:.15,side:THREE.DoubleSide}));plain.position.y=.08;plain.name='water';scene.add(plain);waterMeshes.push(plain);
  if(THREE.Reflector){
    const shader={uniforms:{color:{value:new THREE.Color(0x477f79)},tDiffuse:{value:null},textureMatrix:{value:null},time:{value:0},strength:{value:parkLayout.water.reflectionStrength},ripple:{value:parkLayout.water.rippleStrength},speed:{value:parkLayout.water.rippleSpeed}},
      vertexShader:'uniform mat4 textureMatrix;varying vec4 refUv;varying vec3 wp;void main(){refUv=textureMatrix*vec4(position,1.);wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform sampler2D tDiffuse;uniform vec3 color;uniform float time,strength,ripple,speed;varying vec4 refUv;varying vec3 wp;void main(){float phase=time*speed;vec2 d=vec2(sin(wp.z*.38-phase)+.3*sin(wp.x*.7+phase),cos(wp.x*.4+wp.z*.3-phase))*ripple;vec2 uv=refUv.xy/refUv.w+d;vec3 ref=texture2D(tDiffuse,clamp(uv,vec2(.001),vec2(.999))).rgb;float f=pow(1.-clamp(normalize(cameraPosition-wp).y,0.,1.),3.);vec3 c=mix(color,ref,strength*(.55+.45*f));float wave=pow(max(0.,sin(wp.z*2.-phase*2.+sin(wp.x*.4))),36.);c+=vec3(.012,.018,.017)*wave;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'};
    // Reflector以自身局部+Z作为镜面法线；用XY几何并旋转对象，不能只旋转顶点。
    const reflectionSize=mobileRendering?512:768;
    reflector=new THREE.Reflector(geometry.clone().rotateX(Math.PI/2),{textureWidth:reflectionSize,textureHeight:reflectionSize,clipBias:.003,multisample:0,shader});reflector.rotation.x=-Math.PI/2;reflector.position.y=.085;reflector.name='water-reflection';scene.add(reflector);reflector.visible=!mobileRendering;plain.visible=mobileRendering;
  }
  otherWater.forEach(p=>{const m=addPolygon(p,.07,material(0x477f79,{roughness:.3,metalness:.1}));waterMeshes.push(m);});
  const river=coords(feature('995096376'));ribbon(river,6.5,.07,material(0x477f79,{roughness:.3})).name='yuhe-outflow';
  // 采用地图河道线位连接南端出水口与下游水面，不把五孔桥当成唯一出水口。
  for(const f of data.features.filter(f=>f.tags.waterway&&/玉河/.test(f.tags.name||'')&&f.id!=='995096376')){const pts=coords(f).filter(p=>p.z<1040);if(pts.length>1)ribbon(pts,4,.065,material(0x477f79));}
  const bankMat=material(0x9b9984);
  [mainOuter,...mainHoles,...otherWater].forEach(p=>line(p,0x92917a,.28));
  ribbon(river,8,.015,bankMat); // river surface remains above its banks' base.
}
const bridgePoints=coords(feature('129476846'));
const bridgeStart=bridgePoints[0],bridgeEnd=bridgePoints[bridgePoints.length-1];
const bridgeCenter=bridgeStart.clone().add(bridgeEnd).multiplyScalar(.5);
const bridgeAngle=-Math.atan2(bridgeEnd.z-bridgeStart.z,bridgeEnd.x-bridgeStart.x);
function buildFiveArchBridge(){
  const bridge=new THREE.Group();bridge.name='five-arch-bridge';bridge.position.copy(bridgeCenter);bridge.rotation.y=bridgeAngle;scene.add(bridge);
  const span=42,half=span/2,width=3.5,top=x=>1.0+4*(1-Math.pow(x/half,2));
  const outline=new THREE.Shape();outline.moveTo(-half,-.8);outline.lineTo(half,-.8);for(let i=64;i>=0;i--){const x=-half+span*i/64;outline.lineTo(x,top(x));}outline.closePath();
  const centers=[-16,-8.2,0,8.2,16],radii=[2.25,3.05,3.8,3.05,2.25];
  centers.forEach((x,i)=>{const r=radii[i],h=new THREE.Path();h.moveTo(x-r,-.7);h.lineTo(x-r,.1);h.absarc(x,.1,r,Math.PI,0,true);h.lineTo(x+r,-.7);h.closePath();outline.holes.push(h);});
  const stone=material(0xbab7a2,{side:THREE.DoubleSide}),rail=material(0xd9d4bd);
  const body=new THREE.Mesh(new THREE.ExtrudeGeometry(outline,{depth:width,bevelEnabled:false,curveSegments:20}),stone);body.position.z=-width/2;body.name='five-arch-masonry';bridge.add(body);
  centers.forEach((x,i)=>{for(const side of [-1,1]){const curve=new THREE.EllipseCurve(x,.1,radii[i]+.07,radii[i]+.07,0,Math.PI,false);const pts=curve.getPoints(25).map(p=>new THREE.Vector3(p.x,p.y,side*(width/2+.04)));line(pts,0xe0dbc5,.09,bridge);}});
  const total=bridgeStart.distanceTo(bridgeEnd),end=total/2;
  for(const side of [-1,1])block(bridge,end-half,1.05,width,side*(half+(end-half)/2),.525,0,stone);
  const deckY=x=>Math.abs(x)<=half?top(x):1.05;
  for(const side of [-1,1]){
    const points=Array.from({length:89},(_,i)=>{const x=-end+total*i/88;return new THREE.Vector3(x,deckY(x)+1.0,side*(width/2-.15));});line(points,0xd9d4bd,.065,bridge);
    for(let i=0;i<=44;i++){const x=-end+total*i/44,y=deckY(x);block(bridge,.16,1.03,.16,x,y+.515,side*(width/2-.15),rail);const cap=new THREE.Mesh(new THREE.SphereGeometry(.13,7,5),rail);cap.position.set(x,y+1.1,side*(width/2-.15));bridge.add(cap);}
  }
  bridge.userData={mapLength:total,archSpan:span,deckY};return bridge;
}
const pavilionPolygon=coords(feature('129476847'));
const pavilionCenter=new THREE.Vector3();pavilionPolygon.slice(0,-1).forEach(p=>pavilionCenter.add(p));pavilionCenter.divideScalar(pavilionPolygon.length-1);
function buildPavilion(){
  const group=new THREE.Group();group.name='deyue-pavilion';group.position.copy(pavilionCenter);group.position.y=-.1;group.scale.set(3.8,1.75,3.8);
  // 下层屋檐宽约15.8，含台基楼高约15.6；按照片高宽关系估计，不写成实测。
  group.rotation.y=-.59;scene.add(group);block(group,3.4,.82,3.2,0,.41,0,material(0xafa58d));addPavilionArchitecture();
  const c=coords(feature('129476739'));ribbon(c,2.3,1.25,material(0xc1bba6));for(const side of [-1,1]){const offset=new THREE.Vector3(c[1].z-c[0].z,0,c[0].x-c[1].x).normalize().multiplyScalar(side);const railPts=c.map(p=>p.clone().add(offset).setY(2.15));line(railPts,0xd6d1bb,.07);for(let i=0;i<=9;i++){const p=c[0].clone().lerp(c[1],i/9).add(offset);block(scene,.16,.9,.16,p.x,1.7,p.z,material(0xd6d1bb));}}
  [[-1,1.5,1.3],[1,1.5,1.3],[0,4.1,1.05],[0,6.2,.8]].forEach(p=>{const l=new THREE.PointLight(0xffbd70,0,25,1.7);l.position.fromArray(p);group.add(l);warmLights.push(l);});
  return group;
}
function buildPaths(){const mat=material(0xb5aa8b,{side:THREE.DoubleSide});roadWays.forEach(w=>{const points=[];for(let i=1;i<w.points.length;i++){const a=w.points[i-1],b=w.points[i],steps=Math.max(1,Math.ceil(a.distanceTo(b)/3));for(let j=0;j<steps;j++)points.push(a.clone().lerp(b,j/steps));}points.push(w.points[w.points.length-1]);ribbon(points,parkLayout.pathWidth,null,mat);parkStats.pathCount++;});
  for(const f of data.features.filter(f=>f.tags.bridge==='yes'&&!['129476846','129476739'].includes(f.id))){const p=coords(f);if(p.some(v=>v.z<-820||v.z>240))continue;ribbon(p,3.0,.9,material(0xbcb69f));for(const side of [-1,1]){const t=p[p.length-1].clone().sub(p[0]).normalize(),n=new THREE.Vector3(-t.z,0,t.x).multiplyScalar(side*1.3);line(p.map(v=>v.clone().add(n).setY(1.9)),0xd0cab5,.065);}}
}
const buildingFootprints=data.features.filter(f=>f.tags.building&&f.tags.location!=='underground'&&f.id!=='129476847').map(f=>({f,points:coords(f)})).filter(o=>o.points.every(p=>p.x>-230&&p.x<175&&p.z>-800&&p.z<1060));
function buildOtherBuildings(){for(const {f,points} of buildingFootprints){const nearPark=points.some(p=>polygonContains(p.x,p.z,parkBoundary));if(!nearPark&&points[0].z<500)continue;
  const bounds=new THREE.Box3().setFromPoints(points),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());if(size.x>70||size.z>70)continue;
  const h=f.tags.name==='五凤楼'?9:4.0;const group=new THREE.Group();group.position.copy(center);group.name='map-building-'+f.id;const groundLevels=points.map(p=>hillHeight(p.x,p.z)),baseY=Math.max(...groundLevels);group.position.y=baseY;scene.add(group);if(baseY>1){const foundation=baseY-Math.min(...groundLevels)+.8;block(group,size.x,foundation,size.z,0,-foundation/2,0,material(0x8e8c73));}
  const local=points.map(p=>p.clone().sub(center));const shape=polygonShape(local),g=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});g.rotateX(-Math.PI/2);group.add(new THREE.Mesh(g,material(nearPark?0xb4ac8d:0xb2a486)));
  const roof=addCurvedRoof(group,size.x+1.4,size.z+1.4,h,1.5,material(0x424b45,{side:THREE.DoubleSide}));
  if(f.tags.name==='五凤楼'){addCurvedRoof(group,size.x*.78,size.z*.78,h+2.3,1.7,material(0x424b45,{side:THREE.DoubleSide}));}
  for(let x=-size.x/2+1;x<size.x/2;x+=2){block(group,.9,1.3,.1,x,h*.58,size.z/2+.04,material(0x4c4f3e));}
  parkStats.buildingCount++;
}}
function batchMapBuildings(){
  const batches=new Map();
  scene.children.filter(o=>o.name.startsWith('map-building-')).forEach(group=>{
    group.updateMatrixWorld(true);group.traverse(o=>{
      if(!o.isMesh&&!o.isLineSegments)return;
      const key=(o.isLineSegments?'line':'mesh')+o.material.color.getHexString();
      if(!batches.has(key))batches.set(key,{material:o.material,line:o.isLineSegments,positions:[],normals:[]});
      const batch=batches.get(key),g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld);
      batch.positions.push(...g.attributes.position.array);if(g.attributes.normal)batch.normals.push(...g.attributes.normal.array);g.dispose();
    });
    scene.remove(group);
  });
  for(const batch of batches.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(batch.positions,3));if(batch.normals.length)g.setAttribute('normal',new THREE.Float32BufferAttribute(batch.normals,3));const mesh=batch.line?new THREE.LineSegments(g,batch.material):new THREE.Mesh(g,batch.material);mesh.name='map-buildings-batched';scene.add(mesh);}
}
function treeBlocksView(x,z){
  return viewStations.slice(0,4).some(v=>{
    const a=new THREE.Vector3(...v.position),b=new THREE.Vector3(...v.target),dx=b.x-a.x,dz=b.z-a.z;
    const t=THREE.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
    return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<11;
  });
}
function buildTreesAndFlowers(){
  const locations=[];
  // 优先沿水岸补足乔木层次，避免只有远处山坡有树、潭边反而空旷。
  for(const ring of [mainOuter,...mainHoles])for(let i=1;i<ring.length;i++){
    const a=ring[i-1],b=ring[i],distance=a.distanceTo(b),count=Math.floor(distance/9);
    for(let j=0;j<count;j++){const p=a.clone().lerp(b,(j+.5)/count);let placed=false;
      for(let attempt=0;attempt<12&&!placed;attempt++){const angle=random()*Math.PI*2,r=5+random()*6,x=p.x+Math.cos(angle)*r,z=p.z+Math.sin(angle)*r;
        if(inWater(x,z)||nearPath(x,z,3.2)||treeBlocksView(x,z)||Math.hypot(x-pavilionCenter.x,z-pavilionCenter.z)<14||buildingFootprints.some(o=>polygonContains(x,z,o.points)))continue;
        if(locations.some(t=>Math.hypot(t.x-x,t.z-z)<5))continue;
        locations.push({x,z,y:hillHeight(x,z),h:7+random()*7,t:random()});placed=true;
      }
    }
  }
  for(let i=0;i<14000&&locations.length<1350;i++){const x=-230+random()*760,z=-800+random()*1080;const h=hillHeight(x,z);if(x>140||polygonContains(x,z,parkBoundary)){if(inWater(x,z)||nearPath(x,z,3.1)||treeBlocksView(x,z))continue;if(buildingFootprints.some(b=>polygonContains(x,z,b.points)))continue;if(polygonContains(x,z,pavilionPolygon))continue;if(Math.hypot(x-pavilionCenter.x,z-pavilionCenter.z)<13)continue;if(x<145&&random()>.35)continue;locations.push({x,z,y:h,h:7+random()*8,t:random()});}}
  const treeGroup=new THREE.Group();treeGroup.name='shore-vegetation';scene.add(treeGroup);
  const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.3,.48,1,6),material(0x6e6147),locations.length);
  const crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),material(0xffffff,{flatShading:true}),locations.length*3);
  const dummy=new THREE.Object3D(),colors=[0x3c5945,0x586a45,0x707948,0x8c8c51,0x455f4c];
  locations.forEach((t,i)=>{dummy.position.set(t.x,t.y+t.h*.35,t.z);dummy.scale.set(1,t.h*.7,1);dummy.rotation.set(0,t.t*6,0);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
    for(let j=0;j<3;j++){const r=t.h*(.26-j*.035);dummy.position.set(t.x+Math.sin(i+j)*r*.3,t.y+t.h*(.57+j*.13),t.z+Math.cos(i+j)*r*.3);dummy.scale.set(r,r*1.15,r);dummy.updateMatrix();crowns.setMatrixAt(i*3+j,dummy.matrix);crowns.setColorAt(i*3+j,new THREE.Color(colors[(i+j)%colors.length]));}});
  treeGroup.add(trunks,crowns);parkStats.trees=locations.length;
  // 分散的低矮花境，按人体尺度制作，不再用大块花毯围住整片潭水。
  const flowers=[];for(const w of roadWays){if(w.points[0].z<-120||w.points[0].z>130)continue;for(let i=1;i<w.points.length;i++){const a=w.points[i-1],b=w.points[i],length=a.distanceTo(b);if(length>100)continue;const tangent=b.clone().sub(a).normalize(),normal=new THREE.Vector3(-tangent.z,0,tangent.x);for(let j=0;j<length*5;j++){const p=a.clone().lerp(b,random()).addScaledVector(normal,(random()>.5?1:-1)*(2+random()*1.8));if(!inWater(p.x,p.z)&&!nearPath(p.x,p.z,1.7)&&!buildingFootprints.some(o=>polygonContains(p.x,p.z,o.points)))flowers.push(p);}}}
  const flowerMesh=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),material(0xffffff),flowers.length);flowers.forEach((p,i)=>{dummy.position.set(p.x,.22+random()*.15,p.z);dummy.scale.set(.13,.08,.13);dummy.rotation.set(0,random()*6,0);dummy.updateMatrix();flowerMesh.setMatrixAt(i,dummy.matrix);flowerMesh.setColorAt(i,new THREE.Color([0xd496aa,0xb6a7c4,0xd9c987][i%3]));});flowerMesh.name='lakeside-flower-beds';scene.add(flowerMesh);parkStats.flowers=flowers.length;
}
function buildHillForest(){
  // 冠层以连续斑块覆盖山坡；保留陡岩和沟谷，避免均匀点树像人工果园。
  const patches=[];
  for(let z=-900;z<270;z+=8.2)for(let x=96;x<940;x+=8.2){
    const px=x+(random()-.5)*6,pz=z+(random()-.5)*6,h=hillHeight(px,pz);
    if(h<9||inWater(px,pz)||nearPath(px,pz,3)||treeBlocksView(px,pz))continue;
    const slope=Math.hypot(hillHeight(px+3,pz)-hillHeight(px-3,pz),hillHeight(px,pz+3)-hillHeight(px,pz-3))/6;
    const patch=(Math.sin(px*.048+Math.sin(pz*.019)*2)+Math.sin(pz*.075-px*.023)+2)/4;
    if(slope>.7&&patch>.63&&random()<.76)continue;
    patches.push({x:px,z:pz,h,r:4.4+random()*1.8,t:random()});
  }
  const mesh=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),material(0xffffff,{flatShading:true}),patches.length),dummy=new THREE.Object3D();
  const shades=[0x314f36,0x405b38,0x4c663b,0x5d7041,0x425c35,0x6b7847];
  patches.forEach((p,i)=>{dummy.position.set(p.x,p.h+p.r*.55,p.z);dummy.scale.set(p.r,p.r*(.8+p.t*.35),p.r);dummy.rotation.set(p.t*.2,p.t*6,.08*Math.sin(i));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(shades[Math.floor(p.t*shades.length)]));});
  mesh.name='xiangshan-forest-canopy';scene.add(mesh);parkStats.forestCanopies=patches.length;
}
function buildMountains(){
  const group=new THREE.Group();group.name='yulong-distant-silhouette';group.position.set(-4700,0,-22700);scene.add(group);
  // 按远景角度建独立山脊，未使用实测DEM。远山保持公里级距离，不能在公园里走到。
  const peaks=[[-10000,600],[-8400,1200],[-6600,1700],[-5000,2000],[-3600,1800],[-2000,2500],[-800,2900],[0,3180],[900,2900],[1800,2650],[3000,2300],[4400,1800],[6200,1350],[8200,700]];
  function face(a,b,c,color){const snow=color===0xe7eee7||color===0xd6e2e1;const points=[a,b,c].map(p=>snow?[p[0],p[1]+7,p[2]+12]:p);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));g.computeVertexNormals();group.add(new THREE.Mesh(g,material(color,{side:THREE.DoubleSide,flatShading:true,polygonOffset:snow,polygonOffsetFactor:-2,polygonOffsetUnits:-5})));}
  for(let i=0;i<peaks.length-1;i++){const [x,h]=peaks[i],[xx,hh]=peaks[i+1],a=[x,h,0],b=[xx,hh,0],c=[x-350,0,1300],d=[xx+350,0,1300];face(a,b,c,i%2?0x7d929b:0x8d9fa5);face(b,d,c,0x6e8994);if(Math.max(h,hh)>1850){const s=[x-100,h*.78,280],t=[xx,hh*.75,300];face(a,b,s,0xe7eee7);face(b,t,s,0xd6e2e1);}}
  // 远处低山衔接天际，不用贴近湖面的巨大垂直山墙。
  const foothills=[[-14000,0,1400],[-10000,1200,1400],[-4000,900,1400],[3000,1500,1400],[10000,500,1400]];for(let i=0;i<foothills.length-1;i++)face(foothills[i],foothills[i+1],[foothills[i][0],0,3000],0x7e948b);
}
function pathRoute(points){const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+points[i-1].distanceTo(points[i]));return{points,lengths,length:lengths[lengths.length-1]};}
function routePoint(route,distance){const d=THREE.MathUtils.clamp(distance,0,route.length);let i=1;while(i<route.lengths.length-1&&route.lengths[i]<d)i++;const a=route.points[i-1],b=route.points[i],t=(d-route.lengths[i-1])/(route.lengths[i]-route.lengths[i-1]||1);return{point:a.clone().lerp(b,t),tangent:b.clone().sub(a).normalize()};}
function routeClearOfWater(route){
  if(route.points.some(p=>inWater(p.x,p.z)))return false;
  const rings=[mainOuter,...mainHoles,...otherWater];
  for(let i=1;i<route.points.length;i++){
    const a=route.points[i-1],b=route.points[i],dx=b.x-a.x,dz=b.z-a.z;
    const midpoint=a.clone().lerp(b,.5);if(inWater(midpoint.x,midpoint.z))return false;
    for(const ring of rings)for(let j=0;j<ring.length;j++){
      const c=ring[j],d=ring[(j+1)%ring.length],ex=d.x-c.x,ez=d.z-c.z,denom=dx*ez-dz*ex;
      if(Math.abs(denom)<1e-8)continue;
      const t=((c.x-a.x)*ez-(c.z-a.z)*ex)/denom,u=((c.x-a.x)*dz-(c.z-a.z)*dx)/denom;
      if(t>1e-6&&t<1-1e-6&&u>=0&&u<=1)return false;
    }
  }
  return true;
}
function buildWalkers(){const routes=roadWays.map(w=>pathRoute(w.points)).filter(r=>r.length>25&&r.length<500&&r.points.some(p=>p.z>-150&&p.z<180)).filter(routeClearOfWater);const colors=[0x997953,0x516a78,0xb35d4c,0xc2b28b,0x5e7160,0x7d6a83];
  for(let i=0;i<32&&routes.length;i++){const walker=createParkWalker(colors[i%colors.length]);walker.group.name='park-walker-'+i;walker.group.scale.setScalar(parkLayout.personHeight/1.6);walker.route=routes[i%routes.length];walker.offset=random()*walker.route.length;walker.speed=.85+random()*.4;scene.add(walker.group);walkers.push(walker);}
  for(let i=0;i<6;i++){const walker=createParkWalker(colors[i]);walker.group.name='bridge-walker-'+i;walker.group.scale.setScalar(parkLayout.personHeight/1.6);walker.route=pathRoute([bridgeStart.clone(),bridgeEnd.clone()]);walker.offset=(i+.5)/6*walker.route.length;walker.speed=.8+i*.07;walker.bridge=true;scene.add(walker.group);walkers.push(walker);}
}
function buildBirds(){let tries=0;while(birds.length<14&&tries++<1000){const x=-65+random()*150,z=-40+random()*200;if(!inMainWater(x,z))continue;const rx=2+random()*3,rz=2+random()*3;let safe=true;for(let j=0;j<50;j++){const a=j/50*Math.PI*2;if(!inMainWater(x+rx*Math.cos(a),z+rz*Math.sin(a)))safe=false;}if(!safe)continue;
  const bird=createParkBird();bird.group.name='park-waterbird-'+birds.length;bird.group.scale.setScalar(.9);bird.center=new THREE.Vector3(x,0,z);bird.rx=rx;bird.rz=rz;bird.phase=random()*6;bird.index=birds.length;scene.add(bird.group);birds.push(bird);}}
const outflowRoute=pathRoute(coords(feature('995096376')));
function buildFlow(){const mat=new THREE.MeshBasicMaterial({color:0xa3d4cf,transparent:true,opacity:.5,depthWrite:false});const geometry=new THREE.ConeGeometry(.35,1.8,3);geometry.rotateX(Math.PI/2);for(let i=0;i<34;i++){const m=new THREE.Mesh(geometry,mat);m.name='water-flow-marker';scene.add(m);flowParticles.push({mesh:m,offset:i*outflowRoute.length/34});}}
const viewStations=[
  {name:'楼桥映雪',caption:'得月楼与五孔桥 · 远处玉龙雪山',position:[58,10,110],target:[18,5,12]},
  {name:'得月楼',caption:'三重屋檐 · 临水台基与连接通道',position:[24,8,30],target:[pavilionCenter.x,5,pavilionCenter.z]},
  {name:'五孔桥',caption:'桥拱、石栏与游人 · 统一近景尺度',position:[bridgeCenter.x+8,8,bridgeCenter.z+38],target:[bridgeCenter.x,2.3,bridgeCenter.z]},
  {name:'沿岸散步',caption:'循岸线漫步 · 观察行人与树木比例',position:[-28,7,30],target:[-58,2,0]},
  {name:'玉河溯源',caption:'潭水由南端出园，沿玉河流向丽江古城',position:[190,320,580],target:[-30,0,180]},
  {name:'全园俯瞰',caption:'狭长水域、岛岸与步道 · 社区地图坐标参考',position:[520,780,650],target:[-40,0,-210]},
  {name:'象山侧影',caption:'依照片提炼长背、鞍部与前峰 · 尚待实景细化',position:[-850,195,-110],target:[260,110,-270]}
];
function stationPose(station){
  const target=new THREE.Vector3(...station.target),position=new THREE.Vector3(...station.position);
  // 竖屏横向视野更窄，按宽高比退后，保持楼桥或山体的完整构图。
  const fit=compactScreen()?THREE.MathUtils.clamp(1.05/camera.aspect,1,2.5):1;
  position.sub(target).multiplyScalar(fit).add(target);
  if(compactScreen()&&camera.aspect<1&&viewStations.indexOf(station)<3){
    // 竖屏退出近景时也抬高机位，避免退到前景树冠或屋顶后面。
    const horizontal=Math.hypot(position.x-target.x,position.z-target.z);
    position.y=Math.max(position.y,target.y+horizontal*.32);
  }
  return{target,position};
}
function closeMenu(){document.body.classList.remove('menu-open');document.getElementById('menu-toggle').setAttribute('aria-expanded','false');}
function goView(index,smooth=true){tourIndex=(index+viewStations.length)%viewStations.length;const station=viewStations[tourIndex],pose=stationPose(station);document.getElementById('station-name').textContent=station.name;document.getElementById('station-caption').textContent=station.caption;document.querySelectorAll('.view-list button').forEach((b,i)=>b.classList.toggle('active',i===tourIndex));if(smooth){viewTransition={from:camera.position.clone(),targetFrom:controls.target.clone(),to:pose.position,targetTo:pose.target,elapsed:0,duration:3.2};}else{viewTransition=null;camera.position.copy(pose.position);controls.target.copy(pose.target);controls.update();}tourWait=0;closeMenu();updateTourText();}
function updateTourText(){document.getElementById('tour-status').textContent=tourRunning?(tourIndex+1)+' / '+viewStations.length+' · '+viewStations[tourIndex].name:'循水游园';document.getElementById('tour-detail').textContent=tourRunning?(tourPaused?'已暂停，可手动观察':'镜头缓行 · 到站停留6秒'):'七处机位 · 镜头缓行与停留';document.getElementById('tour-toggle').textContent=tourRunning?(tourPaused?'继续游览':'暂停游览'):'开始游览';}
function stopTour(){tourRunning=false;tourPaused=false;viewTransition=null;updateTourText();}
function bindTour(){viewStations.forEach((v,i)=>{const b=document.createElement('button');b.innerHTML='<span>0'+(i+1)+'</span>'+v.name;b.addEventListener('click',()=>{stopTour();goView(i);});document.getElementById('view-list').append(b);});
  document.getElementById('tour-toggle').onclick=()=>{if(!tourRunning){tourRunning=true;tourPaused=false;goView(tourIndex);}else tourPaused=!tourPaused;updateTourText();};
  document.getElementById('tour-prev').onclick=()=>goView(tourIndex-1);document.getElementById('tour-next').onclick=()=>goView(tourIndex+1);document.getElementById('tour-stop').onclick=stopTour;
  controls.addEventListener('start',()=>{if(tourRunning){tourPaused=true;updateTourText();}viewTransition=null;});
  goView(0,false);
}
function addLabel(name,object,local,description,note,station){const button=document.createElement('button');button.className='label';button.type='button';button.textContent=name;button.setAttribute('aria-label','查看'+name+'简介');document.getElementById('labels').append(button);const entry={name,object,anchor:local,description,note,station,button,projected:new THREE.Vector3()};labels.push(entry);button.onclick=()=>{selectedLabel=entry;document.getElementById('info-title').textContent=name;document.getElementById('info-text').textContent=description;document.getElementById('info-note').textContent=note;document.getElementById('info-card').hidden=false;};return entry;}
function bindLabels(pavilion,bridge){
  const pavilionTop=new THREE.Box3().setFromObject(pavilion).max.y;
  const pavilionAnchor=pavilion.worldToLocal(new THREE.Vector3(pavilion.position.x,pavilionTop+0.8,pavilion.position.z));
  addLabel('得月楼',pavilion,pavilionAnchor,'三重屋檐逐层收小，楼阁临水而立。与五孔桥、潭水和远处玉龙雪山共同构成黑龙潭的代表性景观。','平面位置参考OSM得月楼轮廓；楼高和屋檐比例按实拍估计。',1);
  addLabel('五孔桥',bridge,new THREE.Vector3(0,7.0,0),'五个石拱沿桥身展开，桥与长堤分隔相连的潭水。它与得月楼旁连接岸边的窄通道分别建模。','桥线位依据地图，五孔拱跨约42米为建模估计，非实测。',2);
  const outlet=new THREE.Object3D();outlet.position.copy(outflowRoute.points[0]);scene.add(outlet);addLabel('玉河 · 流向古城',outlet,new THREE.Vector3(0,9,0),'黑龙潭泉水汇潭后沿玉河流向丽江古城。入城水系分成东、中、西三河，再分出街巷水渠。流动与平静水面上的倒影可以同时存在。','连接线位参考公开地图；流动标记表示总体方向，不代表实测流速。',4);
  document.getElementById('info-close').onclick=()=>{document.getElementById('info-card').hidden=true;selectedLabel=null;};document.addEventListener('keydown',e=>{if(e.key==='Escape')document.getElementById('info-close').click();});document.getElementById('info-look').onclick=()=>{if(selectedLabel){stopTour();goView(selectedLabel.station);}};
}
function buildMinimap(){const svg=document.getElementById('minimap');for(const points of [mainOuter,...otherWater]){const p=document.createElementNS(svgNS,'polygon');p.setAttribute('points',points.map(v=>v.x+','+v.z).join(' '));p.setAttribute('fill','#6d9d91');svg.append(p);}for(const points of mainHoles){const p=document.createElementNS(svgNS,'polygon');p.setAttribute('points',points.map(v=>v.x+','+v.z).join(' '));p.setAttribute('fill','#314b3d');svg.append(p);}for(const w of roadWays){const p=document.createElementNS(svgNS,'polyline');p.setAttribute('points',w.points.map(v=>v.x+','+v.z).join(' '));p.setAttribute('fill','none');p.setAttribute('stroke','#d0c5a0');p.setAttribute('stroke-width','1.6');svg.append(p);}const river=document.createElementNS(svgNS,'polyline');river.setAttribute('points',outflowRoute.points.map(v=>v.x+','+v.z).join(' '));river.setAttribute('stroke','#7db6a7');river.setAttribute('stroke-width','6');river.setAttribute('fill','none');svg.append(river);const dot=document.createElementNS(svgNS,'circle');dot.id='map-camera';dot.setAttribute('r','8');dot.setAttribute('fill','#efd49b');svg.append(dot);}
function bindUI(){
  document.getElementById('menu-toggle').onclick=e=>{const open=document.body.classList.toggle('menu-open');e.currentTarget.setAttribute('aria-expanded',String(open));document.body.classList.remove('map-open');document.getElementById('map-toggle').setAttribute('aria-expanded','false');document.getElementById('music-panel').hidden=true;};
  document.getElementById('menu-close').onclick=closeMenu;
  document.getElementById('map-toggle').onclick=e=>{const open=document.body.classList.toggle('map-open');e.currentTarget.setAttribute('aria-expanded',String(open));closeMenu();document.getElementById('music-panel').hidden=true;};
  document.getElementById('labels-toggle').onchange=e=>{document.getElementById('labels').hidden=!e.target.checked;};
  document.getElementById('walkers-toggle').onchange=e=>{pausedWalkers=!e.target.checked;};document.getElementById('birds-toggle').onchange=e=>{pausedBirds=!e.target.checked;};document.getElementById('flow-toggle').onchange=e=>{flowVisible=e.target.checked;};
  const reflectionToggle=document.getElementById('reflection-toggle');reflectionToggle.textContent=reflector?(reflector.visible?'关闭倒影':'开启倒影'):'倒影不可用';reflectionToggle.disabled=!reflector;
  reflectionToggle.onclick=e=>{if(!reflector)return;reflector.visible=!reflector.visible;waterMeshes[0].visible=!reflector.visible;e.target.textContent=reflector.visible?'关闭倒影':'开启倒影';};
  document.getElementById('day-night-toggle').onclick=e=>{nightMode=!nightMode;document.body.classList.toggle('night',nightMode);e.target.textContent=nightMode?'切换白天':'切换夜晚';dayTransition={elapsed:0,background:scene.background.clone(),hemi:hemi.intensity,sun:sun.intensity,warm:warmLights[0].intensity,water:waterMeshes[0].material.color.clone()};};
  document.getElementById('pure-toggle').onclick=e=>{const pure=document.body.classList.toggle('pure-scene');closeMenu();e.target.textContent=pure?'显示界面':'纯场景';};
  document.getElementById('music-open').onclick=()=>{closeMenu();document.body.classList.remove('map-open');document.getElementById('map-toggle').setAttribute('aria-expanded','false');document.getElementById('music-panel').hidden=!document.getElementById('music-panel').hidden;};document.getElementById('music-toggle').onclick=toggleMusic;document.getElementById('music-close').onclick=()=>{stopMusic();document.getElementById('music-panel').hidden=true;};document.getElementById('music-volume').oninput=e=>{if(musicGain)musicGain.gain.setTargetAtTime(Number(e.target.value)*.13,audioContext.currentTime,.15);};
  let lastWidth=innerWidth;
  window.addEventListener('resize',()=>{const width=innerWidth,height=innerHeight;camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height);if(Math.abs(width-lastWidth)>40)goView(tourIndex,false);lastWidth=width;});
  if(mobileRendering)document.getElementById('station-caption').textContent='单指旋转 · 双指缩放、平移 · 顶部打开导览';
}
function musicPhrase(){if(!musicPlaying||audioContext.state!=='running')return;const pentatonic=[220,261.63,293.66,349.23,392,440,523.25,587.33],pattern=[0,2,4,3,2,1,2,4,5,4,2,1];const now=audioContext.currentTime;for(let i=0;i<4;i++){const oscillator=audioContext.createOscillator(),gain=audioContext.createGain(),t=now+i*1.2;oscillator.type='sine';oscillator.frequency.value=pentatonic[pattern[(musicStep+i)%pattern.length]];gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.3,t+.18);gain.gain.exponentialRampToValueAtTime(.001,t+3.8);oscillator.connect(gain);gain.connect(musicGain);oscillator.start(t);oscillator.stop(t+4);}musicStep+=4;}
async function toggleMusic(){try{if(musicPlaying){stopMusic();return;}if(!audioContext){audioContext=new(window.AudioContext||window.webkitAudioContext)();musicGain=audioContext.createGain();musicGain.connect(audioContext.destination);}await audioContext.resume();musicGain.gain.setValueAtTime(Number(document.getElementById('music-volume').value)*.13,audioContext.currentTime);musicPlaying=true;musicPhrase();musicTimer=setInterval(musicPhrase,4800);document.getElementById('music-toggle').textContent='暂停';}catch(e){document.querySelector('.music p').textContent='音乐暂不可用，请重试';}}
function stopMusic(){musicPlaying=false;clearInterval(musicTimer);musicTimer=null;if(musicGain)musicGain.gain.setTargetAtTime(0,audioContext.currentTime,.12);document.getElementById('music-toggle').textContent='播放';}
function updateDay(dt){if(!dayTransition)return;const d=dayTransition;d.elapsed+=dt;const t=THREE.MathUtils.smoothstep(d.elapsed/1.2,0,1),background=new THREE.Color(nightMode?0x101f2d:0xb9ced2),water=new THREE.Color(nightMode?0x223f43:0x477f79);scene.background.copy(d.background).lerp(background,t);scene.fog.color.copy(scene.background);hemi.intensity=THREE.MathUtils.lerp(d.hemi,nightMode?.26:1,t);sun.intensity=THREE.MathUtils.lerp(d.sun,nightMode?.24:1.1,t);warmLights.forEach(l=>l.intensity=THREE.MathUtils.lerp(d.warm,nightMode?2.8:0,t));waterMeshes.forEach(m=>m.material.color.copy(d.water).lerp(water,t));if(reflector)reflector.material.uniforms.color.value.copy(d.water).lerp(water,t);if(d.elapsed>=1.2)dayTransition=null;}
function updateActivities(dt){waterSeconds+=dt;if(!pausedWalkers)walkerTime+=dt;if(!pausedBirds)birdTime+=dt;
  walkers.forEach(w=>{const total=w.route.length,d=(w.offset+walkerTime*w.speed)%(total*2),reverse=d>total,sample=routePoint(w.route,reverse?2*total-d:d);let y=hillHeight(sample.point.x,sample.point.z)+.13;if(w.bridge){const bridge=scene.getObjectByName('five-arch-bridge'),local=bridge.worldToLocal(sample.point.clone());y=bridge.userData.deckY(local.x)+.02;}w.group.position.copy(sample.point).setY(y);w.group.rotation.y=Math.atan2(sample.tangent.x,sample.tangent.z)+(reverse?Math.PI:0);const swing=Math.sin(walkerTime*w.speed*5)*.32;w.leftLeg.rotation.x=swing;w.rightLeg.rotation.x=-swing;w.leftArm.rotation.x=-swing;w.rightArm.rotation.x=swing;});
  birds.forEach(b=>{const a=b.phase+birdTime*.07,x=b.center.x+Math.cos(a)*b.rx,z=b.center.z+Math.sin(a)*b.rz;b.group.position.set(x,.08+Math.sin(birdTime*2+b.index)*.015,z);b.group.rotation.y=Math.atan2(-Math.sin(a)*b.rx,Math.cos(a)*b.rz);const phase=(birdTime+b.index*1.3)%9,flap=phase<.9?Math.sin(phase/.9*Math.PI)*Math.pow(Math.sin(phase/.9*6.28),2)*.8:0;b.wings[0].rotation.z=.1+flap;b.wings[1].rotation.z=-.1-flap;});
  flowParticles.forEach(p=>{const sample=routePoint(outflowRoute,(p.offset+waterSeconds*1.8)%outflowRoute.length);p.mesh.position.copy(sample.point).setY(.12);p.mesh.rotation.y=Math.atan2(sample.tangent.x,sample.tangent.z);p.mesh.visible=flowVisible;});if(reflector)reflector.material.uniforms.time.value=waterSeconds;
}
function updateView(dt){if(viewTransition&&!(tourRunning&&tourPaused)){const v=viewTransition;v.elapsed+=dt;const t=THREE.MathUtils.smoothstep(v.elapsed/v.duration,0,1);camera.position.copy(v.from).lerp(v.to,t);controls.target.copy(v.targetFrom).lerp(v.targetTo,t);if(v.elapsed>=v.duration)viewTransition=null;}else if(tourRunning&&!tourPaused){tourWait+=dt;if(tourWait>=6)goView(tourIndex+1);}}
function updateLabels(){
  camera.updateMatrixWorld();const placed=[];
  const blockers=[...document.querySelectorAll('.masthead,.toolbar,.tour,.panel,.map,.music,.card')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect());
  labels.forEach(l=>{
    l.object.updateWorldMatrix(true,false);l.projected.copy(l.anchor);l.object.localToWorld(l.projected);l.projected.project(camera);
    const p=l.projected,anchorX=(p.x+1)*innerWidth/2,anchorY=(1-p.y)*innerHeight/2;
    l.button.hidden=p.z>1||p.z< -1||Math.abs(p.x)>1||Math.abs(p.y)>1;
    if(l.button.hidden)return;
    const width=l.button.offsetWidth,height=l.button.offsetHeight,x=THREE.MathUtils.clamp(anchorX,width/2+8,innerWidth-width/2-8);
    let y=anchorY,box;
    for(let attempt=0;attempt<12;attempt++){
      box={left:x-width/2-4,right:x+width/2+4,top:y-height-4,bottom:y+4};
      const hit=[...placed,...blockers].some(b=>box.left<b.right&&box.right>b.left&&box.top<b.bottom&&box.bottom>b.top);
      if(!hit)break;y-=height+8;
    }
    l.button.hidden=y-height<8||y>innerHeight-8;
    if(!l.button.hidden){l.button.style.left=x+'px';l.button.style.top=y+'px';placed.push(box);}
  });
  const dot=document.getElementById('map-camera');dot.setAttribute('cx',controls.target.x);dot.setAttribute('cy',controls.target.z);
}
function animate(now){requestAnimationFrame(animate);const dt=lastTime===null?0:Math.min(.1,Math.max(0,(now-lastTime)/1000));lastTime=now;updateActivities(dt);updateDay(dt);updateView(dt);controls.update();updateLabels();renderer.render(scene,camera);}
try{buildGround();buildWater();const pavilion=buildPavilion(),bridge=buildFiveArchBridge();buildPaths();buildOtherBuildings();batchMapBuildings();buildTreesAndFlowers();buildHillForest();buildMountains();buildWalkers();buildBirds();buildFlow();bindTour();bindLabels(pavilion,bridge);buildMinimap();bindUI();animate(performance.now());}
catch(error){console.error(error);const el=document.getElementById('error');el.style.display='grid';el.textContent='场景未能启动：'+error.message+'。请检查依赖脚本与地图文件。';}
