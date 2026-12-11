/* Original sandbox film. All poses, weather and camera frames derive from t. */
'use strict';
const filmBridge=scene.getObjectByName('five-arch-bridge');
const filmRoot=document.getElementById('film');
filmRoot.prepend(renderer.domElement);
controls.enabled=false;
camera.near=.08;camera.aspect=16/9;camera.updateProjectionMatrix();
renderer.setPixelRatio(1);renderer.setSize(1920,1080,false);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
walkers.forEach(w=>w.group.visible=false);flowParticles.forEach(p=>p.mesh.visible=false);
const filmStage=new THREE.Group();filmStage.name='bridge-vigil-story';filmBridge.add(filmStage);
const fm=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.87,...extra});
const fskin=fm(0xe6bfa8),fhair=fm(0x211c1d),fcream=fm(0xe9e2d1),fred=fm(0x853b42),fteal=fm(0x668c91),fshoe=fm(0x3a3334),fgold=fm(0xbca77d);
function fsphere(parent,r,pos,mat,scale=[1,1,1]){const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,16),mat);m.position.fromArray(pos);m.scale.fromArray(scale);parent.add(m);return m;}
function fcylinder(parent,rt,rb,h,pos,mat,n=24){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,n),mat);m.position.fromArray(pos);parent.add(m);return m;}
function fsegment(parent,a,b,r,mat){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.94,start.distanceTo(end),14),mat);m.position.copy(start).add(end).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),end.sub(start).normalize());parent.add(m);return m;}
function fcurve(parent,points,r,mat){const c=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const mesh=new THREE.Mesh(new THREE.TubeGeometry(c,24,r,6,false),mat);parent.add(mesh);return mesh;}
function makeUmbrella(){
  const g=new THREE.Group();const paper=fm(0xc4a57f,{side:THREE.DoubleSide}),rib=fm(0x76604c),shaft=fm(0x694e3a);
  const points=[new THREE.Vector2(0,.31),new THREE.Vector2(.18,.28),new THREE.Vector2(.55,.14),new THREE.Vector2(1.02,-.12)];
  const canopy=new THREE.Mesh(new THREE.LatheGeometry(points,48),paper);g.add(canopy);
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;fcurve(g,[[0,.32,0],[Math.cos(a)*.5,.17,Math.sin(a)*.5],[Math.cos(a)*1.02,-.11,Math.sin(a)*1.02]],.008,rib);}
  fcylinder(g,.014,.018,1.27,[0,-.34,0],shaft,12);fsphere(g,.029,[0,.35,0],rib);
  fcurve(g,[[0,-.95,0],[0,-1.04,0],[.06,-1.08,0],[.11,-1.02,0]],.018,shaft);
  return g;
}
function makeGirl(){
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  // Pleated ankle-length skirt, short padded jacket, cloth shoes.
  const skirtGeo=new THREE.CylinderGeometry(.145,.30,.69,40,8);const pa=skirtGeo.attributes.position;
  for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i),a=Math.atan2(z,x),factor=1+.035*Math.cos(a*12);pa.setXYZ(i,x*factor,pa.getY(i),z*factor);}skirtGeo.computeVertexNormals();
  const skirt=new THREE.Mesh(skirtGeo,fteal);skirt.position.y=.54;body.add(skirt);
  const legs=[];for(const x of [-.09,.09]){const p=new THREE.Group();p.position.set(x,.59,0);body.add(p);fcylinder(p,.045,.04,.42,[0,-.21,0],fteal);fsphere(p,.085,[0,-.48,.055],fshoe,[.65,.48,1.5]);legs.push(p);}
  const jacket=fcylinder(body,.19,.155,.44,[0,1.06,0],fcream,28);jacket.scale.z=.69;
  fcylinder(body,.16,.16,.045,[0,.855,0],fgold,28).scale.z=.72;
  fcylinder(body,.062,.065,.12,[0,1.34,0],fskin,16);
  const head=new THREE.Group();head.position.set(0,1.49,0);body.add(head);
  fsphere(head,.147,[0,.025,.015],fskin,[.88,1.16,.91]);
  fsphere(head,.158,[0,.055,-.047],fhair,[.97,1.12,.81]);
  // Hair parts frame the face without hiding the eyes.
  for(const side of [-1,1]){fsphere(head,.075,[side*.096,.112,.06],fhair,[.60,.58,1]);fsphere(head,.03,[side*.132,.016,.005],fskin,[.55,1,.65]);}
  const eyes=[];for(const side of [-1,1]){const e=fsphere(head,.012,[side*.048,.046,.143],fm(0x32262a),[1,.7,.55]);eyes.push(e);fsphere(head,.003,[side*.048-.003,.049,.151],fm(0xfff3df));fcurve(head,[[side*.029,.074,.139],[side*.049,.079,.14],[side*.068,.071,.132]],.0035,fhair);}
  fsphere(head,.015,[0,.014,.154],fskin,[.65,1,1]);fcurve(head,[[-.023,-.037,.135],[0,-.033,.146],[.023,-.037,.135]],.003,fm(0xa56f6a));
  const braid=new THREE.Group();braid.position.set(0,1.47,-.13);body.add(braid);
  for(let i=0;i<9;i++)fsphere(braid,.046-i*.002,[Math.sin(i*2.9)*.015,-i*.052,0],fhair,[.8,1,.8]);
  fsphere(braid,.025,[0,-.44,0],fred,[1,.5,1]);
  const scarf=new THREE.Mesh(new THREE.TorusGeometry(.085,.035,10,32),fred);scarf.rotation.x=Math.PI/2;scarf.position.y=1.345;body.add(scarf);
  const tails=[];for(let j=0;j<2;j++){const geo=new THREE.PlaneGeometry(.09,.55,1,18);geo.translate(0,-.275,0);const tail=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x853b42,side:THREE.DoubleSide,roughness:1}));tail.position.set(j*.055-.02,1.34,-.09);body.add(tail);tails.push(tail);}
  function arm(x){const pivot=new THREE.Group();pivot.position.set(x,1.23,0);body.add(pivot);fcylinder(pivot,.068,.052,.24,[0,-.12,0],fcream);const elbow=new THREE.Group();elbow.position.y=-.23;pivot.add(elbow);fcylinder(elbow,.052,.045,.23,[0,-.115,0],fcream);fsphere(elbow,.045,[0,-.25,0],fskin,[.8,1.15,.8]);return {pivot,elbow};}
  const left=arm(-.185),right=arm(.185),umbrella=makeUmbrella();root.add(umbrella);
  // Thin collar trim and jacket buttons are visible in the intimate shots.
  for(let i=0;i<4;i++)fsphere(body,.009,[.02,.93+i*.07,.137],fgold);
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(.43,32),new THREE.MeshBasicMaterial({color:0x18282a,transparent:true,opacity:.13,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.022;root.add(shadow);
  filmStage.add(root);return {root,body,head,braid,legs,left,right,umbrella,tails,eyes,skirt};
}
const girl=makeGirl();
const loverRig=makeGirl();loverRig.umbrella.visible=false;loverRig.braid.visible=false;loverRig.tails.forEach(t=>t.visible=false);loverRig.skirt.visible=false;loverRig.legs.forEach(l=>l.visible=false);
const lover={group:loverRig.root,leftArm:loverRig.left.pivot};lover.group.scale.setScalar(1.06);
loverRig.body.traverse(o=>{if(o.isMesh&&o.material===fcream)o.material=fm(0x52606a);if(o.isMesh&&o.material===fred)o.visible=false;});
for(const x of [-.09,.09]){fcylinder(loverRig.body,.075,.065,.77,[x,.46,0],fm(0x394951));fsphere(loverRig.body,.085,[x,.06,.055],fshoe,[.7,.5,1.6]);}
const stranger=createParkWalker(0x807767);stranger.group.scale.setScalar(1.08);filmStage.add(stranger.group);
const fill=new THREE.PointLight(0xffeddd,.9,13,1.3);scene.add(fill);
const moon=new THREE.DirectionalLight(0xadc7ec,0);moon.position.set(30,120,-80);scene.add(moon);
// A seeded, seekable snowfall volume around the bridge.
const snowCount=10500,snowBase=[];let fseed=3197;
const frand=()=>{fseed=(Math.imul(1664525,fseed)+1013904223)>>>0;return fseed/4294967296;};
for(let i=0;i<snowCount;i++)snowBase.push({x:(frand()-.5)*50,y:frand()*20,z:(frand()-.5)*36,s:.7+frand()*1.2});
const snowGeo=new THREE.BufferGeometry();snowGeo.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(snowCount*3),3));
const dotCanvas=document.createElement('canvas');dotCanvas.width=32;dotCanvas.height=32;const dot=dotCanvas.getContext('2d'),gradient=dot.createRadialGradient(16,16,1,16,16,16);gradient.addColorStop(0,'rgba(255,255,255,1)');gradient.addColorStop(.35,'rgba(255,255,255,.9)');gradient.addColorStop(1,'rgba(255,255,255,0)');dot.fillStyle=gradient;dot.fillRect(0,0,32,32);
const snowTexture=new THREE.CanvasTexture(dotCanvas);
const snowMat=new THREE.PointsMaterial({color:0xf1f6f5,size:.115,map:snowTexture,transparent:true,opacity:0,depthWrite:false,sizeAttenuation:true});
const snowPoints=new THREE.Points(snowGeo,snowMat);snowPoints.frustumCulled=false;filmStage.add(snowPoints);
// A second, sparse foreground layer makes the storm read at close camera distances.
const nearSnowCount=180,nearSnowBase=Array.from({length:nearSnowCount},()=>({x:frand(),y:frand(),z:frand(),speed:.6+frand()}));
const nearSnowGeo=new THREE.BufferGeometry();nearSnowGeo.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(nearSnowCount*3),3));
const nearSnowMat=new THREE.PointsMaterial({color:0xf1f6ff,size:.052,map:snowTexture,transparent:true,opacity:0,depthWrite:false});
const nearSnow=new THREE.Points(nearSnowGeo,nearSnowMat);nearSnow.frustumCulled=false;scene.add(nearSnow);
// Snow settles on the actual arched deck; a translucent layer preserves its curve.
const snowVerts=[],snowIndices=[];
for(let i=0;i<=180;i++){const x=-38+i*76/180;for(const z of [-1.72,1.72])snowVerts.push(x,filmBridge.userData.deckY(x)+.075,z);if(i<180){let n=i*2;snowIndices.push(n,n+1,n+2,n+1,n+3,n+2);}}
const deckGeo=new THREE.BufferGeometry();deckGeo.setAttribute('position',new THREE.Float32BufferAttribute(snowVerts,3));deckGeo.setIndex(snowIndices);deckGeo.computeVertexNormals();
const snowDeckMat=fm(0xe2e9e8,{transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false});filmStage.add(new THREE.Mesh(deckGeo,snowDeckMat));
const roofSnow=[];scene.traverse(o=>{if(o.isMesh&&o.name==='curved-roof')roofSnow.push(o);});
const roofSnowMat=fm(0xe3e7df,{transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
roofSnow.forEach(o=>{const m=new THREE.Mesh(o.geometry,roofSnowMat);m.position.y=.065;m.scale.set(1.006,1,1.006);o.add(m);});
const settledSnowMat=fm(0xe2eaf2,{transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false});
// Restore the full Xiangshan ridge canopy for the location-revealing final wide shot.
if(!scene.getObjectByName('xiangshan-forest-canopy'))buildHillForest();
const venueForest=scene.getObjectByName('xiangshan-forest-canopy');
// Copy only the upper triangles of the actual instanced crowns, preserving their positions.
const crowns=scene.getObjectByName('shore-vegetation').children.find(o=>o.isInstancedMesh&&o.count>parkStats.trees);
let venueForestSnow;
for(const crownMesh of [crowns,venueForest]){
const crownSource=crownMesh.geometry.index?crownMesh.geometry.toNonIndexed():crownMesh.geometry;
const crownPositions=crownSource.attributes.position,caps=[];
for(let n=0;n<crownPositions.count;n+=3){const y=(crownPositions.getY(n)+crownPositions.getY(n+1)+crownPositions.getY(n+2))/3;if(y<.05)continue;for(let j=0;j<3;j++)caps.push(crownPositions.getX(n+j)*1.035,crownPositions.getY(n+j)*1.035+.035,crownPositions.getZ(n+j)*1.035);}
const capGeometry=new THREE.BufferGeometry();capGeometry.setAttribute('position',new THREE.Float32BufferAttribute(caps,3));capGeometry.computeVertexNormals();
const crownSnow=new THREE.InstancedMesh(capGeometry,settledSnowMat,crownMesh.count);crownSnow.instanceMatrix.copy(crownMesh.instanceMatrix);crownSnow.name='snow-on-'+crownMesh.name;scene.add(crownSnow);if(crownMesh===venueForest)venueForestSnow=crownSnow;
}
// The background buildings were batched in the sandbox: reconstruct their roof-only caps.
const buildingSnow=new THREE.Group();buildingSnow.name='snow-on-background-roofs';scene.add(buildingSnow);
for(const {f,points} of buildingFootprints){const nearPark=points.some(p=>polygonContains(p.x,p.z,parkBoundary));if(!nearPark&&points[0].z<500)continue;const bounds=new THREE.Box3().setFromPoints(points),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());if(size.x>70||size.z>70)continue;const g=new THREE.Group();g.position.copy(center);g.position.y=Math.max(...points.map(p=>hillHeight(p.x,p.z)))+.085;buildingSnow.add(g);const h=f.tags.name==='五凤楼'?9:4;addCurvedRoof(g,size.x+1.45,size.z+1.45,h,1.5,settledSnowMat);if(h===9)addCurvedRoof(g,size.x*.78,size.z*.78,h+2.3,1.7,settledSnowMat);g.children.filter(o=>o.isLineSegments).forEach(o=>g.remove(o));}
// Thick snow lines on the handrails and rounded caps on the posts.
for(const side of [-1,1]){const pts=Array.from({length:89},(_,n)=>{const x=-filmBridge.userData.mapLength/2+filmBridge.userData.mapLength*n/88;return [x,filmBridge.userData.deckY(x)+1.075,side*1.6];});fcurve(filmStage,pts,.105,settledSnowMat);for(let n=0;n<=44;n++){const x=-filmBridge.userData.mapLength/2+filmBridge.userData.mapLength*n/44;fsphere(filmStage,.165,[x,filmBridge.userData.deckY(x)+1.17,side*1.6],settledSnowMat,[1,.56,1]);}}
const umbrellaSnow=new THREE.Mesh(girl.umbrella.children[0].geometry,settledSnowMat);umbrellaSnow.position.y=.024;umbrellaSnow.scale.set(1.009,1,1.009);girl.umbrella.add(umbrellaSnow);
const footprints=[];for(let i=0;i<58;i++){const x=-i*.43,z=-.52+(i%2?-.1:.1),m=new THREE.Mesh(new THREE.CircleGeometry(.085,12),new THREE.MeshBasicMaterial({color:0x526978,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));m.scale.set(.62,1.5,1);m.rotation.x=-Math.PI/2;m.position.set(x,filmBridge.userData.deckY(x)+.089,z);filmStage.add(m);footprints.push(m);}
const saturate=v=>THREE.MathUtils.clamp(v,0,1),ease=v=>{v=saturate(v);return v*v*(3-2*v);},mix=THREE.MathUtils.lerp;
function fworld(x,y,z){return filmBridge.localToWorld(new THREE.Vector3(x,y,z));}
function fpose(actor,x,z,angle){actor.position.set(x,filmBridge.userData.deckY(x)+.03,z);actor.rotation.y=angle;}
function holdUmbrella(){
  const arm=girl.right,shoulder=arm.pivot.position.clone();
  const grip=girl.umbrella.position.clone().add(new THREE.Vector3(0,girl.umbrella.scale.x<.5?-.4:-.9,0));
  const direction=grip.sub(shoulder),distance=THREE.MathUtils.clamp(direction.length(),.04,.475),unit=direction.normalize();
  const a=(.23*.23-.25*.25+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,.23*.23-a*a));
  const bend=new THREE.Vector3(0,0,1).addScaledVector(unit,-unit.z).normalize();
  const elbow=shoulder.clone().addScaledVector(unit,a).addScaledVector(bend,h),hand=shoulder.clone().addScaledVector(unit,distance);
  arm.pivot.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),elbow.clone().sub(shoulder).normalize());
  const lower=hand.sub(elbow).normalize().applyQuaternion(arm.pivot.quaternion.clone().invert());
  arm.elbow.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),lower);
}
function girlPose(t,walk=0,wind=0,hope=0,sad=0){
  girl.body.rotation.set(sad*.055,0,wind*.015);girl.body.position.y=Math.sin(t*1.6)*.006;
  girl.head.rotation.set(sad*.21,hope*.23+Math.sin(t*.9)*.035,0);
  girl.braid.rotation.set(-.04,Math.sin(t*3.8)*wind*.28,Math.sin(t*4.5)*wind*.22);
  girl.legs.forEach((p,i)=>p.rotation.x=Math.sin(t*6+i*Math.PI)*walk*.3);
  girl.left.pivot.rotation.set(-.15-walk*.12,0,.07);girl.left.elbow.rotation.x=-.18;
  girl.right.pivot.rotation.set(-.45,0,-.12);girl.right.elbow.rotation.x=-1.15;
  girl.umbrella.position.set(.28,1.98,.10);girl.umbrella.rotation.set(.04+wind*Math.sin(t*2.3)*.055,0,-.08+wind*.08);girl.umbrella.scale.set(1,1,1);
  girl.tails.forEach((m,j)=>{const a=m.geometry.attributes.position;for(let i=0;i<a.count;i++){const y=-Math.floor(i/2)/18*.55;const d=-y/.55;a.setXYZ(i,(i%2?1:-1)*.045+wind*Math.sin(t*4-d*4+j)*d*.1,y,Math.sin(t*3-d*5+j)*wind*d*.1-d*.035);}a.needsUpdate=true;m.geometry.computeVertexNormals();});
  const blink=Math.pow(Math.max(0,Math.cos(t*1.7)),32);girl.eyes.forEach(e=>e.scale.y=.7*(1-.85*blink));
}
function theme(kind,snow){
  const night=kind==='night',memory=kind==='memory',wind=kind==='wind';
  scene.background.set(night?(snow?0x142c43:0x152839):memory?0xd6c8b0:wind?0x9aadb2:0xbacdd0);scene.fog.color.copy(scene.background);scene.fog.near=snow?24:650;scene.fog.far=snow?330:21000;
  hemi.intensity=night?(snow?.29:.12):memory?.92:.95;sun.intensity=night?.025:memory?1.2:wind?.64:.92;
  sun.color.set(memory?0xffd7a1:0xffefda);moon.intensity=night?(snow?.48:.13):0;fill.intensity=night?1.65:.9;
  warmLights.forEach(l=>l.intensity=night?4.2:0);
  const water=new THREE.Color(night?0x193840:snow?0x526e78:memory?0x66817b:0x4a7d7c);waterMeshes.forEach(m=>m.material.color.copy(water));
  if(reflector){reflector.material.uniforms.color.value.copy(water);reflector.material.uniforms.strength.value=night?.46:.6;}
}
const filmShots=[
  {start:0,end:3,cam:[4.2,7.4,3.2],to:[3.5,7.05,2.9],target:[0,6.15,-.1]},
  {start:3,end:6,cam:[5.2,7.3,3.2],to:[4.6,7.25,3.0],target:[0,6.1,-.45]},
  {start:6,end:9,cam:[5.7,7.6,4.2],to:[6.6,7.9,4.6],target:[-.5,6.05,-.45]},
  {start:9,end:16,cam:[4.5,7.0,2.9],to:[3.9,6.9,2.6],target:[0,6.05,-.45]},
  {start:16,end:30,cam:[4.2,7.2,3.65],to:[3.05,7.05,2.85],target:[0,6.2,-.45]},
  {start:30,end:34,cam:[-6,8.2,8],to:[-12,9.3,11],target:[-5,5.5,-.5]},
  {start:34,end:40,cam:[2,6.8,5],to:[28,17,50],target:[-4,4.7,-6]}
];
function renderFilm(t){
  t=THREE.MathUtils.clamp(t,0,39.999);const i=filmShots.findIndex(s=>t>=s.start&&t<s.end),shot=filmShots[Math.max(0,i)],u=ease((t-shot.start)/(shot.end-shot.start));
  const snow=t>=16;theme(t<3?'memory':t>=9?'night':t>=6?'wind':'day',snow);
  girl.root.visible=t<34;lover.group.visible=t<3;stranger.group.visible=t>=4&&t<5.9||t>=11&&t<14.2;
  venueForest.visible=i===6;venueForestSnow.visible=i===6;
  let x=0,z=-.55,angle=Math.PI/2,walk=0,wind=0,hope=0,sad=0;
  if(t<3){x=-.38;z=.1;angle=Math.PI/2-.35;girlPose(t,0,.12,0,0);fpose(lover.group,.42,-.4,-Math.PI/2+.3);lover.leftArm.rotation.x=-.5;lover.leftArm.rotation.z=.5;girl.left.pivot.rotation.x=-.7;girl.left.pivot.rotation.z=-.4;girl.left.elbow.rotation.x=-.9;girl.umbrella.position.x=.39;girl.umbrella.position.z=.13;}
  else if(t<6){const q=(t-3)*2;x=-1.8*(1-ease(q/1.8));walk=q<1.8?.6:0;hope=ease((q-2)/.7)*(1-ease((q-3.6)/.8));x+=.3*hope;sad=ease((q-4.4)/.9);girlPose(t,walk,.06,hope,sad);girl.umbrella.scale.set(.12,1,.12);girl.umbrella.position.set(.27,1.4,.12);}
  else if(t<9){const q=(t-6)*2;wind=.8;walk=q>3?.5:0;x=-Math.max(0,q-3)*.58;hope=q>4.7?1-ease((q-5.2)/.8):0;sad=.6;girlPose(t,walk,wind,hope,sad);girl.left.pivot.rotation.x=-.9;girl.left.elbow.rotation.x=-.8;girl.umbrella.rotation.z=.16+Math.sin(t*2)*.06;}
  else if(t<16){const q=(t-9)*6/7;hope=ease((q-1.5)/.5)*(1-ease((q-3.3)/.6));sad=ease((q-3.7)/1.3);girlPose(t,0,.15,hope,sad);girl.umbrella.scale.set(.13,1,.13);girl.umbrella.position.set(.27,1.38,.15);}
  else if(t<30){const q=t-16,offer=ease((q-5.4)/1.8)*(1-ease((q-10.4)/1.6));sad=ease((q-11.4)/1.6);girlPose(t,0,.65,0,sad);girl.umbrella.position.x=.28+offer*.32;girl.umbrella.rotation.z=-.08-offer*.16;girl.head.rotation.y=offer*.6;girl.left.pivot.rotation.x=-offer*.48;girl.left.pivot.rotation.z=-offer*.45;girl.left.elbow.rotation.x=-offer*.55;}
  else{angle=-Math.PI/2;const q=t-30,pause=ease((q-2.3)/.4)*(1-ease((q-3.5)/.4));x=-Math.min(29,Math.max(0,q*3.9-pause*1.2));z=-.52;walk=1-pause*.85;girlPose(t,walk,.25,0,.8);girl.head.rotation.y=pause*1.3;}
  holdUmbrella();fpose(girl.root,x,z,angle);if(snow)girl.root.position.y+=.06;
  if(stranger.group.visible){const q=t<6?(t-4)*1.6:t-11;fpose(stranger.group,-11+q*5.6,.65,Math.PI/2);const swing=Math.sin(q*8)*.35;stranger.leftLeg.rotation.x=swing;stranger.rightLeg.rotation.x=-swing;stranger.leftArm.rotation.x=-swing;stranger.rightArm.rotation.x=swing;}
  // Time-based waterbirds and reflection ripples, independent of previous seeks.
  birds.forEach(b=>{const a=b.phase+t*.07;b.group.position.set(b.center.x+Math.cos(a)*b.rx,.09,b.center.z+Math.sin(a)*b.rz);b.group.rotation.y=Math.atan2(-Math.sin(a)*b.rx,Math.cos(a)*b.rz);});
  if(reflector)reflector.material.uniforms.time.value=t;
  const snowTime=Math.max(0,t-16),snowFade=snow?ease(snowTime/.6):0;
  snowMat.opacity=snowFade*.9;nearSnowMat.opacity=snowFade*.58;snowDeckMat.opacity=snowFade*.98;roofSnowMat.opacity=snowFade;settledSnowMat.opacity=snowFade;
  const positions=snowGeo.attributes.position;for(let n=0;n<snowCount;n++){const b=snowBase[n];positions.setXYZ(n,((b.x+snowTime*1.2+Math.sin(snowTime*.8)*.8+25)%50)-25,5+((b.y-snowTime*b.s*1.6)%20+20)%20,b.z+Math.sin(snowTime*.7+n)*.35);}positions.needsUpdate=true;
  footprints.forEach((m,n)=>m.material.opacity=t>=30&&n*.43<-x?.43:0);
  const from=new THREE.Vector3(...shot.cam),to=new THREE.Vector3(...shot.to),eye=from.lerp(to,u);camera.position.copy(fworld(eye.x,eye.y,eye.z));
  const target=new THREE.Vector3(...shot.target);if(i===5){target.x=x;target.y=filmBridge.userData.deckY(x)+.85;camera.position.copy(fworld(x+9,filmBridge.userData.deckY(x)+4.2,9+ease((t-30)/6)*3));}camera.lookAt(fworld(target.x,target.y,target.z));
  if(i===6){camera.position.set(mix(-790,-880,u),mix(430,480,u),mix(380,400,u));camera.lookAt(170,80,-280);scene.fog.near=1400;scene.fog.far=9500;hemi.intensity=.38;moon.intensity=.55;}
  camera.updateMatrixWorld();
  fill.position.copy(camera.position).add(new THREE.Vector3(0,4,0));
  const nearPositions=nearSnowGeo.attributes.position;for(let n=0;n<nearSnowCount;n++){const b=nearSnowBase[n],v=new THREE.Vector3((b.x-.5)*7+Math.sin(t*.8+n)*.25,((b.y*5-snowTime*b.speed)%5+5)%5-2.5,-2-b.z*5);v.applyQuaternion(camera.quaternion).add(camera.position);nearPositions.setXYZ(n,v.x,v.y,v.z);}nearPositions.needsUpdate=true;
  let fade=1-ease(t/.8);for(const cut of [3,6,9,16,30,34])fade=Math.max(fade,(1-Math.min(1,Math.abs(t-cut)/.22))*.78);fade=Math.max(fade,ease((t-39.15)/.85));document.getElementById('shade').style.opacity=String(fade);
  renderer.render(scene,camera);
}
window.renderFilm=renderFilm;
window.addEventListener('hf-seek',e=>renderFilm(e.detail.time));
window.__timelines=window.__timelines||{};
const filmClock={time:0},filmTimeline=gsap.timeline({paused:true});
filmTimeline.to(filmClock,{time:40,duration:40,ease:'none',onUpdate:()=>renderFilm(filmClock.time)},0);
window.__timelines.main=filmTimeline;
renderFilm(0);
