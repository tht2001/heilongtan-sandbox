// Local dimensions in millimetres. +Z faces forward, Y is up.
const studio=(()=>{
const {sqrt,atan2,tan}=Math, tau=2*PI, clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp
const fabric=(c,opt={})=>new T.MeshStandardMaterial({color:c,roughness:.73,side:T.DoubleSide,...opt})
const ink=fabric(0x1c1019),hair=fabric(0x21161c,{roughness:.42}),lock=fabric(0x37232a,{roughness:.5}),glint=fabric(0x513738),skin=fabric(0xf5b596),bronze=fabric(0xe6ae54,{metalness:.45,roughness:.34}),cream=fabric(0xfff1d1),blue=fabric(0x0c464b),cran=fabric(0xa5142e),shine=new T.MeshBasicMaterial({color:0xfff9ee})
const unit=new T.SphereGeometry(1,18,14)
function oval(g,m,x,y,z,w,h=w,d=w){let o=part(g,unit,m,x,y,z,w,h,d);o.castShadow=false;return o}
function grid(g,m,n,k,paint=false){
 let geo=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array((n+1)*(k+1)*3),3),uv=[],ix=[],colors=paint?new T.BufferAttribute(new Float32Array(p.array.length),3):null
 for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
  let a=j*(n+1)+i;uv.push(i/n,j/k);if(i<n&&j<k)ix.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)
 }
 geo.setAttribute("position",p);geo.setIndex(ix);geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2))
 if(colors){geo.setAttribute("color",colors);m.vertexColors=true}
 const o=mesh(g,geo,m);o.castShadow=false;o.frustumCulled=false
 return fn=>{
  for(let j=0,q=0;j<=k;j++)for(let i=0;i<=n;i++,q++){
   const v=fn(i/n,j/k,i,j);p.setXYZ(q,v.x,v.y,v.z);if(colors)colors.setXYZ(q,v.c.r,v.c.g,v.c.b)
  }
  p.needsUpdate=true;if(colors)colors.needsUpdate=true;geo.computeVertexNormals();return o
 }
}
function sweep(parent,m,path,r,n=20,k=7){
 const curve=new T.CatmullRomCurve3(path.map(a=>V(...a))),g=new T.TubeGeometry(curve,n,1,k,false),p=g.attributes.position
 for(let i=0;i<=n;i++){
  let c=curve.getPointAt(i/n),w=typeof r==="function"?r(i/n):r
  for(let j=0;j<=k;j++){
   let l=i*(k+1)+j,v=V().fromBufferAttribute(p,l).lerp(c,1-w);p.setXYZ(l,v.x,v.y,v.z)
  }
 }
 let obj=mesh(parent,g,m);obj.castShadow=false;return obj
}
// Merge static decorations within each moving parent, keeping material groups.
function bake(g){
 let batches=new Map()
 for(let o of g.children.slice()){
  if(!o.isMesh||o.geometry.attributes.color||o.userData.live)continue
  if(!batches.has(o.material))batches.set(o.material,[])
  batches.get(o.material).push(o)
 }
 for(let [m,list] of batches){
  if(list.length<2)continue
  let xyz=[],uv=[],norm=[],id=[]
  for(let o of list){
   o.updateMatrix();let geo=o.geometry.clone().applyMatrix4(o.matrix),offset=xyz.length/3
   for(let i of geo.index.array)id.push(i+offset)
   for(let [a,b] of [[xyz,'position'],[uv,'uv'],[norm,'normal']])for(let v of geo.attributes[b].array)a.push(v)
   g.remove(o);geo.dispose()
  }
  const geo=new T.BufferGeometry();geo.setIndex(id)
  for(let [a,b] of [[xyz,'position'],[uv,'uv'],[norm,'normal']])geo.setAttribute(b,new T.Float32BufferAttribute(a,b==='uv'?2:3))
  mesh(g,geo,m).castShadow=false
 }
}
function profile(rows,y){
 let i=0;while(i<rows.length-2&&y>rows[i+1][0])i++
 let [a,b,c,d]=[rows[max(0,i-1)],rows[i],rows[i+1],rows[min(rows.length-1,i+2)]],dy=c[0]-b[0],t=clamp((y-b[0])/dy,0,1)
 return b.slice(1).map((v,j)=>{let k=j+1;return mix(v,c[k],t*t*(3-2*t))+dy*t*(1-t)*((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-b[k])/(d[0]-b[0]))})
}
function form(g,m,rows,n=40,k=28,detail=()=>1){
 const ring=Array.from({length:k+1},(_,j)=>profile(rows,mix(rows[0][0],rows.at(-1)[0],j/k)))
 return grid(g,m,n,k)((u,t,i,j)=>{
  let [w,d,z=0]=ring[j],a=tau*(u-.5),r=detail(a,t)
  return V(w*sin(a)*r,mix(rows[0][0],rows.at(-1)[0],t),z+d*cos(a)*r)
 })
}
const gauss=(x,y,w,h)=>exp(-x*x/(w*w)-y*y/(h*h))
function portrait(h){
 const flesh=fabric(0xffffff,{roughness:.6}),cheek=C(0xdd6a67),base=C(0xffc6a6),shade=C(0xb55242)
 // Width, frontal depth and occipital depth for each horizontal section.
 const skull=[[-101,1,74,73],[-98,18,82,61],[-92,32,86,30],[-79,47,87,-25],[-59,59,90,-59],[-40,67,91,-83],[-22,73,92,-97],[0,75,92,-104],[23,76,94,-107],[48,75,91,-103],[73,69,79,-88],[96,52,55,-64],[112,30,28,-43],[120,.1,-9,-9]]
 function front(x,y){
  const [w,f]=profile(skull,y),r=abs(x),G=(a,b,c,d)=>gauss(r-a,y-b,c,d)
  const rear=profile(skull,y)[2],center=max(0,rear);return center+(f-center)*sqrt(max(0,1-(x/w)**2))+4*G(43,-23,22,21)-4*G(32,1,18,11)+2*G(30,14,21,10)
  +13*G(0,-20,9,31)+14*G(0,-34,9,8)+6*G(10,-38,6,5)-2*G(0,-45,11,4)
  +3.7*G(0,-60,25,14)-2*G(0,-74,17,4)+2*G(0,-87,20,8)
 }
 grid(h,flesh,164,148,true)((u,t)=>{
  const a=tau*(u-.5),y=mix(-101,120,t),[w,f,b]=profile(skull,y),x=w*sin(a),r=abs(x),z=cos(a)>0?front(x,y):b>0?b:(-b)*cos(a)
  const flush=.49*gauss(r-44,y+23,21,14)+.28*gauss(r,y+35,14,11),shadow=.5*gauss(r-33,y-5,20,9)+.39*gauss(r,y+42,15,4)+.25*gauss(r,y+72,15,6)
  let v=V(x,y,z);v.c=base.clone().lerp(cheek,flush).lerp(shade,shadow).multiplyScalar(1-.24*(r/77)**4-.26*max(0,(-y-87)/19));return v
 })
 const lids=[],brown=fabric(0x462120),lid=fabric(0xa94d42),eyewhite=fabric(0xffffff,{roughness:.35}),lashes=fabric(0x2a1218)
 for(let s of [-1,1]){
  oval(h,skin,73*s,-19,-2,10,18,8)
  oval(h,lid,77*s,-18,3,4,10,4)
  const point=(r,y,z)=>[s*r,y,front(r,y)+z]
  sweep(h,brown,[point(4,-41,0),point(7,-40,.35),point(10,-40,.2),point(13,-41,0)],t=>1.07*sin(PI*t))
  let brow=[]
  for(let j=0;j<=12;j++){let t=j/12;brow.push(point(14+43*t,18+5*sin(PI*t)-2*t,1))}
  sweep(h,lock,brow,t=>.05+2.4*sin(PI*t)**.45*(1.13-t*.62),32)
  for(let j=0;j<16;j++){let r=15+j*2.15,y=18+4.7*sin(PI*(r-14)/43);sweep(h,hair,[point(r,y-2,2),point(r+3,y,2.6),point(r+7,y+.4,1.8)],t=>.25*sin(PI*t),6,4)}
  let iris=grid(h,eyewhite,56,18,true)
  let eye=group(h),line=grid(eye,lashes,46,2),crease=grid(eye,lid,40,1),lower=grid(eye,lid,40,1)
  const catchlight=oval(eye,shine,0,0,0,1.08,1.12,.55),dot=oval(eye,shine,0,0,0,.45)
  const arc=(t,v,b)=>{
   let a=sin(PI*t)**.8,r=15+34*t,y=-1.9+t*3.8+a*(-4.9+11.6*v*b)
   return [r,y,1+a*(1.4+1.6*sin(PI*v))]
  }
  const white=C(0xffefdc),pupil=C(0x160b12),amber=C(0x924c27)
  lids.push((b,look)=>{
   let mid=31.65+s*look
   iris((u,v)=>{
    let [r,y,z]=arc(u,v,b),p=V(...point(r,y,z)),d=Math.hypot(r-mid,y-1.05)
    p.c=d<7.1?pupil.clone().lerp(amber,.64*clamp((d-3.7)*2,0,1)*clamp(7.15-d,0,1)*clamp((7-y)/10,0,1)):white.clone().multiplyScalar(.73+.27*sin(PI*u)-.28*v**5)
    return p
   })
   line((u,v)=>{let [r,y,z]=arc(min(1,u*1.13),1,b);return V(...point(r+max(0,u-.885)*46,y+v*(.15+2.2*sin(PI*u)**.72)+max(0,u-.83)*22-.52,z+.74))})
   crease((u,v)=>{let [r,y,z]=arc(u,1,b);return V(...point(r,y+(.48*v+3.5)*sin(PI*u),.6))})
   lower((u,v)=>{let [r,y,z]=arc(u,0,b);return V(...point(r,y-.6*v*sin(PI*u),z+.2))})
   catchlight.position.set(...point(mid-2*s,3,4.94));dot.position.set(...point(mid+2.1*s,-1.5,4.98))
   catchlight.visible=b>.79;dot.visible=b>.51
  })
  const e=group(h,s*80,-32,2)
  oval(e,bronze,0,0,1,3.8);sweep(e,bronze,[[0,0,0],[1,-13,2],[2,-26,2]],.67)
  oval(e,bronze,2,-24,2,3,3,3);oval(e,cream,2,-31,2,3.6,6,3.6)
 }
 for(let s of [-1,1]){
  let m=fabric(s===1?0xb74c50:0xdf7575,{roughness:.43})
  grid(h,m,52,10)((u,v)=>{
   const q=u*2-1,x=q*21,y=-60+q*q*1.5-.37*cos(q*PI*2)+s*v*(1-q*q)*(s===1?4.7+1.4*sin(abs(q)*PI*2):6.7)
   return V(x,y,front(x,y)+.4+(1-q*q)*(2.6+2.3*sin(v*PI)-2.5*v))
  })
 }
 sweep(h,lid,Array.from({length:17},(_,i)=>{let a=i/8-1,y=-60+a*a*1.5-.37*cos(a*PI*2);return [a*21,y,front(a*21,y)+.6+2.55*(1-a*a)]}),.52)
 return lids
}
function coiffure(h){
 const cap=(a,v)=>{
  const down=clamp((1-cos(a))*1.15,0,1)
  let b=v*(.93+1.36*down+.045*cos(a*7)-.085*sin(a*4))
  return V(89*sin(a)*sin(b),131*cos(b)+2,112*cos(a)*sin(b)-9)
 }
 grid(h,hair,112,42)((u,v)=>cap(u*tau,v))
 for(let s of [-1,1]){
  // Black hair swept from the side part towards the braid.
  for(let i=0;i<25;i++){
   let u=i/24
   const path=[[-15+15*u,79+48*u,82-65*u],[s*(34+10*u),83+36*u,84-56*u],[s*(69+4*u),57+34*u,60-59*u],[s*(80-23*u),26+45*u,15-85*u],[s*(72-38*u),12+27*u,-54-62*u],[s*12,14,-114]]
   sweep(h,hair,path,t=>4+6*sin(PI*t)**.4,32,9)
   for(let j=0;j<2;j++)sweep(h,(i+j)%4?lock:glint,path.map(([x,y,z],k)=>[x+s*(k>1?8:1),y+(k>1?2:3)+j*2,z+3.8]),t=>.13+.5*sin(t*PI),28,4)
  }
  for(let i=0;i<9;i++){
   let d=i/9
   sweep(h,i%4?hair:lock,[[s*58,70,63],[s*(71+7*d),28,53-d*19],[s*(69+6*d),-18,51-d*17],[s*(67+6*d),-59-d*30,45-22*d],[s*(80-25*d),-97-33*d,26-33*d]],t=>(1-t)*(i===3?7:1.6)+.08,34)
  }
  for(let i=0;i<5;i++)sweep(h,hair,[[s*72,38,37],[s*(89+i),8,3],[s*77,-7,-50],[s*31,-17,-102]],t=>1+6*sin(t*PI),16)
 }
 oval(h,hair,0,98,-8,53,31,58)
 oval(h,hair,0,12,-115,73,70,54)
 for(let i=0;i<28;i++){
  let a=tau*i/28
  sweep(h,i%4?hair:lock,[[0,0,-166],[52*cos(a),49*sin(a)+8,-154],[71*cos(a+.25),70*sin(a+.25)+9,-114],[50*cos(a+.4),45*sin(a+.4),-81]],t=>2+5*sin(PI*t),22)
 }
 sweep(h,bronze,[[-133,60,-83],[-52,27,-106],[104,-13,-131]],1.8)
 for(let i=0;i<4;i++){
  let x=[-97,-118,-97,-88][i],y=[36,48,65,15][i],z=[-38,-58,-52,-50][i],r=[12,8,6,7][i]
  sweep(h,bronze,[[-60,10,-100],[x,y,z]],1.2)
  for(let j=0;j<5;j++){
   let a=tau*j/5+i;oval(h,i%2?cream:cran,x+r*cos(a),y+r*sin(a),z,r*.59,r*.86,r*.45).rotation.z=a-PI/2
  }
  oval(h,bronze,x,y,z+3,r*.38)
 }
 for(let i=0;i<3;i++){
  let x=-107-7*i
  sweep(h,bronze,[[x,41,-56],[x,7,-49],[x,-27-11*i,-45]],.61)
  oval(h,bronze,x,-27-11*i,-45,2.4);oval(h,i===1?cran:cream,x,-34-11*i,-45,3,5,3)
 }
}
return {form,grid,sweep,oval,bake,fabric,portrait,coiffure,hair,skin,cran,ink,blue,cream,bronze,lock,profile,mix,tau,clamp,gauss}
})()
