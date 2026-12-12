// Use the camera's perspective depth to keep the subject crisp and defocus the far bank.
const lens=(()=>{
 let target,paused=false,shot=0,lastAngle=0
 const plate=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const post=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{
   image:{value:null},depth:{value:null},size:{value:new T.Vector2()},distanceToSubject:{value:1},amount:{value:1}
 },vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 st;uniform sampler2D image,depth;uniform vec2 size;uniform float distanceToSubject,amount;
 float range(vec2 p){float v=texture2D(depth,p).r;return .075/(1.-v*(1.-.075/2950.));}
 void main(){
  float dist=range(st);
  float blur=smoothstep(.12,.78,(dist-distanceToSubject)/distanceToSubject);
  vec3 color=texture2D(image,st).rgb;float weight=1.;
  if(blur>.001){
   vec2 dir=vec2(1.,0.);
   for(int i=0;i<32;i++){
    dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
    vec2 p=st+dir*sqrt((float(i)+.5)/32.)*blur*amount*vec2(size.y/size.x,1.);
    float w=smoothstep(1.12,1.56,range(p)/distanceToSubject);
    vec3 b=texture2D(image,p).rgb;
    w*=1.+dot(b,b);color+=b*w;weight+=w;
   }
  }
  vec3 c=color/weight;
  c*=1.-.36*dot(st-.5,st-.5);
  c=c*vec3(1.04,1.0,.98)+vec3(.002,.002,.005);
  gl_FragColor=vec4(c,1.);
  #include <encodings_fragment>
 }`})
 plate.add(new T.Mesh(new T.PlaneGeometry(2,2),post))
 const soft=new T.PointLight(0xffebdd,0,3,1.9);scene.add(soft)
 function draw(){
  if(mode!==3||!gpu.capabilities.isWebGL2){gpu.render(scene,cam);return}
  const u=post.uniforms,d=gpu.getDrawingBufferSize(u.size.value)
  if(!target){
    target=new T.WebGLRenderTarget(d.x,d.y,{depthBuffer:true})
    target.samples=small?0:4;target.depthTexture=new T.DepthTexture(d.x,d.y,T.UnsignedIntType)
    u.image.value=target.texture;u.depth.value=target.depthTexture
  }else if(target.width!==d.x||target.height!==d.y)target.setSize(d.x,d.y)
  u.distanceToSubject.value=cam.position.distanceTo(controls.target)
  u.amount.value=shot===0?.012:.0045
  gpu.setRenderTarget(target);gpu.render(scene,cam);gpu.setRenderTarget(null);gpu.render(plate,ortho)
 }
 function track(reset=false){
  let center=cast.lead.root.getWorldPosition(V())
  center.y+=shot===0?1.46:.887
  const heading=cast.lead.root.rotation.y+bridge.rotation.y
  if(reset){
   const dir=heading
   const a=dir-(shot===0?.51:.37),r=shot===0?1.1:3.71
   cam.position.copy(center).add(V(sin(a)*r,shot===0?.09:.86,cos(a)*r))
   controls.minDistance=shot===0?.69:1.5;controls.maxDistance=6.5;controls.maxPolarAngle=PI*.56;controls.minPolarAngle=PI*.26
   cam.fov=shot===0?(cam.aspect<.8?44:32):(cam.aspect<.8?47:40)
   cam.updateProjectionMatrix()
  }else cam.position.sub(controls.target).applyAxisAngle(V(0,1,0),heading-lastAngle).add(center)
  lastAngle=heading
  controls.target.copy(center);controls.update()
  soft.position.copy(center).lerp(cam.position, .61);soft.position.y+=.32
  soft.intensity=(shot===0?.22:1.45)*(.9+timeIndex*.23)
 }
 function choose(i){
  shot=i;track(true);document.querySelectorAll('#shots button').forEach((b,j)=>{if(j<2)b.setAttribute('aria-pressed',i===j)})
 }
 function stop(){
  controls.minDistance=4;controls.maxDistance=125;controls.minPolarAngle=0;controls.maxPolarAngle=PI*.5;soft.intensity=0
  paused=false;document.querySelector('#freeze').textContent='定格'
 }
 function toggle(){
  paused=!paused;document.querySelector('#freeze').textContent=paused?'继续':'定格'
 }
 return {draw,track,choose,stop,toggle,get paused(){return paused}}
})()
