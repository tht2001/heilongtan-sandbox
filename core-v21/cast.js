// Bridge-local choreography. Sample footprints first, then solve both legs.
const cast=(()=>{
const {form,grid,sweep,oval,bake,fabric,portrait,coiffure,hair,skin,cran,ink,blue,cream,bronze,lock,profile,mix,tau,clamp,gauss}=studio
const {sqrt,atan,atan2}=Math
const floor=x=>deck(x)+.0825
const weave=texture(256,256,c=>{
 c.fillStyle='#898989';c.fillRect(0,0,256,256)
 for(let j=0;j<256;j+=2){c.fillStyle=j%4?'#777':'#aaa';c.fillRect(0,j,256,1);c.fillStyle='#54545444';c.fillRect(j,0,1,256)}
})
weave.repeat.set(2.8,3.6)
const cloth=c=>fabric(c,{bumpMap:weave,bumpScale:.001,roughness:.86})
const wool=cloth(0xe7cdaa),silk=cloth(0x115259),scarf=cloth(0xac122d),boot=fabric(0x392632),cuff=cloth(0x154348)
function trim(c,w,h){
 c.fillStyle='#133e43';c.fillRect(0,0,w,h)
 for(let y of [3,9,52,60,66,118,124]){c.fillStyle=y===60?'#bd4945':'#edc078';c.fillRect(0,y,w,2)}
 for(let j=0;j<16;j++){
  const x=j*64;c.save();c.translate(x,32)
  for(let k=0;k<8;k++){c.rotate(PI/4);c.fillStyle=k%2?'#d29b54':'#f2ddac';c.beginPath();c.ellipse(12,0,7,3,0,0,tau);c.fill()}
  c.fillStyle='#e86354';c.beginPath();c.arc(0,0,4.8,0,tau);c.fill();c.restore()
  for(let s of [-1,1]){c.beginPath();c.moveTo(x-32,91);c.lineTo(x,91+s*20);c.lineTo(x+32,91);c.lineWidth=4;c.strokeStyle='#d1aa6a';c.stroke()}
  c.fillStyle='#69bca7';c.fillRect(x-5,86,10,10)
 }
}
const brocade=fabric(0xffffff,{map:texture(1024,128,trim)})
const shadowMap=texture(128,128,c=>{let f=c.createRadialGradient(64,64,10,64,64,64);f.addColorStop(0,'#261719dd');f.addColorStop(.58,'#2c1d205e');f.addColorStop(1,'#26171900');c.fillStyle=f;c.fillRect(0,0,128,128)})
// Tangent plane under each shoe. Rotating around bridge Z preserves the grade.
const slope=x=>atan((floor(x+.07)-floor(x-.07))/.14)
function path(start,count,lane,length,period,hold){
 const steps=[]
 for(let dir of [1,-1]){
  const base=dir===1?start:start+count*length
  for(let j=0;j<count;j++)steps.push([base+dir*j*length,dir*PI/2])
  for(let j=0;j<hold;j++)steps.push([base+dir*count*length,dir*PI/2])
  for(let j=1;j<=6;j++)steps.push([base+dir*count*length,dir*(PI/2-PI*j/6)])
 }
 function at(n){return steps[(n%steps.length+steps.length)%steps.length]}
 function mark(n,s){
  let [x,a]=at(n),next=at(n+1);x=(x+next[0])/2;a=(a+next[1])/2
  return V(x+s*.092*cos(a),a,lane-s*.092*sin(a))
 }
 return {steps,period,read(t){
  let time=t/period,n=Math.floor(time),u=time-n,a=at(n),b=at(n+1),x=mix(a[0],b[0],u),angle=mix(a[1],b[1],u),speed=(b[0]-a[0])/length
  const feet=[-1,1].map(s=>{
   let swing=(n%2?1:-1)===s,prev=mark(swing?n-1:n,s),next=mark(swing?n+1:n,s)
   const q=prev.clone().lerp(next,T.MathUtils.smootherstep(u,.035,.965)),lift=sin(PI*u)**2*min(1,prev.distanceTo(next)*2)*.079
   return {s,x:q.x,z:q.z,a:q.y,lift}
  })
  return {x,angle,lane,feet,speed,phase:PI*time}
 }}
}
function hand(parent,s){
 let g=group(parent)
 oval(g,skin,0,-34,0,18,47,38)
 for(let i=0;i<4;i++){
  const z=25-i*16,l=[61,69,65,50][i]
  sweep(g,skin,[[0,-53,z],[-s*1,-73,z],[-s*5,-63-l*.56,z-1],[-s*14,-59-l,z-2]],u=>7.9*(1-u*.24)*min(1,sqrt(1-u)*3.6),13,8)
 }
 sweep(g,skin,[[0,-14,22],[-7*s,-34,42],[-16*s,-56,50],[-24*s,-73,46]],u=>13*(1-.45*u)*min(1,sqrt(1-u)*3),15,9);bake(g)
 return g
}
function costume(g,h){
 form(g,wool,[[50,141,93,0],[70,150,102,0],[121,140,99,0],[189,144,108,2],[294,167,133,15],[361,178,119,6],[420,183,91,0],[447,155,77,0],[471,70,60,3],[480,36,41,3]],66,52,(a,t)=>1+.014*sin(12*a+1.6*t)+.009*sin(22*a+5*t))
 form(g,skin,[[420,55,52,0],[501,47,47,6],[560,51,49,9]],32)
 form(g,brocade,[[54,177,139,0],[90,170,132,0],[118,151,109,0],[132,149,109,0]],64,9)
 form(g,scarf,[[421,92,90,0],[476,89,87,0],[508,59,61,0],[510,42,47,0]],64,16)
 for(let i=0;i<4;i++){
  let [y,z]=[[166,114],[226,132],[286,149],[346,139]][i]
  sweep(g,bronze,[[-25,y,z-3],[0,y,z+4],[24,y,z-3]],2.4,12)
  for(let s of [-1,1])oval(g,blue,22*s,y,z,6.4,5,6)
 }
 for(let j=0;j<3;j++){
  const ring=grid(g,scarf,84,24)
  ring((u,v)=>{let a=tau*u,b=tau*v,r=94+28*cos(b)+7*sin(a*2+j)+3*cos(b*3)+2.4*sin(a*6+b*5)+1.2*sin(a*12-b*8)
   return V(r*sin(a),415+32*j+29*sin(b)-27*cos(a)+12*sin(a*1.5+j)*sin(a*.5),r*cos(a)*1.09)})
 }
 const ribbon=grid(g,scarf,20,26)
 ribbon((u,v)=>V(64+94*u+27*sin(4*v),97+352*v+14*u,-141+13*sin(15*u+v*4)-19*sin(3*v)))
 for(let i=0;i<21;i++)sweep(g,cran,[[64+i*4.7,103+i*.7,-141+13*sin(15*i/20)],[62+i*4.7,68+i*.64,-148]],1.3,4)
 bake(g);coiffure(h);const lids=portrait(h);bake(h);return lids
}
function tourist(g,h,i,m){
 form(g,m,[[-135,196,142,0],[80,176,126,0],[340,205,139,3],[428,195,109,1],[464,90,71,2],[479,53,51,1]],22,18)
 form(g,skin,[[415,62,58,0],[558,50,50,0]],14,6)
 form(h,skin,[[-105,12,15,62],[-81,47,58,31],[-20,75,89,4],[55,76,85,0],[98,38,47,-2],[105,2,2,1]],22,18)
 oval(h,hair,0,32,-21,87,88,89)
 for(let s of [-1,1]){oval(h,ink,s*33,0,86,9,3.8,3);oval(h,skin,s*75,-16,0,9,19,12)}
 oval(h,skin,0,-27,92,9,15,10);oval(h,lock,0,-58,89,16,2,2)
 if(i%2){oval(h,cream,0,73,-3,98,62,106);oval(h,cream,0,54,70,104,9,92)}
 else {oval(h,hair,0,10,-109,52,55,54);oval(g,blue,0,448,0,118,51,110)}
 sweep(g,ink,[[131,426,48],[0,212,145],[-145,-22,90]],12)
 oval(g,lock,-150,-27,97,88,81,48)
 bake(g);bake(h);return []
}
function joint(a,b,pole,l,r){
 const d=b.clone().sub(a),len=max(1,d.length());d.normalize()
 const along=(len*len+l*l-r*r)/(2*len),off=sqrt(max(0,l*l-along*along))
 pole.addScaledVector(d,-d.dot(pole)).normalize()
 return a.clone().addScaledVector(d,along).addScaledVector(pole,off)
}
function tube(g,m,r,arm,detailed){
 let n=detailed?28:10,k=detailed?26:12,update=grid(g,m,n,k)
 return (a,b,c)=>{
  const centers=Array.from({length:k+1},(_,j)=>{
   let t=arm?1.12*j/k-.12:j/k,d=.5*(1-sqrt((2*t-1)**2+.008))
   if(t<0)return a.clone().add(V(-Math.sign(a.x)*14,63,-5).multiplyScalar(-t/.12))
   return a.clone().lerp(c,t).addScaledVector(b.clone().multiplyScalar(2).sub(a).sub(c),d)
  })
  let rings=centers.map((v,j)=>{
   let axis=centers[min(k,j+1)].clone().sub(centers[max(0,j-1)]).normalize(),w=V(1,0,0).cross(axis).normalize()
   return [w,axis.clone().cross(w)]
  })
  update((u,t,i,j)=>{
   let r0=(arm?sqrt(clamp(1-(max(0,1-9.5*t))**2,.001,1)):1)*r*(1-(arm?.31:.6)*t+.041*sin(53*t+2*sin(3*tau*u))+.065*gauss(t,0,.54,.1))
   return centers[j].clone().addScaledVector(rings[j][0],r0*cos(tau*u)).addScaledVector(rings[j][1],r0*sin(tau*u))
  })
 }
}
function person(track,index,offset){
 let hero=index===0,root=group(bridge),body=group(root),head=group(body,0,622,11),legs=[],arms=[]
 root.name=hero?'桥上 · 女主角':'游人 '+index
 root.scale.setScalar(.001);let coat=hero?wool:cloth([0,0x4a645d,0x9b4b30,0x405472,0xc3974a][index])
 let lids=hero?costume(body,head):tourist(body,head,index,coat)
 const skirt=hero?grid(root,silk,84,33):null,hem=hero?grid(root,brocade,84,6):null
 for(let s of [-1,1]){
  let shoe=group(bridge),sole=group(shoe)
  sole.scale.setScalar(.001)
  form(sole,boot,[[0,1,1,40],[1,47,121,41],[22,48,123,42],[51,47,115,39],[78,43,81,18],[113,46,52,0],[199,52,59,0],[202,15,15,0]],hero?34:12,hero?24:10)
  form(sole,ink,[[0,46,121,41],[11,48,123,42],[16,48,123,42]],24,4)
  if(hero)form(sole,brocade,[[146,51,59,0],[178,53,60,0]],32,4)
  const shadow=mesh(shoe,new T.PlaneGeometry(.24,.42),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
  shadow.castShadow=shadow.receiveShadow=false;shadow.rotation.x=-PI/2;shadow.position.set(0,.003,.041)
  legs.push({s,shoe,shadow,shape:tube(root,hero?boot:ink,hero?61:81,false,false)})
  let arm=group(root),palm=hero?hand(arm,s):group(arm)
  if(!hero)oval(palm,skin,0,-53,0,22,63,36)
  form(arm,hero?brocade:coat,[[-3,46,46,0],[9,52,52,0],[64,57,57,0],[71,51,51,0]],24,5)
  oval(arm,hero?cuff:coat,0,0,0,46,11,46)
  let cap=group(root)
  arms.push({s,arm,cap,shape:tube(root,coat,68,true,hero)})
 }
 const grounding=mesh(bridge,new T.PlaneGeometry(1.24,.91),new T.MeshBasicMaterial({map:shadowMap,color:0x2e1a16,transparent:true,opacity:.38,depthWrite:false}))
 grounding.rotation.order='ZXY';grounding.rotation.x=-PI/2;grounding.castShadow=false;grounding.receiveShadow=false
 root.userData.shadow=grounding
 const up=V(0,1,0),bounds={}
 function animate(t,query=false){
  const state=track.read(t+offset),{x,lane,angle,phase,feet}=state,y=floor(x),yaw=angle
  root.position.set(x,y,lane);root.rotation.y=angle
  grounding.position.set(x,y+.008,lane);grounding.rotation.z=slope(x)
  const turn=new T.Quaternion().setFromAxisAngle(up,-angle)
  let hip=907,delta=0,knees=[]
  for(let j=0;j<2;j++){
   const leg=legs[j],f=feet[j],o=leg.shoe
   o.position.set(f.x,floor(f.x)+f.lift,f.z)
   o.rotation.set(0,f.a,slope(f.x),'ZYX')
   leg.shadow.material.opacity=1-.84*clamp(f.lift/.077,0,1)
   leg.shadow.position.y=.006-f.lift;leg.shadow.scale.setScalar(1.35)
   const end=leg.end=V(0,.083,0).applyQuaternion(o.quaternion).add(o.position).sub(root.position).applyQuaternion(turn).multiplyScalar(1000)
   delta+=end.z*leg.s
   hip=min(hip,end.y+sqrt(max(0,835**2-end.z**2-(end.x-leg.s*92)**2)))
  }
  let gait=clamp(delta/510,-1,1),effort=min(1,abs(gait)+feet[0].lift*11+feet[1].lift*11)
  hip=min(hip,907+10*effort-16*gait*gait)+1.6*sin(2*t)
  body.position.set(15*effort*sin(phase),hip,0);body.rotation.set(.019+.019*effort+.006*cos(t*2),-.085*gait,.018*effort*sin(phase))
  const glance=sin(t*.69)*.14-.195
  head.rotation.set(.055+.041*sin(t*1.27),glance+.065*gait,.032*sin(t*.93))
  if(!query)for(let blink of lids)blink(1-.993*max(0,cos(1.57*t+.22*sin(t)))**95,-.9+1.4*sin(t*.7))
  bounds.extension=-Infinity;bounds.elbow=-Infinity;bounds.ankle=-Infinity
  for(let {s,end,shape} of legs){
   let hipJoint=V(88*s,0,0).applyQuaternion(body.quaternion).add(body.position)
   let knee=joint(hipJoint,end,V(0,0,1),420,421);knees.push(knee)
   bounds.ankle=max(bounds.ankle,hipJoint.distanceTo(end)-841)
   if(!query)shape(hipJoint,knee,end)
  }
  if(hero&&!query){
   const fabricPoint=(u,v)=>{
    let a=tau*(u-.5),w=.041*sin(17*a+v*.84)+.024*sin(24*a-v*1.7)+.023*sin(11*a+v+sin(t*2)),flare=(1-v)**1.4
    let bottom=221+32*effort+22*sin(4*a+.65*t)+49*effort*cos(a)**2
    let y=mix(bottom,hip+71,v)
    let depth=121+flare*(135+74*effort)+58*sin(v*PI)*effort
    let r=(155+114*flare+26*sin(v*PI))*(1+w)
    return V(body.position.x*v+r*sin(a),y,cos(a)*depth*(1+w)+sin(PI*v)*max(0,knees[0].z,knees[1].z)*.31-19*flare)
   }
   skirt(fabricPoint)
   hem((u,v)=>{let p=fabricPoint(u,.022+v*.065);p.x*=1.014;p.z*=1.014;return p})
  }
  for(let {s,arm,shape,cap} of arms){
   let shoulder=V(s*171,379,5).applyQuaternion(body.quaternion).add(body.position),swing=-s*gait
   cap.position.copy(shoulder)
   const wrist=V(s*(239+10*cos(t)),hip-151+36*gait*gait,69+161*swing)
   let elbow=joint(shoulder,wrist,V(s*.32,0,-1),292,259)
   bounds.extension=max(bounds.extension,shoulder.distanceTo(wrist)-551)
   bounds.elbow=max(bounds.elbow,elbow.y-shoulder.y)
   if(!query)shape(shoulder,elbow,wrist)
   arm.position.copy(wrist);arm.quaternion.setFromUnitVectors(up,elbow.clone().sub(wrist).normalize())
  }
  return {state,hip,bounds}
 }
 return {root,body,head,legs,arms,animate,track,offset}
}
const actors=[person(path(-9,36,-.67,.5,.58,8),0,7.1),person(path(-30,57,.73,.54,.55,4),1,10),person(path(5,51,.73,.57,.61,6),2,26),person(path(-34,35,-.68,.54,.65,4),3,12),person(path(16,33,-.7,.58,.55,6),4,19)]
const lead=actors[0]
let clock=0
function advance(dt){
 clock+=dt
 for(let a of actors)a.animate(clock)
}
advance(0)
return {actors,lead,advance,floor,get clock(){return clock}}
})()
