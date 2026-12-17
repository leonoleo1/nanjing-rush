'use strict'
let inspectMode=false,spin=-.72,tilt=.23,zoom=1
let previewKit=false
$('showKit').onclick=()=>{previewKit=!previewKit;dirty=true;$('showKit').textContent=previewKit?'隐藏装备':'显示装备'}
const fingers=new Map()
function toggleInspect(){
 inspectMode=!inspectMode;dirty=true
 document.body.classList.toggle('inspect',inspectMode)
 $('inspect').textContent=inspectMode?'返回车库':'360° 看车'
 if(!inspectMode){
 display.forEach(o=>{o.visible=true;o.rotation.y=-.67;o.getObjectByName("modules").visible=true})
 park.visible=true
 }else{spin=-.84;zoom=.89;tilt=.105}
}
$('inspect').onclick=toggleInspect
// The inspection studio borrows the actual equipped car for both passes.
let studio
function makeStudio(){
 const scene=new T.Scene(),mirror=new T.PerspectiveCamera()
 scene.background=canvasTex(1024,512,(c,w,h)=>{
 const g=c.createRadialGradient(550,360,20,530,350,620)
 g.addColorStop(0,'#b5c6d4');g.addColorStop(.5,'#617385');g.addColorStop(1,'#192637')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 })
 scene.add(new T.HemisphereLight(0xf1f7ff,0x9ea4b6,1.28))
 put(scene,new T.DirectionalLight(0xfff6e6,2.35),4,6,5)
 put(scene,new T.DirectionalLight(0xc4dfff,2.8),-5,3,-4)
 const rt=new T.WebGLRenderTarget(640,320)
 const resolution=new T.Vector2()
 const floor=new T.Mesh(new T.PlaneGeometry(80,80),new T.ShaderMaterial({
 uniforms:{reflection:{value:rt.texture},resolution:{value:resolution}},
 transparent:true,depthWrite:false,
 vertexShader:`varying vec3 vPos;
 void main(){
 vPos=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 }`,
 fragmentShader:`uniform sampler2D reflection;
 uniform vec2 resolution;
 varying vec3 vPos;
 void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 uv.y=1.-uv.y;
 float d=length(vPos.xz);
 float light=exp(-.066*d*d);
 vec3 c=mix(vec3(.071,.095,.132),vec3(.41,.45,.49),light);
 vec2 b=vec2(.0015,.0045)*clamp(d*.6,.2,1.8);
 vec4 r=texture2D(reflection,uv)*.36;
 r+=.16*(texture2D(reflection,uv+b)+texture2D(reflection,uv-b)+texture2D(reflection,uv+vec2(b.x,-b.y))+texture2D(reflection,uv+vec2(-b.x,b.y)));
 c=mix(c,r.rgb,.32*r.a*light);
 gl_FragColor=vec4(c,1.-smoothstep(4.,13.,d));
 #include <colorspace_fragment>
 }`
 }))
 floor.rotation.x=-PI/2;floor.renderOrder=-3;scene.add(floor)
 return car=>{
 const parent=car.parent,x=car.position.x,background=scene.background
 const shadows=car.children.filter(item=>item.material===shadowMat)
 const target=renderer.getRenderTarget()
 renderer.getDrawingBufferSize(resolution)
 rt.setSize(640,Math.min(960,Math.round(640/camera.aspect)))
 scene.add(car);car.position.x=0
 try{
 mirror.copy(camera);mirror.position.y*=-1;mirror.lookAt(0,-.8,0)
 floor.visible=false;scene.background=null
 for(const shadow of shadows)shadow.visible=false
 renderer.setRenderTarget(rt);renderer.render(scene,mirror)
 renderer.setRenderTarget(target);scene.background=background;floor.visible=true
 for(const shadow of shadows)shadow.visible=true
 renderer.render(scene,camera)
 }finally{
 for(const shadow of shadows)shadow.visible=true
 scene.background=background;floor.visible=true
 renderer.setRenderTarget(target)
 car.position.x=x;parent.add(car)
 }
 }
}
function showVehicle(x){
 focus=x;park.visible=false
 display.forEach((o,i)=>{o.visible=i===state.car;o.getObjectByName("modules").visible=previewKit;o.rotation.y=i===state.car?spin:-.67})
 let range=Math.max(4.16,6.18/camera.aspect)*zoom
 camera.fov=Math.atan(range/15)*360/PI;camera.updateProjectionMatrix()
 camera.position.set(0,1+7.5*Math.sin(tilt),7.5*Math.cos(tilt))
 camera.lookAt(0,.8,0);studio??=makeStudio();studio(display[state.car])
}
const canvas=$('view')
canvas.addEventListener('pointerdown',e=>{
 if(!inspectMode||trip)return
 canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)
})
for(let action of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(action,e=>fingers.delete(e.pointerId))
canvas.addEventListener('pointermove',e=>{
 const old=fingers.get(e.pointerId)
 if(!old||!inspectMode||trip)return
 if(fingers.size===1){
 spin+=(e.clientX-old.clientX)*.009;tilt=clamp(tilt+(e.clientY-old.clientY)*.005,.038,.96)
 }else{
 const second=[...fingers.values()].find(a=>a.pointerId!==e.pointerId)
 const span=a=>Math.max(2,Math.hypot(a.clientX-second.clientX,a.clientY-second.clientY))
 zoom=clamp(zoom*span(old)/span(e),.55,1.28)
 }
 dirty=true;fingers.set(e.pointerId,e)
})
canvas.addEventListener('wheel',e=>{
 if(!inspectMode||trip)return
 dirty=true;e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.55,1.28)
},{passive:false})

