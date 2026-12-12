// Four concave slopes; the turned corners and the tile courses share one height field.
function roof(parent,y,span,cap,rise){
 const g=group(parent,0,y),n=Math.ceil(span*5),rows=14
 for(let side=0;side<4;side++){
  const s=group(g,0,0,0,side*PI/2),pts=[],indices=[],rib=[],ri=[]
  const sample=(u,t)=>{
   let size=cap+(span-cap)*t
   return V(u*size,rise*(1-t)**1.88+span*.132*t**3*abs(u)**4,size)
  }
  for(let i=0;i<=n;i++){
   let u=2*i/n-1
   for(let j=0;j<=rows;j++){
    let p=sample(u,j/rows),a=pts.length/3;pts.push(...p.toArray())
    if(i<n&&j<rows)indices.push(a,a+1,a+rows+1,a+1,a+rows+2,a+rows+1)
    for(let k=0;k<=5;k++){
     let r=.061*(.45+.55*j/rows),v=rib.length/3
     rib.push(p.x+r*cos(k*PI/5),p.y+.015+r*sin(k*PI/5),p.z)
     if(j<rows&&k<5)ri.push(v,v+6,v+1,v+1,v+6,v+7)
    }
   }
   let tip=sample(u,1)
   ball(s,ink,tip.x,tip.y-.015,span,.077,.084,.062)
   if(i%2===0)ball(s,gilt,tip.x,tip.y-.01,span+.057,.032,.035,.014)
   if(i<n){
    let end=sample(u+2/n,1)
    for(let [offset,m,w] of [[.11,ink,.16],[.22,red,.09],[.277,gilt,.033]])strut(s,m,tip.clone().add(V(0,-offset,0)),end.clone().add(V(0,-offset,0)),w,true)
   }
  }
  for(let [a,b,m] of [[pts,indices,tile],[rib,ri,mat(0x68746d,grain,{side:T.DoubleSide})]]){
   let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.setIndex(b);geo.computeVertexNormals();mesh(s,geo,m)
  }
  let corner=Array.from({length:18},(_,i)=>sample(1,i/17).add(V(0,.086,0)))
  corner.push(V(span+.18,span*.132+.24,span+.18),V(span+.36,span*.132+.67,span+.36))
  mesh(s,new T.TubeGeometry(new T.CatmullRomCurve3(corner),28,.132,8,false),ink)
  ball(s,gilt,span+.36,span*.132+.68,span+.36,.098,.139,.098)
  const p=sample(1,1)
  col(s,gilt,p.x,p.y-.41,p.z,.01,.42);col(s,gilt,p.x,p.y-.663,p.z,.078,.097)
 }
}
function lantern(g,x,y,z,r){
 col(g,ink,x,y+r*1.62,z,.021,r*2)
 ball(g,glow,x,y,z,r,r*1.235,r)
 for(let s of [-1,1])col(g,gilt,x,y+s*r*1.15,z,r*.58,.091)
 for(let i=0;i<5;i++)col(g,red,x+.023*(i-2),y-r*1.84,z,.013,r*1.05)
}
function facade(g,level,h,a,w,count){
 for(let side=0;side<4;side++){
  let f=group(g,0,h,0,side*PI/2)
  for(let i=0;i<count;i++){
   let q=(2*i+1)/count-1,x=q*w,k=2*w/count
   if(level||i!==Math.floor(count/2)){
    box(f,paper,x,a*.528,w,k-.042,a*.65,.078)
    box(f,timber,x,a*.14,w,k-.018,a*.28,.16)
    box(f,jade,x,a*.144,w+.089,k-.16,a*.18,.031)
    for(let j=0;j<6;j++)box(f,red,x+(j-2.5)*k/6,a*.553,w+.081,.047,a*.579,.065)
    for(let j=0;j<4;j++)box(f,timber,x,a*(.29+.168*j),w+.099,k,.046,.07)
    for(let j=0;j<3;j++)for(let s of [-1,1])box(f,gilt,x+(j-1)*k/3,a*.707,w+.14,.029,.33,.028).rotation.z=s*.65
   }
   box(f,red,x-k/2,a*.5,w+.09,.118,a,.132)
  }
  for(let j=0;j<5;j++){
   let x=(j-2)*w*.59,z=w*1.18
   col(f,red,x,a/2,z,.131*max(1,w/3),a)
   col(f,rock,x,.17,z,.216,.34)
   for(let hh of [.37,a-.59,a-.31])col(f,gilt,x,hh,z,.198,.054)
   for(let k=0;k<3;k++){
    box(f,k===1?jade:red,x,a-.48+.155*k,z,.45+.34*k,.133,.29)
    box(f,k===0?timber:jade,x,a-.412+.156*k,z+.144*k,.154,.118,.74+.44*k)
   }
   if(level===0&&(j===1||j===3))lantern(f,x,a-1.057,z+.38,.255)
  }
  for(let [off,ht,m] of [[.48,.37,jade],[.29,.08,gilt],[.12,.245,timber]])box(f,m,0,a-off,w*1.184,2.52*w,ht,.22)
  for(let j=-7;j<=7;j++)box(f,gilt,j*w*.15,a-.49,w*1.184+.12,.123,.123,.034).rotation.z=PI/4
  if(!level)board(f,'得 月 楼',0,a-.87,w*1.184+.23,2.47,.82)
  if(level){
   let z=w*1.31
   box(f,red,0,.077,z,2*z,.14,.34)
   for(let i=-10;i<=10;i++)box(f,red,i*z/10,.464,z,.072,.816,.075)
   for(let y of [.33,.82])box(f,timber,0,y,z,2*z,.072,.12)
  }
 }
 box(g,ink,0,h+.05,0,w*2.66,.12,w*2.66)
 box(g,timber,0,h+a-.08,0,w*2.64,.17,w*2.64)
}
function buildTower(){
 // Stone podium, gallery, three diminishing square roofs and gilt finial
 tower.position.y=platformY-(1.226+.217/2)
 box(tower,dark,0,.485,0,13,1.37,12.53)
 for(let side=0;side<4;side++){
  const length=side%2?12.53:13,wall=group(tower,0,0,0,side*PI/2)
  for(let j=0;j<2;j++)for(let i=-j;i<12;i++){
   const l=max(0,i+.5*j),r=min(12,i+1+.5*j)
   box(wall,(i+side+j)%3?rock:base,((l+r)/24-.5)*length,.768+.226*j,side%2?6.514:6.279,(r-l)*length/12-.014,.215,.039)
  }
 }
 for(let i=0;i<8;i++)for(let j=0;j<8;j++)box(tower,(i+j)%3?rock:pale,(i-3.5)*1.684,1.226,(j-3.5)*1.628,1.672,.217,1.618)
 for(let s of [-1,1]){
  for(let i=0;i<=16;i++){
   let x=(i-8)*.807
   box(tower,red,x,1.854,s*6.196,.114,1.04,.115)
   if(abs(i-8)>1)box(tower,red,s*6.45,1.854,x*.96,.114,1.04,.115)
  }
  for(let y of [1.61,2.273]){
   box(tower,timber,0,y,s*6.196,13,.094,.117)
   for(let k of [-1,1])box(tower,timber,s*6.45,y,k*3.91,.117,.094,4.67)
  }
 }
 facade(tower,0,1.335,3.93,4.12,7);roof(tower,5.265,7.81,3.83,1.71)
 facade(tower,1,6.95,2.38,2.99,5);roof(tower,9.33,5.92,2.56,1.47)
 facade(tower,2,10.78,2.08,2.02,5);roof(tower,12.86,4.13,.07,2.04)
 col(tower,gilt,0,15.205,0,.043,.97)
 for(let i=0;i<3;i++)ball(tower,gilt,0,14.94+i*.201,0,.19-i*.038,.146,.19-i*.038)
 pack(tower)
 const [a,b]=pathOf('129476739'),len=a.distanceTo(b),g=group(scene,a.x,0,a.z,-Math.atan2(b.z-a.z,b.x-a.x))
 g.position.y=platformY-1.328
 for(let j=0;j<36;j++)box(g,rock,(j+.5)*len/36,1.193,0,len/36-.014,.27,2.35)
 for(let j=0;j<=16;j++){
  let x=j*len/16
  if(j%3===0)box(g,base,x,.46,0,.68,1.22,2.04)
  for(let z of [-1.1,1.1]){box(g,pale,x,1.79,z,.12,.98,.12);ball(g,pale,x,2.3,z,.096,.102,.096)}
 }
 for(let z of [-1.1,1.1])for(let y of [1.65,2.172])box(g,rock,len/2,y,z,len,.087,.104)
 pack(g)
}
buildTower()
