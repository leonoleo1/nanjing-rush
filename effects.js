'use strict'
// Offline synthesis. Build each waveform once, then vary pitch and stereo position.
const effectClips=new Map(),voices=new Set()
let effectsBus
function stopEffects(){
 for(const source of voices)source.stop()
 voices.clear()
}
function waveform(id){
 const rate=32000,length={laser:1.35,cannon:2.25,burst:.34,crash:1,scrape:.59,hit:.32,blast:1.34}[id]
 const samples=new Float32Array(Math.ceil(length*rate))
 let seed=37291,low=0,mid=0,air=0,phase=0
 const sin=Math.sin,exp=Math.exp
 for(let i=0;i<samples.length;i++){
 const t=i/rate,n=((seed=seed*16807%2147483647)/1073741824)-1
 low+=(n-low)*.031;mid+=(n-mid)*.145;air+=(n-air)*.62
 const crack=air-mid,thud=mid-low
 let v=0
 if(id==='laser'){
 // Rising power supply followed by a fast descending frequency-modulated pulse.
 const u=t-.085
 if(u<0)v=.16*sin(tau*(395*t+5810*t*t))*t/.085+.11*crack
 else{
 phase+=tau*(133+2080*exp(-u*13)+640*exp(-u*53))/rate
 const carrier=sin(phase+2.2*sin(phase*.52)*exp(-u*6))
 v=(.48*carrier+.16*sin(phase*1.009)+.23*thud)*exp(-u*5.2)
 v+=.82*crack*exp(-u*37)+.28*sin(tau*85*u)*exp(-u*8)
 v+=.07*sin(phase*3.014)*exp(-u*3.9)
 }
 }else if(id==='cannon'||id==='blast'||id==='burst'){
 const small=id==='burst',u=t*(small?5.4:id==='blast'?1.36:1)
 const blast=1.45*crack*exp(-u*41)+2.4*thud*exp(-u*12)
 const punch=sin(tau*(39*u+2.75*(1-exp(-u*44))))*(1-exp(-u*420))*exp(-u*7)
 const rumble=low*(2.55+.46*sin(34*u))*exp(-u*2.86)
 v=blast+rumble+.88*punch+.14*sin(2*tau*69*u)*exp(-u*7)
 if(t>.047)v+=.31*crack*exp(-(t-.047)*(small?145:21))
 if(!small&&t>.17)v+=.38*thud*exp(-5*(t-.17))
 }else{
 const scrape=id==='scrape',u=t*(id==='hit'?3.4:1)
 v=(scrape ? .12:1)*(1.9*thud+.65*sin(tau*(68*u+1.4*(1-exp(-u*64)))))*exp(-u*14)
 v+=crack*(.48+.36*sin(115*u)+.16*sin(331*u))*exp(-u*(scrape?5:10))
 for(const f of [371,613,957,1733])v+=.086*sin(tau*f*u+sin(97*u))*exp(-u*(scrape?6:13))
 if(id==='crash'&&t>.065)v+=crack*Math.max(0,sin(222*t)+.3)*exp(-6*(t-.065))
 }
 samples[i]=Math.tanh(v)*Math.min(1,t*1400,(length-t)*19)
 }
 for(const [seconds,gain] of [[.062,.19],[.126,.14],[.219,.105],[.39,.07]]){
 const delay=Math.round(rate*seconds)
 let dull=0
 for(let j=delay;j<samples.length;j++){
 dull+=(samples[j-delay]-dull)*.48
 samples[j]+=dull*gain*(id==='burst' ? .43:1)
 }
 }
 return samples
}
function playEffect(id,gain=1,o=null){
 if(!sound||!audioCtx||modal.open)return
 const ctx=audioCtx
 if(!effectsBus){
 effectsBus=ctx.createDynamicsCompressor()
 effectsBus.threshold.value=-13;effectsBus.ratio.value=6;effectsBus.attack.value=.002;effectsBus.release.value=.17
 effectsBus.connect(ctx.destination)
 }
 if(!effectClips.has(id)){
 const samples=waveform(id),clip=ctx.createBuffer(1,samples.length,32000)
 clip.copyToChannel(samples,0);effectClips.set(id,clip)
 }
 const src=ctx.createBufferSource(),level=ctx.createGain(),pan=ctx.createStereoPanner()
 src.buffer=effectClips.get(id);src.playbackRate.value=.966+Math.random()*.068
 const d=o?dist(o,trip):0
 if(o)pan.pan.value=clamp(((o.x-trip.x)*Math.cos(trip.a)+(o.z-trip.z)*Math.sin(trip.a))/Math.max(6,d),-.88,.88)
 level.gain.value=gain*(trip?.view===1 ? .75:1)/(1+d*.029)
 src.connect(level).connect(pan).connect(effectsBus)
 voices.add(src);src.onended=()=>voices.delete(src)
 // Early reflections from the two sides of the street.
 if(['laser','cannon','blast'].includes(id)){
 for(const side of [-1,1]){
 const echo=ctx.createDelay(.35),gainNode=ctx.createGain(),wall=ctx.createStereoPanner(),filter=ctx.createBiquadFilter()
 echo.delayTime.value=(side<0?.074:.133)*(trip?.view===1?.68:1)
 filter.frequency.value=id==='laser'?4100:1350
 gainNode.gain.value=side<0?.24:.15
 wall.pan.value=side*.8
 level.connect(echo).connect(filter).connect(gainNode).connect(wall).connect(effectsBus)
 }
 }
 src.start()
}
// Each damaged vehicle owns its mesh. Other vehicles share the untouched original.
function releaseWreck(o){
 if(o.skin){o.skin.geometry.dispose();o.skin=null}
}
function damageTraffic(p,o,amount,point){
 if(!o.skin){
 o.skin=o.obj.children.find(m=>m.isMesh&&m.material.vertexColors)
 if(!o.skin)return
 o.skin.geometry=o.skin.geometry.clone()
 }
 const g=o.skin.geometry,{position:pos,color}=g.attributes
 o.obj.updateMatrixWorld(true)
 const half=o.half||2.2
 const local=o.obj.worldToLocal(point?point.clone():new V(p.x,.88,p.z))
 local.x=clamp(local.x,-1,1);local.y=clamp(local.y,.5,1.62);local.z=clamp(local.z,-half,half)
 const dead=o.hp<=0,force=clamp(amount/80,.09,1),radius=.56+force*1.73
 detachPart(p,o,local,force)
 if(!dead&&o.broken.has('tire')&&!o.punctured){
 o.punctured=Math.sign(local.x)||1
 o.speed*=.57
 if(o.cruise)o.cruise*=.42
 }
 for(let j=0;j<pos.count;j++){
 let x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
 const falloff=Math.max(0,1-Math.hypot(x-local.x,y-local.y,z-local.z)/radius)
 const dent=force*falloff
 const shade=dead ? .13:1-.76*dent
 color.setXYZ(j,color.getX(j)*shade,color.getY(j)*shade,color.getZ(j)*shade)
 const fold=Math.sin((x+z)*15+y*8)*dent*.12
 pos.setXYZ(j,x*(1-.24*dent)+fold,y*(dead ? .74:1-.16*dent)+fold*.48,z*(1-.22*dent)-fold)
 }
 color.needsUpdate=pos.needsUpdate=true;g.computeVertexNormals()
 const hit=o.obj.localToWorld(local.clone())
 if(!o.marks)o.marks=group(o.obj)
 if(o.marks.children.length<15){
 const mark=box(o.marks,0x211e20,local.x,local.y,local.z,.12+force*.36,.09+force*.19,.12+force*.3)
 mark.rotation.z=Math.random()*.8
 }
 for(let j=0;j<(dead?23:amount>35?12:5);j++){
 const shard=box(city,j%3?solid(0xffba46):trim,hit.x,hit.y,hit.z,.036,.05,.12+Math.random()*.18)
 fx.push({obj:shard,t:0,duration:.25+Math.random()*.5,fragment:new V((Math.random()-.5)*10,Math.random()*6,(Math.random()-.5)*10)})
 }
 if(!o.smoke&&o.hp<=o.maxHP*.6){
 o.smoke=group(o.obj,local.x*.8,1.16,local.z*.72)
 const soot=cached(mats,'wreckSmoke',()=>new T.SpriteMaterial({map:canvasTex(64,64,c=>{
 const q=c.createRadialGradient(32,32,0,32,32,32)
 q.addColorStop(0,'#1b1921cc');q.addColorStop(.53,'#33303988');q.addColorStop(1,'#49475200')
 c.fillStyle=q;c.fillRect(0,0,64,64)
 }),transparent:true,depthWrite:false}))
 for(let j=0;j<7;j++)put(o.smoke,new T.Sprite(soot))
 }
 if(!dead)return
 o.wreck=true
 ;(p.fuses??=[]).push({o,at:p.t+.46,depth:o.chainDepth||0})
 for(const child of o.obj.children)if(child!==o.skin&&child!==o.smoke)child.visible=false
 if(!o.slide)p.cleared++
 const speed=Math.max(2,o.speed*.83)
 o.slide={vx:speed*Math.sin(o.a),vz:-speed*Math.cos(o.a),spin:local.x*1.65,age:0,chain:0}
 o.speed=0
 o.fire=group(o.obj,local.x*.66,1,local.z*.68)
 for(let j=0;j<6;j++){
 const material=cached(mats,'fireSprite',()=>new T.SpriteMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:canvasTex(96,160,c=>{
 for(let i=0;i<28;i++){
 const x=48+Math.sin(i*2.3)*i*.76,y=17+i*4.12,r=9+i*.94
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,i>16?'#fff2a1de':'#ff8e09cb')
 g.addColorStop(.47,'#ff55087d');g.addColorStop(1,'#ff190000')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 })}))
 const flame=put(o.fire,new T.Sprite(material),Math.sin(j*2.4)*.74,0,Math.cos(j*2)*.54)
 flame.scale.x=.8+j*.11
 }
 blast(hit.x,hit.y,hit.z,0xff841c,1.32)
 if(!(p.t<p.battle.blastTime)){playEffect('blast',.56,o);p.battle.blastTime=p.t+.09}
}
function burning(o,t){
 if(o.cut){
 const heat=clamp((o.hot-t)/2,0,1)
 o.cut.material=heat>.65?solid(0xffefa7):heat>.33?solid(0xff8523):heat>0?solid(0xdc3411):trim
 o.cut.scale.set(.11+heat*.13,.64+heat*.32,.13+heat*.17)
 }
 if(!o.smoke)return
 o.smoke.children.forEach((s,i)=>{
 const age=(i/7+t*.68)%1,r=(.48+age*2.2)*(o.wreck?1.5:.8)
 s.position.set(age*.76+Math.sin(i*4+t)*.17,age*(o.wreck?4:2.4),age*.49)
 s.scale.setScalar(r)
 })
 if(o.fire)o.fire.children.forEach((s,j)=>{
 s.scale.y=2.04+.81*Math.sin(t*18+j*7)
 s.position.y=s.scale.y*.39
 })
}