// Shared roadside tree silhouettes. Layered cutouts add leaf detail without per-leaf draw calls.
function canopy(snow){
 return cached(mats,'leaves'+snow,()=>{
 const texture=canvasTex(512,512,c=>{
 let k=131,random=()=>{k=k*16807%2147483647;return k/2147483647}
 for(let i=0;i<105;i++){
 let u=random()*tau,d=Math.sqrt(random()),x=256+176*Math.cos(u)*d,y=252+179*Math.sin(u)*d
 let bright=(1-y/512)*.5+random()*.45
 for(let j=0;j<165;j++){
 let a=random()*tau,r=Math.sqrt(random())*55,t=bright+random()*.25-.14
 c.fillStyle=snow?'hsl(209,32%,'+(48+t*51)+'%)':'hsl('+(126-t*48)+',43%,'+(12+t*43)+'%)'
 c.beginPath();c.ellipse(x+Math.cos(a)*r,y+Math.sin(a)*r,8.8,4.2,random()*PI,0,tau);c.fill()
 }
 }
 })
 return new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,alphaTest:.48})
 })
}
function leafyStreets(){
 for(let tile of tiles){
 const trees=new T.InstancedMesh(new T.PlaneGeometry(1,1),canopy(false),4*11*2)
 const t=new T.Object3D()
 let n=0
 for(let i=0;i<4;i++)for(let j=-80;j<=80;j+=16){
 let a=i*PI/2
 let height=4.7+.52*Math.cos(j*47+i)
 for(let q=0;q<2;q++){
 t.position.set(j*Math.cos(a)+85*Math.sin(a),height,85*Math.cos(a)-j*Math.sin(a))
 t.rotation.y=a+q*PI/2+.43
 t.scale.set(6.45,height*1.35,1)
 t.updateMatrix();trees.setMatrixAt(n++,t.matrix)
 }
 }
 trees.name='foliage';tile.add(trees)
 }
}
function district(row,index){
 for(let x of [-65,-39,-13,13,39,65]){
 if(index===1){
 for(let y=7;y<13;y+=4){
 for(let s of [-1,1]){
 box(row,0xe8d8b9,x+s*5,y,81,7,.24,2.22)
 box(row,0x4b5d6b,x+s*5,y+.6,82,6.9,.94,.11)
 box(row,0x558848,x+s*5,y+.99,81.82,4.7,.44,.32)
 }
 }
 }else if(index===2){
 for(let j=-3;j<=3;j++){
 box(row,j%2?0xf5ebd9:0xc43e31,x+j*2.4,3.37,81.69,2.4,.17,2.46).rotation.x=.27
 }
 box(row,0x473c3b,x-8,1.5,82.4,.16,3,.16)
 box(row,0x473c3b,x+8,1.5,82.4,.16,3,.16)
 }else{
 box(row,0x243d60,x,4,81,21,1,.51)
 box(row,0x9bdcfd,x,4.56,81,21,.08,.5)
 for(let s of [-1,1])box(row,0xa6b6c6,x+s*9,2.5,81,1,5,1)
 }
 }
}
function chooseDistrict(tile){
 const {x,z}=tile.position
 const type=z>200?1:x<-200?0:2
 if(tile.userData.kind!==type){
 tile.userData.kind=type
 let old=tile.children.find(a=>a.name==='neighborhood')
 if(old)tile.remove(old)
 tile.pool??=[]
 const neighborhood=tile.pool[type]??=tiles[type].clone()
 neighborhood.name='neighborhood';tile.add(neighborhood)
 }
 const area=tile.pool[type]
 localSigns(tile,area)
 if(area.userData.weather!==trip.weather){area.getObjectByName('foliage').material=canopy(trip.weather===2);area.userData.weather=trip.weather}
}

