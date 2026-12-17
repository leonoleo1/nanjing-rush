'use strict'
const dashboard=$('gauges')
dashboard.innerHTML='<div id="rpm"></div><div class="speedline"><b id="speed"></b><small>km/h</small><i id="ratio"></i></div><div id="condition"></div><button id="sprint"></button>'
const driftLabel=document.createElement('div')
driftLabel.id='driftLabel';$('hud').append(driftLabel)
$('sprint').onclick=sprint
function sprint(){
 if(!trip||modal.open||trip.charge<100)return
 trip.charge=0;trip.boost=Math.max(trip.boost,trip.t)+3;trip.v+=trip.v>=0?6:0
 tone(710);say('氮气喷射 · 3 秒',1.3)
}
function initHandling(p){
 Object.assign(p,{stopped:0,tireTime:0,rpm:860,gear:1,yaw:0,slideMeters:0,driftTotal:0,charge:0,shiftTime:0,settle:0,trail:null,cursor:0})
 const rubberTrail=new T.InstancedMesh(cached(geos,'tracks',()=>new T.PlaneGeometry(.2,1)),cached(mats,'tracks',()=>new T.MeshBasicMaterial({color:0x141821,opacity:.49,transparent:true,depthWrite:false})),360)
 rubberTrail.count=0;rubberTrail.frustumCulled=false
 p.tracks=put(city,rubberTrail)
 p.segment=new T.Object3D()
}
function clearHandling(p){city.remove(p.tracks);p.tracks.dispose()}
function skid(p,snow=false){
 if(!snow&&p.t>p.tireTime){roadSound(false,1);p.tireTime=p.t+.136}
 const trail=snow?p.snowTrail:p.trail
 let x=p.x-Math.sin(p.a)*1.45,z=p.z+Math.cos(p.a)*1.45
 if(trail&&Math.hypot(x-trail.x,z-trail.z)<.34)return
 if(trail&&Math.hypot(x-trail.x,z-trail.z)<3){
 for(let s of [-.83,.83]){
 const x1=x+s*Math.cos(p.a),z1=z+s*Math.sin(p.a)
 const x0=trail.x+s*Math.cos(trail.a),z0=trail.z+s*Math.sin(trail.a)
 const seg=p.segment
 seg.position.set((x1+x0)/2,p.ground+.024,(z1+z0)/2)
 seg.rotation.set(-PI/2,Math.atan2(x1-x0,z1-z0),0,'YXZ')
 seg.scale.y=Math.hypot(x1-x0,z1-z0)+.055
 seg.updateMatrix()
 p.tracks.setMatrixAt(p.cursor++%360,seg.matrix)
 }
 p.tracks.count=Math.min(p.cursor,360);p.tracks.instanceMatrix.needsUpdate=true
 }
 if(snow)p.snowTrail={x,z,a:p.a}
 else p.trail={x,z,a:p.a}
}
function handleCar(p,dt,oldSpeed,steer,handbrake,ice,max){
 const v=Math.abs(p.v),car=driving[state.car],m=p.mods
 const grip=ice*([1,3].includes(p.weather)?.86+.055*m[1]:1)
 const airborne=p.y>1
 const manual=!p.auto||p.pad.steer||keys.a||keys.d||handbrake
 const drift=handbrake&&p.v>7.9&&!airborne
 // Automatic transmission: separate upshift and downshift points prevent gear hunting.
 const gears=[0,6.9,12.2,17.4,23.8,30,45]
 let g=p.gear
 if(!p.manual&&v>gears[g]&&g<6)g++
 else if(!p.manual&&g>1&&v<gears[g-1]-.95)g--
 if(g!==p.gear){p.gear=g;p.shiftTime=p.t+.14}
 const rpm=clamp(850+v/gears[g]*5570,850,6900)
 p.rpm+=(rpm-p.rpm)*(1-Math.exp(-dt*10))
 const drivePower=(p.manual?clamp(1.06-Math.max(0,g-1-v/5)*.21,.27,1.08):1)*(p.rank?1.07:1)*(car.accel+1.3*m[0])*(1-.31*Math.max(p.v,0)/max)*(p.t<p.shiftTime?.37:1)
 if(!airborne){
 if(keys.s||p.pad.brake)p.v-=dt*(keys.s?1:p.pad.brake)*(p.v>0?[16.8,18.2,15.6][state.car]*grip:6)
 else if(keys.w||p.pad.gas)p.v+=dt*(keys.w?1:p.pad.gas)*(p.v<0?15:drivePower*Math.min(1,grip+.14))
 else p.v=Math.sign(p.v)*Math.max(0,v-dt*(1.5+.005*v*v))
 if(handbrake)p.v*=Math.exp(-dt*(drift?.54:2.6))
 }
 if(p.manual)max=Math.min(max,gears[g]*1.09)
 p.v=clamp(p.v,-8,Math.max(max,p.v-dt*16))
 p.turn+=(steer-p.turn)*(1-Math.exp(-dt*(manual?car.damping:16)))
 const limit=manual?(car.steering+m[1]*.09)/(1+.024*Math.max(0,v-10)):2.25
 const counter=drift&&Math.abs(angle(p.a-p.travel))>.23&&steer*angle(p.a-p.travel)<0
 if(counter)p.countered=true
 // Share tyre grip between braking and cornering. Keep assisted routes stable.
 const braking=clamp((oldSpeed-p.v)/dt/18,0,1)
 const lateral=[13.8,16.3,12.9][state.car]*grip*(1-braking*.28)*(1+m[1]*.045)
 const demand=Math.abs(p.turn)*v*limit
 const excess=manual&&!drift&&!airborne?Math.max(0,demand/lateral-1):0
 const traction=1/Math.sqrt(1+.65*excess)
 if(excess>.15){
 p.v*=Math.exp(-dt*Math.min(.24,excess*.12))
 if(p.t>(p.squealAt||0)){playEffect('scrape',.09);p.squealAt=p.t+.47}
 }
 const yawTarget=traction*p.turn*clamp(p.v/5,-1,1)*limit*(drift?(counter?1.18:[1.48,1.65,1.35][state.car]):1)*(manual?grip:1)
 p.yaw+=(yawTarget-p.yaw)*(1-Math.exp(-dt*(airborne?1.4:manual?car.damping+2:20)))
 p.a=angle(p.a+p.yaw*dt)
 // The rear wheels lose grip first. Releasing the handbrake restores lateral grip.
 const slip=angle(p.a-p.travel)
 const response=airborne?.85:(drift?(counter?4.3:[2,1.8,2.15][state.car]):manual?car.grip*traction:15)*grip
 p.travel=angle(p.a-clamp(slip*Math.exp(-dt*response),-.91,.91))
 if(!p.real)signalBonus(p,dt)
 const sliding=drift&&Math.abs(slip)>.245&&p.t>p.hit
 if(sliding){
 const meters=Math.abs(p.v)*dt
 p.slideMeters+=meters;p.driftTotal+=meters;p.settle=p.t+.34
 skid(p)
 }else{
 p.trail=null
 if(p.slideMeters>0&&p.t>=p.settle){
 if(p.slideMeters>=6){
 p.drifts++
 scoreRun(p,p.countered?'反打出弯':'漂移过弯',p.countered?300:200,p.countered?18:0)
 if(p.countered&&p.v>6)p.v+=2
 const reward=Math.min(70,Math.round(p.slideMeters*2))
 p.charge=Math.min(100,p.charge+Math.ceil(p.slideMeters*4))
 p.coins+=reward;tone(560);say('漂移 '+Math.floor(p.slideMeters)+' m　+'+reward+' 金币',1.6)
 }
 p.slideMeters=0;p.countered=false
 }
 }
}
function drawMeters(p){
 $('speed').textContent=String(Math.round(Math.abs(p.v)*3.6)).padStart(2,'0')
 $('ratio').textContent=p.v<-.2?'R':(p.manual?'M':'D')+p.gear
 $('rpm').style.setProperty('--rpm',Math.round(p.rpm/68)+'%')
 $('condition').textContent='耐久 '+Math.max(0,Math.ceil(p.hp))+'%　'+(p.real?rushRanks[rankIndex(p)]+' · '+p.run.points:p.night?'家人 '+p.family+'/2':p.roam?'地标 '+p.found.size+'/6':p.stage===2?'补给 '+p.score:'心情 '+p.joy)
 const ready=p.charge>=100
 $('sprint').style.setProperty('--power',p.charge+'%')
 $('sprint').disabled=!ready
 $('sprint').textContent=ready?'⚡ 冲刺':p.boost>p.t?'冲刺 '+(p.boost-p.t).toFixed(1)+' s':'氮气 '+p.charge+'%'
 driftLabel.hidden=!p.slideMeters
 driftLabel.textContent='漂移　'+p.slideMeters.toFixed(1)+' m'
 if(p.real)return
 const {dx,dz}=roadFrame(p.a),s=intersection(p,dx,dz)
 if(s.gap>0&&s.gap<104)$('dest').innerHTML+='<div class="signal s'+s.color+'">● '+['绿灯','黄灯','红灯'][s.color]+'　'+Math.ceil(s.gap)+' m</div>'
}