// Use the least-penetrating separating axis. Preserve tangential velocity in a scrape.
function resolveBump(p,o){
 const dx=o.x-p.x,dz=o.z-p.z,s=specs[state.car]
 const half=o.half||2.2,width=half>2.3?1.22:.98
 const extent=(theta,len,w)=>Math.abs(Math.sin(theta))*len+Math.abs(Math.cos(theta))*w
 let depth=Infinity,nx=0,nz=0
 for(const a of [p.a,p.a+PI/2,o.a,o.a+PI/2]){
 const x=Math.cos(a),z=Math.sin(a),project=x*dx+z*dz
 const penetration=extent(p.a-a,s.l,s.w)+extent(o.a-a,half,width)-Math.abs(project)
 if(penetration<depth){depth=penetration;nx=x*Math.sign(project||1);nz=z*Math.sign(project||1)}
 }
 const fx=Math.sin(p.travel),fz=-Math.cos(p.travel)
 const ox=o.slide?.vx??Math.sin(o.a)*o.speed,oz=o.slide?.vz??-Math.cos(o.a)*o.speed
 const vx=p.v*fx+p.sway*Math.cos(p.a)-ox,vz=p.v*fz+p.sway*Math.sin(p.a)-oz
 const closing=Math.max(0,vx*nx+vz*nz),tangent=vz*nx-vx*nz
 const mass=driving[state.car].mass*(state.car===2&&p.v>12?1.25:1),other=o.kind==='bus'?7.6:o.kind==='van'?3.4:1.48
 const restitution=clamp(.24-closing*.009,.055,.22)
 const impulse=(1+restitution)*closing/(1/mass+1/other)
 const drag=clamp(tangent*.16,-impulse*.27,impulse*.27)
 const ix=nx*impulse-nz*drag,iz=nz*impulse+nx*drag
 const scrape=Math.abs(tangent)>closing*1.35
 const force=clamp((impulse/mass+Math.abs(tangent)*.083)/12,.038,1)
 const age=o.slide?.age||0
 if(closing>.6||Math.abs(tangent)>1.5){
 impact(14,force,{scrape,dx,dz})
 const loss=(ix*fx+iz*fz)/mass
 p.v-=Math.sign(p.v)===Math.sign(loss)?Math.sign(loss)*Math.min(Math.abs(loss),Math.abs(p.v)*.47):loss
 p.sway=clamp(p.sway-(ix*Math.cos(p.a)+iz*Math.sin(p.a))/mass,-4,4)
 if(state.car===0)p.sway*=.76
 p.yaw+=clamp((dx*iz-dz*ix)*.034/mass,-.58,.58)
 strike(p,o,Math.ceil(force*(current().visual30===2?125:84)))
 if(closing>10){debris30(p,p.x+dx*.5,1,p.z+dz*.5,0xffb151,7);announce30(p,'重装突破')}
 }
 const spin=clamp((dz*ix-dx*iz)*.09/other,-2.4,2.4)
 if(!o.slide)p.cleared++
 o.recontact=p.t+.42
 o.slide={vx:ox+ix/other,vz:oz+iz/other,spin,age,chain:0}
 o.speed=0
 if(closing>13&&!scrape&&other<2){o.rollPower=closing*.72;o.rollStart=p.t}
 const separate=Math.max(0,depth)+.025
 o.x+=nx*separate;o.z+=nz*separate
}