// Render the city from below the street and project it only onto wet pavement.
const reflection={target:null,camera:new T.PerspectiveCamera(),matrix:new T.Matrix4(),frame:0}
const realSnow={value:0},wetness={value:0},snowCover={value:0},reflectionColor={value:null}
streetSurface.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,{mirrorMatrix:{value:reflection.matrix},reflectionColor,wetness,snowCover,realSnow})
 shader.vertexShader='varying vec3 streetPosition;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
 '#include <worldpos_vertex>\nstreetPosition=(modelMatrix*vec4(transformed,1.)).xyz;')
 shader.fragmentShader='varying vec3 streetPosition; uniform mat4 mirrorMatrix; uniform sampler2D reflectionColor; uniform float wetness,snowCover,realSnow;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 float grit=texture2D(map,vMapUv*0.26).g;
 if(wetness>0.0){
  vec4 proj=mirrorMatrix*vec4(streetPosition,1.);
  vec2 uv=.5+.5*proj.xy/max(.0001,proj.w);
  uv.y+=(grit-.09)*.14;
  vec3 reflected=texture2D(reflectionColor,uv).rgb;
  float gloss=clamp(.65-abs(normalize(vViewPosition).y)*.47+grit-.12,.15,.68);
  outgoingLight=mix(outgoingLight,reflected,gloss*wetness);
 }
 if(snowCover>0.0){
  vec2 edge=abs(mod(streetPosition.xz+100.,200.)-100.);
  float lane=min(edge.x,edge.y);
  float track=realSnow>.5?.74:smoothstep(.09,1.16,abs(abs(mod(lane,5.9)-2.95)-.92));
  outgoingLight=mix(outgoingLight,vec3(.73,.83,.93)*(.78+grit*2.)*snowCover,.45+track*.46);
 }
 #include <opaque_fragment>`)
}
function renderStreet(p){
 realSnow.value=p.real?1:0
 wetness.value=p.wet
 snowCover.value=p.weather===2?(p.night ? .23 : 1):0
 if(wetness.value&&!p.real?.inGarage){
 const m=reflection.camera
 if(!reflection.target)reflection.target=new T.WebGLRenderTarget(480,270)
 if(reflection.frame++%[5,3,2][budget16]===0||p.t<.2||budget16===2&&Math.abs(p.turn)>.18){
 m.copy(camera);m.position.y=2*p.ground-m.position.y
 const look=camera.getWorldDirection(new V());look.y*=-1;m.lookAt(look.add(m.position));m.updateMatrixWorld()
 reflection.matrix.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse)
 streetSurface.visible=false;way.visible=false
 renderer.shadowMap.autoUpdate=false
 renderer.setRenderTarget(reflection.target);renderer.render(city,m)
 renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=true
 streetSurface.visible=true;way.visible=true;reflectionColor.value=reflection.target.texture
 }
 }
 renderer.render(city,camera)
}
const driving=[
 {mass:1.57,accel:8.4,steering:1.44,grip:10,lean:.060,damping:8},
 {mass:1.26,accel:10.3,steering:1.77,grip:14,lean:.044,damping:13},
 {mass:2.16,accel:9.1,steering:1.27,grip:8,lean:.083,damping:7}
]
function suspension(p,dt,lastSpeed){
 const car=driving[state.car],load=clamp((p.v-lastSpeed)/dt,-16,12)
 const corner=clamp(p.turn*p.v/18,-1,1)
 const stiffness=car.damping+p.mods[3]*2
 const motion=1-Math.exp(-dt*stiffness)
 p.pitch+=(-load*.0036-p.pitch)*motion
 p.roll+=(corner*car.lean-p.roll)*motion
 p.sway*=Math.exp(-dt*4.6)
 const bump=Math.sin(p.x*.85+p.z*.64)*Math.sin(p.z*1.79-p.x*1.14)
 const target=bump*[.012,.026,.018][state.car]*Math.min(1,Math.abs(p.v)/11)/(1+p.mods[3]*.3)
 const hz=[14,24,17][state.car]
 p.spring+=((target-p.bounce)*hz*hz-p.spring*hz*1.34)*dt
 p.bounce+=p.spring*dt
}
function kickVehicle(p,o,lateral){
 let shove=clamp((p.v-o.speed*Math.cos(p.a-o.a))*.13,-2.3,2.3)
 p.sway=-Math.sign(lateral)*shove/driving[state.car].mass
}
// A short, bounded strip of wake particles for water, snow or tire smoke.
function spray(p,dt){
 if(!p.wake){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(96*3),3))
 const material=cached(mats,'spray',()=>new T.PointsMaterial({size:.22,color:0xe4ecff,transparent:true,opacity:.44,depthWrite:false,map:canvasTex(32,32,c=>{
 let g=c.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'white');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,32,32)
 })}))
 p.wake=put(city,new T.Points(geo,material));p.wake.frustumCulled=false
 p.dust=Array.from({length:96},()=>({life:0}))
 }
 const damaged=p.hp<32
 let emit=Math.abs(p.v)>5&&p.y<.5&&([1,2,3].includes(p.weather)||keys[' ']||p.slick>p.t)
 let attr=p.wake.geometry.attributes.position
 let dx=Math.sin(p.a),dz=-Math.cos(p.a)
 for(let [i,d] of p.dust.entries()){
 d.life-=dt
 if(d.life<=0&&damaged&&i%3===0){
 d.life=.4+Math.random()*.56
 d.x=p.x+dx*1.95+Math.random()*.41;d.z=p.z+dz*1.95+Math.random()*.41
 d.y=1.13+p.ground;d.vy=1+Math.random();d.speed=Math.random()-.5
 }else if(d.life<=0&&emit){
 let side=i%2?1:-1
 d.life=.15+Math.random()*.42
 d.x=p.x-dx*1.54-dz*side*.88;d.z=p.z-dz*1.54+dx*side*.88
 d.y=p.ground+.1;d.vy=.4+Math.random()*(1.2+p.wet*Math.abs(p.v)*.17);d.speed=side*Math.random()*1.6
 }
 if(d.life<=0){attr.setXYZ(i,0,-10,0);continue}
 d.x-=dz*d.speed*dt;d.z+=dx*d.speed*dt;d.y+=d.vy*dt
 attr.setXYZ(i,d.x,d.y,d.z)
 }
 attr.needsUpdate=true
}

