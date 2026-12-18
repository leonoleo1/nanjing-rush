'use strict'
const tiltButton = $('tilt35')
const phoneTilt = {enabled:false, angle:null, zero:null, value:0, sample:0, timer:0}
function resetTilt(){
 phoneTilt.zero=null
 phoneTilt.value=0
 phoneTilt.sample=0
 wheel16.firstElementChild.style.transform=''
}
function stopTilt(){
 clearTimeout(phoneTilt.timer)
 window.removeEventListener('deviceorientation',readTilt)
 phoneTilt.enabled=false
 resetTilt()
 tiltButton.textContent='陀螺仪'
 tiltButton.setAttribute('aria-pressed','false')
}
function readTilt(e){
 if(!phoneTilt.enabled||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return
 const angle=screen.orientation?.angle??window.orientation??0
 const beta=e.beta*PI/180,gamma=e.gamma*PI/180
 const rotation=angle*PI/180
 const side=Math.sin(gamma)*Math.cos(beta)*Math.cos(rotation)+Math.sin(beta)*Math.sin(rotation)
 const degrees=Math.asin(clamp(side,-1,1))*180/PI
 if(phoneTilt.angle!==angle||phoneTilt.zero===null){
  phoneTilt.zero=degrees
  phoneTilt.angle=angle
  tiltButton.textContent='陀螺仪 开'
  clearTimeout(phoneTilt.timer)
 }
 const delta=degrees-phoneTilt.zero
 phoneTilt.value=Math.sign(delta)*clamp((Math.abs(delta)-2.5)/24,0,1)
 phoneTilt.sample=performance.now()
}
tiltButton.onclick=async()=>{
 const p=trip
 if(!p)return
 if(phoneTilt.enabled){stopTilt();return}
 try{
  const sensor=window.DeviceOrientationEvent
  if(!sensor||!window.isSecureContext)throw Error()
  if(sensor.requestPermission&&await sensor.requestPermission()!=='granted')throw Error()
  if(trip!==p)return
  phoneTilt.enabled=true
  tiltButton.textContent='校准中'
  tiltButton.setAttribute('aria-pressed','true')
  window.addEventListener('deviceorientation',readTilt)
  phoneTilt.timer=setTimeout(()=>{
   stopTilt()
   if(trip===p)say('未收到传感器数据，请用方向盘',3)
  },3500)
  say('握稳手机，左右倾斜转向 · 回正键重新校准',3)
 }catch{say('请在手机浏览器中允许运动与方向访问',3)}
}
function steerPhone(p,dt){
 if(!phoneTilt.enabled||wheelPointer!==null||keys.a||keys.d||p.pad.steer)return
 const target=performance.now()-phoneTilt.sample<600?phoneTilt.value:0
 p.phoneAxis=(p.phoneAxis||0)+(target-(p.phoneAxis||0))*(1-Math.exp(-dt*13))
 p.pad.steer=Math.abs(p.phoneAxis)<.015?0:p.phoneAxis
 wheel16.firstElementChild.style.transform='rotate('+p.pad.steer*110+'deg)'
}
window.addEventListener('orientationchange',resetTilt)
document.addEventListener('visibilitychange',resetTilt)
function launch35(p,start,end,cannon){
 const direction=end.clone().sub(start)
 const range=direction.length()
 const shell=box(p.battle.root,solid(cannon?0xff9224:0xffed9b),...start.toArray(),cannon?.2:.055,cannon?.2:.055,cannon?.76:1.25)
 shell.lookAt(end)
 const duration=Math.max(.04,range/(cannon?76:215))
 p.battle.shots.push({start,end,shell,cannon,duration,born:p.t})
 playEffect(cannon?'cannon':'burst',cannon?.8:.35)
}
function advance35(p,targets){
 const shots=p.battle.shots
 const bounds=new T.Box3(),ray=new T.Ray(),cross=new V()
 for(let i=shots.length-1;i>=0;i--){
  const shot=shots[i],{shell,cannon}=shot
  const u=clamp((p.t-shot.born)/shot.duration,0,1)
  const next=shot.start.clone().lerp(shot.end,u)
  if(cannon)next.y+=5*shot.duration*shot.duration*u*(1-u)
  ray.origin.copy(shell.position)
  ray.direction.subVectors(next,ray.origin)
  let length=ray.direction.length(),hit=null
  if(length<.0001&&u<1)continue
  ray.direction.normalize()
  for(const {o,h,dx,dz} of targets){
   if(o.hp<=0||o.fly)continue
   const base=o.base||0
   bounds.min.set(o.x-dx,base,o.z-dz)
   bounds.max.set(o.x+dx,h+base,o.z+dz)
   if(ray.intersectBox(bounds,cross)&&cross.distanceTo(ray.origin)<=length){
    length=cross.distanceTo(ray.origin)
    next.copy(cross);hit=o
   }
  }
  shell.position.copy(next)
  if(!hit&&u<1)continue
  shots.splice(i,1);p.battle.root.remove(shell)
  resolveShot35(p,targets,hit,next,cannon)
 }
}
function resolveShot35(p,targets,hit,end,cannon){
 const b=p.battle
 if(cannon)p.run.salvo=0
 blast(end.x,end.y,end.z,cannon?0xff9b34:0xffdf77,cannon?1.7:.18)
 if(hit){
  let power=cannon?145:current().visual30===1?22:15
  if(hit.id>=6){
   const height=(end.y-(hit.base||0))/(4.72*hit.obj.scale.y)
   if(height>.71){power*=2;scoreRun(p,'弱点击破',25)}
   if(height<.27)hit.ice=p.t+1.25
   hit.evade=p.t+.58
  }
  strike(p,hit,power,end)
  if(hit.hp>0)playEffect('hit',.28,hit)
  b.hit=p.t+.11
 }
 if(cannon){
  const radius=10+p.run.mods[1]*2
  debris30(p,end.x,end.y,end.z,0xf8a143,8)
  for(const {o,h,dx,dz} of targets){
   if(o===hit)continue
   const d=Math.hypot(Math.max(0,Math.abs(end.x-o.x)-dx),Math.max(0,Math.abs(end.z-o.z)-dz),Math.max(0,end.y-h-(o.base||0)))
   if(d<radius)strike(p,o,Math.round(150*(1-d/radius)))
  }
  shockwave(p,end,radius)
  if(p.run.salvo>=3){scoreRun(p,'一炮三杀',500,35);slowTime(p,.85)}
  p.run.salvo=null
 }
 stormHit25(p,hit,end,cannon)
}
function routeBattle35(p,dt){
 const r=p.real
 if(!r.battle35||r.inGarage)return
 if(p.t>=(r.spawnTime||0)&&r.remaining>60){
  r.spawnTime=p.t+12
  const wave=r.wave35=(r.wave35||0)+1
  for(let i=0;i<3;i++){
   const at=njSample(p,33+i*9)
   const o=spawn(at.x,at.z,i===2?6:7,p.a+PI)
   o.base=at.height??p.ground;o.side35=i%2?1:-1
   o.attack=p.t+3+i
   o.obj.position.y=o.base
   if(i===2)o.obj.scale.setScalar(1.5)
  }
  if(wave%2===1)barrier35(p)
  say('第 '+wave+' 波 · 异兽拦路，击破或绕行',2)
 }
 for(let i=actors.length-1;i>=0;i--){
  const o=actors[i],d=dist(o,p)
  if(o.fly||d>140){city.remove(o.obj);actors.splice(i,1);continue}
  if(o.id===5){ramBarrier35(p,o,d);continue}
  if(o.ice>p.t)continue
  const a=Math.atan2(p.x-o.x,o.z-p.z)
  const flank=o.side35*(o.evade>p.t?1.25:d>8?.36:0)
  if(d>3){
   o.x+=Math.sin(a+flank)*dt*4.8;o.z-=Math.cos(a+flank)*dt*4.8
   o.base+=(p.ground-o.base)*Math.min(1,dt*2)
  }
  o.obj.position.set(o.x,o.base,o.z)
  o.obj.lookAt(p.x,p.ground,p.z)
  o.obj.rotation.z=Math.sin(p.t*7+i)*.065
  if(d<4&&Math.abs(p.v)>4)ramMonster(p,o,o.side35)
  if(d<42&&p.t>o.attack&&!o.fly){
   o.attack=p.t+4
   warningShot(p,o,p.x+Math.sin(p.a)*p.v*.55,p.z-Math.cos(p.a)*p.v*.55)
   p.battle.warnings.at(-1).mark.position.y=p.ground+.15
  }
 }
 updateWarnings35(p)
 tickEffects35(dt)
}
const routeCannon=document.createElement('button')
routeCannon.id='routeCannon'
routeCannon.textContent='火炮'
routeCannon.className='glass'
$('hud').append(routeCannon)
routeCannon.onpointerdown=e=>{
 e.preventDefault()
 if(trip?.real?.battle35&&!modal.open){
  trip.assistShot=true
  fireInput.shell=true
 }
}
function barrier35(p){
 const at=njSample(p,27)
 const wall=spawn(at.x,at.z,5,p.a)
 wall.base=at.height??p.ground
 wall.obj.position.y=wall.base
 wall.obj.rotation.y=-p.a
 const glow=solid(0xffad32)
 for(const x of [-1,1])box(wall.obj,glow,x,1.22,0,.17,.28,.17)
}
function ramBarrier35(p,o,d){
 if(d>3.1)return
 const force=clamp(Math.abs(p.v)*driving[state.car].mass/25,.15,1)
 if(force>.48||p.v>4&&current().visual30===2){
  strike(p,o,90)
  p.v*=1-.26/driving[state.car].mass
  announce30(p,'破障突围')
 }else if(p.t>p.hit){
  impact(7,force)
  strike(p,o,26)
 }
}
