// Lake polygon and island cutouts come from the same local OSM extract as v1.
const route=p=>p.map(v=>new T.Vector2(v.x,-v.z))
const waterShape=new T.Shape(route(outline));isles.forEach(i=>waterShape.holes.push(new T.Path(route(i))))
const shader={uniforms:{color:{value:C(0x0d7973)},tDiffuse:{value:null},textureMatrix:{value:null},time:{value:0},haze:{value:C(0xffe0a1)}},
vertexShader:`uniform mat4 textureMatrix; varying vec4 st;varying vec3 world;
void main(){st=textureMatrix*vec4(position,1.);world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`uniform sampler2D tDiffuse;uniform vec3 color,haze;uniform float time;varying vec4 st;varying vec3 world;
float hash(vec2 a){return fract(sin(dot(mod(a,197.),vec2(24.34,87.11)))*2125.487);}
float noise(vec2 p){vec2 a=floor(p),b=smoothstep(0.,1.,fract(p));return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
void main(){
vec2 p=world.xz;float t=time*.43;vec2 uv=st.xy/st.w;
float q=noise(p*vec2(.8,4.)-t)+.56*noise(p*vec2(2.,8.)+t)+.3*noise(p*vec2(6.,15.)-t*.4)-.93;
vec2 off=vec2(.0025*sin(2.*p.y+q+t),.009*q+.001*sin(p.y*.9+t));
vec3 img=texture2D(tDiffuse,clamp(uv+off,vec2(.002),vec2(.998))).rgb;
float f=pow(1.-clamp(normalize(cameraPosition-world).y,0.,1.),3.);
vec3 lake=color*(.58+.73*noise(p*.053)+.18*q);
vec3 c=mix(lake,img,.38+.44*f)+haze*smoothstep(.59,.91,q)*.31;
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`}
const mirror=new T.Reflector(new T.ShapeGeometry(waterShape),{textureWidth:small?640:1280,textureHeight:small?640:896,multisample:0,clipBias:.0003,shader})
mirror.rotation.x=-PI/2;mirror.position.y=lakeY;scene.add(mirror)
const skyM=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{zen:{value:C(0x458dcc)},low:{value:C(0xfff2df)},aura:{value:C(0xffd896)},sunDir:{value:V(-.53,.24,-1).normalize()}},
vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec3 dir;uniform vec3 zen,low,aura,sunDir;
void main(){vec3 d=normalize(dir);float r=distance(d,sunDir);vec3 c=mix(low,zen,pow(clamp(d.y*2.4,0.,1.),.63));
c+=aura*(.17*exp(-r*4.)+.5*exp(-r*28.)+.85*(1.-smoothstep(.021,.023,r)));
gl_FragColor=vec4(c,1.);
#include <encodings_fragment>
}`})
const dome=new T.Mesh(new T.SphereGeometry(1820,48,24),skyM);scene.add(dome)
const distant=[]
function mountain(index){
 let snow=index===0,side=index===2,N=small?180:324,M=small?26:50,pos=[],ix=[],colors=[]
 for(let i=0;i<=N;i++){
  let x=(i/N-.5)*2
  let saw=0
  for(let j=0;j<7;j++)saw+=sin(x*pow(2,j)*17+j*2)*.47**j
  let crest=snow? .063+.137*exp(-(((x+.214)*4.52)**2))+.041*exp(-(((x+.34)*11)**2))+.016*saw+.008*sin(x*94):side?.1+.24*exp(-((x+.24)**2)*8)+.29*exp(-((x-.2)**2)*12)+.012*saw:.071+.024*saw+.025*sin(8*x)
  for(let j=0;j<=M;j++){
   let t=j/M,fold=.5*sin(x*105+t*3)+.31*sin(x*211-t*4)+.18*sin(x*470+t*3)
   let y=crest*(1.07*t-.07),z=(snow?840:side?305:480),dist=z*(.64+.36*t+.043*fold*(1.1-t)+.012*saw)
   let rough=(rnd()-.5)*.007
   if(side)pos.push(dist-74,z*(y+rough),x*z*2.3-62)
   else pos.push(x*z*1.73,z*(y+rough),-dist)
   let snowy=snow&&y>.118+fold*.028+.014*sin(x*51)+rough*3
   let tint=C(side?0x3c6049:snowy?0xdadee0:snow?0x597a9a:0x4a7277)
   if(snow&&!snowy)tint.lerp(C(0xadc2ca),.35)
   tint.multiplyScalar(.76+.24*fold+.22*rnd());colors.push(...tint.toArray())
   let a=i*(M+1)+j;if(j<M&&i<N)ix.push(a,a+M+1,a+1,a+1,a+M+1,a+M+2)
  }
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ix);g.computeVertexNormals()
 let m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,fog:false})
 let o=new T.Mesh(g,m);scene.add(o);distant.push(m)
}
mountain(0);mountain(1)
const edge=group(scene),stoneColors=[0xa5967c,0x82765a,0x585945,0x8e9179].map(c=>mat(c,grain)),bark=mat(0x574431,woodgrain),ground=mat(0x627949,grain,{side:T.DoubleSide})
barkMaterial=bark
grain.repeat.set(1,1)
function land(shape){let g=new T.ShapeGeometry(shape);g.rotateX(-PI/2);let m=mesh(edge,g,ground,0,.46,0);m.castShadow=false}
const landRing=new T.Shape([[-930,-1100],[930,-1100],[930,1200],[-930,1200]].map(([x,y])=>new T.Vector2(x,y)));landRing.holes.push(new T.Path(route(outline)));land(landRing)
const leafMap=texture(192,192,g=>{
 for(let i=0;i<480;i++){
  let a=rnd()*PI*2,d=rnd()**.65*86,x=96+cos(a)*d,y=96+sin(a)*d
  g.fillStyle=['#e3eaba','#fffce0','#8eac73','#b3c883'][i%4]
  g.beginPath();g.ellipse(x,y,3+rnd()*5,2+rnd()*2,a,0,2*PI);g.fill()
 }
})
const foliage=[0x577437,0x305d43,0x688747,0x9ba54c,0x427042,0x235941].map(c=>new T.MeshLambertMaterial({map:leafMap,color:c,alphaTest:.41,side:T.DoubleSide})),quad=new T.PlaneGeometry()
function spray(x,y,z,r,m,num){
 for(let j=0;j<num;j++){
  const a=rnd()*PI*2,b=rnd()*PI,d=r*.61*rnd()**.4
  let p=part(edge,quad,m,x+cos(a)*d*sin(b),y+cos(b)*d,z+sin(a)*d*sin(b),r,r,1);p.rotation.set(rnd()*PI,rnd()*PI,rnd()*PI)
 }
}
const willowMap=texture(96,512,(g)=>{
 g.strokeStyle='#625b20';g.lineWidth=1.5;g.beginPath()
 for(let j=0;j<510;j++)g.lineTo(48+sin(j*.014)*9,j);g.stroke()
 for(let i=0;i<95;i++){
  let y=rnd()*492,s=i%2?1:-1
  g.fillStyle=i%3?'#adc846':'#789843';g.beginPath();g.ellipse(48+sin(y*.014)*9+s*7,y,3,16,s*.52,0,PI*2);g.fill()
 }
})
const tassel=new T.MeshLambertMaterial({map:willowMap,side:T.DoubleSide,alphaTest:.38})
function tree(x,z,h,willow=false){
 let root=V(x,.37,z),top=V(x+.14*h,.52*h,z)
 strut(edge,bark,root,top,h*.032)
 let m=foliage[Math.floor(rnd()*6)]
 for(let j=0;j<(willow?11:6);j++){
  let a=j*2.4,tip=top.clone().add(V(cos(a)*.31,.086+rnd()*.25,sin(a)*.31).multiplyScalar(h)),joint=tip.clone().lerp(top,.44);joint.y+=.064*h
  strut(edge,bark,top,joint,h*.014);strut(edge,bark,joint,tip,h*.008)
  spray(tip.x,tip.y,tip.z,h*(willow?.172:.259),willow?foliage[2]:m,small?6:10)
  if(willow)for(let k=0;k<13;k++){
   let l=h*(.24+rnd()*.35)
   let p=part(edge,quad,tassel,tip.x+(rnd()-.5)*h*.24,tip.y-l*.43,tip.z+(rnd()-.5)*h*.24,h*.068,l,1)
   p.rotation.set(.105*cos(a),rnd()*PI,.13*sin(a))
  }
 }
}
const bankLines=[outline]
for(let shore of isles){
 if(shore.some(v=>v.distanceTo(P)<9))continue
 land(new T.Shape(route(shore)));bankLines.push(shore)
}
for(let shore of bankLines)for(let j=1;j<shore.length;j++){
 const a=shore[j-1],b=shore[j],n=Math.ceil(a.distanceTo(b)/1.03)
 for(let k=0;k<n;k++){
  let p=a.clone().lerp(b,k/n),{x,z}=p
  if(abs(z)>189||abs(x)>160)continue
  let o=part(edge,lump,stoneColors[k%4],x,.18,z,1.01+rnd()*.46,.44+rnd()*.43,.97);o.rotation.set(rnd()*.36,rnd()*PI,rnd()*.25)
  if(abs(z-(42.85+.257*(x-35.51)))<4||abs(z+16)<3&&abs(x-20)<8)continue
  if(k%2===0)spray(x,.87,z,1.55,foliage[k%6],5)
  if(rnd()<.14&&!(x<25&&x>-27&&z>6&&z<104))tree(x,z,5+rnd()*7)
 }
}
for(let j=0;j<155;j++){
 let x=rnd()*285-144,z=-84-rnd()*134
 if(j<60){x=78+rnd()*44;z=-90+rnd()*188}
 if(abs(x)<34&&z<0)continue
 tree(x,z,6+rnd()*13)
}
for(let a of [[-4,42,7.3],[-18,21,9.7],[66,59,12],[24,-6,9.2],[61,14,10],[-13,49,10],[-36,-5,12]])tree(...a,true)
pack(edge)