// Layered value noise gives the rooftop a distant cloud bank at each time of day.
function morningSky(day){
 return cached(mats,'roofsky'+day,()=>canvasTex(1280,480,(ctx,w,h)=>{
 let foggy=[1,2,3,6].includes(day)
 let palette=foggy?['#9daec4','#e2e6ed','#768395']:day===4?['#edaaa1','#ffe0be','#ddaba3']:['#68b6ef','#ffe8c4','#a9cbed']
 let grad=ctx.createLinearGradient(0,0,0,h*.58)
 grad.addColorStop(0,palette[0]);grad.addColorStop(.87,palette[1])
 ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
 let values=Array.from({length:16384},()=>Math.random())
 function noise(x,y){
 let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
 u=u*u*(3-2*u);v=v*v*(3-2*v)
 const r=(i,j)=>values[(i%128)+128*(j%128)]
 return (r(a,b)*(1-u)+r(a+1,b)*u)*(1-v)+(r(a,b+1)*(1-u)+r(a+1,b+1)*u)*v
 }
 let image=ctx.getImageData(0,0,w,270),d=image.data
 for(let y=0;y<270;y++)for(let x=0;x<w;x++){
 let n=0
 for(let f=1;f<40;f*=2)n+=(noise(x*f/175,y*f/65)-.47)/f
 let a=clamp(n*3+.49+y/450,0,1)*.82
 let idx=(x+y*w)*4
 for(let i=0;i<3;i++)d[idx+i]+=((foggy?185:252)-d[idx+i])*a
 }
 ctx.putImageData(image,0,0)
 const glow=ctx.createRadialGradient(773,191,1,773,191,158)
 glow.addColorStop(0,'#fff6c4');glow.addColorStop(.16,'#fff3d688');glow.addColorStop(1,'#fff4da00')
 if(!foggy){ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)}
 }))
}
function roofFoliage(){
 let leaves=new T.InstancedMesh(new T.PlaneGeometry(1,1),canopy(false),30)
 let t=new T.Object3D()
 for(let i=0;i<30;i++){
 t.position.set((i-15)*.91,-.84+.26*Math.sin(i*13.6),-6.15)
 t.scale.set(2.52,2.14+.39*Math.sin(i*684),1)
 t.updateMatrix();leaves.setMatrixAt(i,t.matrix)
 }
 leaves.castShadow=false;roofScene.add(leaves);return leaves
}
const rooftopTrees=roofFoliage()
