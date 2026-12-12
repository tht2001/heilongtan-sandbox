// Shore plantings, footpaths and swimming birds use the same metre scale as the bridge.
const shoreLife=(()=>{
 const tau=PI*2,planted=group(scene),sand=mat(0xddc29c,grain),stone=mat(0xd0c8b7,grain)
 const paths=[]
 for(const f of data.features){
  if(f.tags?.highway!=='footway'||['129476739','129476846'].includes(f.id))continue
  const line=f.coordinates.map(geo)
  for(let i=1;i<line.length;i++){
   let a=line[i-1],b=line[i],l=a.distanceTo(b),v=a.clone().lerp(b,.5)
   if(l<.05||v.x>109||v.z>224)continue
   const over=f.tags.bridge==='yes'
   box(planted,over?stone:sand,v.x,over?.385:.463,v.z,l+.29,over?.43:.062,over?2.65:2.24).rotation.y=-Math.atan2(b.z-a.z,b.x-a.x)
   paths.push([a,b])
  }
 }
 const colors=[0xc84264,0xf3a0a4,0xf7e7bc,0xea8358].map(c=>new T.MeshLambertMaterial({color:c})),bud=new T.IcosahedronGeometry(1),leaf=new T.MeshLambertMaterial({color:0x426337})
 for(let shore of bankLines)for(let j=1;j<shore.length;j++){
  let a=shore[j-1],b=shore[j],dist=a.distanceTo(b)
  for(let k=0;k<dist;k+=2.1){
   let p=a.clone().lerp(b,k/dist),{x,z}=p
   if(abs(z)>115||x>88||x< -63||rnd()>.6||abs(z-42.85-.257*(x-35.51))<4)continue
   for(let i=0;i<5;i++){
    let xx=x+rnd()*1.1-.55,zz=z+rnd()*1.1-.55,r=.32+rnd()*.37
    part(planted,lump,leaf,xx,.68,zz,r,r*.82,r)
    for(let n=0;n<(small?4:9);n++){
     let ang=rnd()*tau,d=r*rnd(),y=.68+.8*Math.sqrt(r*r-d*d),w=.061+rnd()*.07
     part(planted,bud,colors[(j+~~(rnd()*2))%4],xx+cos(ang)*d,y,zz+sin(ang)*d,w,w*.78,w)
    }
   }
  }
 }
 pack(planted)
 const ducks=[],bill=mat(0xd5902a),wing=mat(0x554046),milk=mat(0xf3e6c9)
 for(let i=0;i<8;i++){
  const root=group(scene),g=group(root),head=group(g,0,.135,.163)
  let color=i%3===1?wing:milk
  ball(g,color,0,.064,0,.135,.124,.284)
  for(let s of [-1,1]){
   ball(g,i%2?rock:wing,s*.079,.098,-.037,.089,.078,.235).rotation.x=.17
   ball(head,ink,s*.069,.12,.051,.012,.012,.012)
  }
  ball(head,color,0,.045,0,.074,.109,.069)
  ball(head,i%3===1?jade:color,0,.114,.023,.089,.088,.09)
  ball(head,bill,0,.093,.132,.054,.023,.086)
  ball(g,color,0,.105,-.253,.09,.05,.123).rotation.x=.4
  const rings=Array.from({length:3},()=>{let m=new T.MeshBasicMaterial({color:0xdaf9ef,side:T.DoubleSide,transparent:true,depthWrite:false})
   const o=mesh(root,new T.RingGeometry(.978,1,44),m);o.rotation.x=-PI/2;o.castShadow=false;return o})
  g.traverse(o=>o.castShadow=false)
  ducks.push({root,g,head,rings})
 }
 return t=>ducks.forEach(({root,g,head,rings},i)=>{
  let a=.095*t+i*1.48,r=3.3+i%3
  root.position.set((i<4?25:46)+cos(a)*r,lakeY+.009,(i<4?60:33)+sin(a)*r)
  root.rotation.y=-a;g.position.y=.012*sin(4*t+i);head.rotation.y=.36*sin(t*1.6+i);head.rotation.x=.79*max(0,sin(t*.94+i))**16
  rings.forEach((o,j)=>{let s=(t*.43+j/3+i*.1)%1;o.scale.set(.155+s*.56,.3+s*.44,1);o.position.z=-s*.94;o.material.opacity=.46*(1-s)})
 })
})()