// Short, filtered bursts keep tire and impact audio in the same mute control as the motor.
let roadNoise
function roadSound(hit,intensity){
 if(!sound||!audioCtx)return
 const ctx=audioCtx,t=ctx.currentTime
 if(!roadNoise){
 roadNoise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.34),ctx.sampleRate)
 const data=roadNoise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 }
 const src=ctx.createBufferSource(),band=ctx.createBiquadFilter(),volume=ctx.createGain()
 src.buffer=roadNoise;band.type=hit?'lowpass':'bandpass'
 band.frequency.value=hit?470:1210+Math.random()*330
 band.Q.value=hit?1.3:6
 volume.gain.setValueAtTime(.001,t)
 volume.gain.linearRampToValueAtTime((hit?.24:.09)*intensity,t+.012)
 volume.gain.exponentialRampToValueAtTime(.001,t+(hit?.26:.32))
 src.connect(band).connect(volume).connect(ctx.destination);src.start()
}
function signalBonus(p,dt){
 const {dx,dz}=roadFrame(p.a),s=intersection(p,dx,dz)
 if(s.gap<1||s.gap>18||Math.abs(p.v)>1.2){p.stopped=0;return}
 if(s.color===2)p.stopped+=dt
 if(s.color===0&&p.stopped<.75)p.stopped=0
 if(s.color===0&&p.stopped>=.75){
 p.coins+=20;p.joy=Math.min(100,p.joy+3)
 say('礼让通行　+20 金币　心情 +3',2);tone(720);p.stopped=0
 }
}
