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
function addRidge(){
 const g=new T.PlaneGeometry(850,1160,small?92:173,small?142:265)
 g.rotateX(-PI/2);g.translate(507,0,-265)
 let coords=g.attributes.position,colors=[],forest=group(scene),patch=new T.IcosahedronGeometry(1)
 const leafy=[0x425934,0x4d6b45,0x39553d,0x5c7143].map(c=>new T.MeshLambertMaterial({color:c,flatShading:true}))
 for(let i=0;i<coords.count;i++){
  let x=coords.getX(i),z=coords.getZ(i),h=hillHeight(x,z)
  const roughness=sin(.091*x+z*.027)+.6*sin(.17*z+.08*x)
  let y=h-.55+min(1,h/20)*(roughness*1.6+1.8*rnd())
  coords.setY(i,y)
  let amt=T.MathUtils.smoothstep(roughness+.3*rnd(),.59,1.63)
  let c=C(0x39583a).lerp(C(0x738145),rnd()*.8).lerp(C(0xaa8e6b),amt*.87)
  colors.push(...c.toArray())
  if(x<390&&z<250&&z> -470&&h>4&&rnd()<.53-amt*.48){
   let r=(small?8:5)+rnd()*6
   part(forest,patch,leafy[i%4],x,y+.39*r,z,r,r*.9,r*.92)
  }
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 const hill=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));scene.add(hill)
 pack(forest);forest.traverse(o=>o.castShadow=false)
 // Context architecture generated from the oriented bounds of mapped footprints.
 const houses=group(scene),walls=mat(0xd4c3a3),roofMat=mat(0x475055)
 for(let f of data.features){
  if(!f.tags?.building||f.id==='129476847')continue
  let line=f.coordinates.map(geo),edges=line.slice(1).map((p,i)=>p.clone().sub(line[i]))
  if(edges.length<3)continue
  let axis=edges.sort((a,b)=>b.lengthSq()-a.lengthSq())[0].normalize(),normal=V(-axis.z,0,axis.x)
  const range=d=>{let list=line.map(p=>d.dot(p));return [(max(...list)+min(...list))/2,max(...list)-min(...list)]}
  let [x,w]=range(axis),[z,d]=range(normal),c=axis.multiplyScalar(x).addScaledVector(normal,z)
  if(d<2||w>52||d>40||abs(c.x)>275||c.z>240||c.z< -450||c.distanceTo(P)<21||abs(c.z-42.85-.257*(c.x-35.51))<6)continue
  let a=Math.atan2(normal.x,normal.z),row=group(houses,c.x,.46+hillHeight(c.x,c.z),c.z,a),h=c.x< -100?6.4:3.75
  box(row,walls,0,h*.5,0,w*.95,h,d*.94)
  for(let s of [-1,1]){
   box(row,roofMat,0,h+.095*d,s*(d*.25+.22),w+1,.33,d*.55+.55).rotation.x=.33*s
   for(let j=-1;j<=1;j++)box(row,timber,j*.29*w,h*.59,s*d*.473,.19*w,h*.38,.14)
  }
 }
 pack(houses)
}
addRidge()
