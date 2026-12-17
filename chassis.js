'use strict'
// Local wheel spring displacement is independent of the global jump / road elevation.
function setupChassis(p){
 p.axles=[]
 avatar.traverse(o=>{
 if(o.name==='frontAxle'||o.name==='rearAxle')p.axles.push({o,x:o.position.x,y:o.position.y,z:o.position.z,h:0,v:0})
 })
 Object.assign(p,{manual:false,flat:null,dents:[],terrain:'柏油',soil:0,shiftLock:0,ground:0,pad:{},boostGrip:1})
 p.dirt=group(avatar)
 for(const s of [-1,1])for(let j=0;j<14;j++){
 const q=box(p.dirt,j%3?0x584335:0x82634b,s*specs[state.car].w*.985,.32+(j%5)*.026,(j-7)*.123,.016,.03+(j%4)*.019,.045+(j%3)*.057)
 q.rotation.x=-.22
 }
 p.dirt.visible=false
}
function shiftCar(p,d){
 if(!d){p.manual=!p.manual;say(p.manual?'手动挡 · [ 降挡  ] 升挡':'自动变速',1.6);return}
 if(p.t<p.shiftLock)return
 p.manual=true
 const n=clamp(p.gear+d,1,6)
 if(p.v>[0,8,14,20,27,34,52][n]){say('转速过高，请先减速',1);return}
 p.gear=n;p.shiftTime=p.t+.16;p.shiftLock=p.t+.18;tone(250+45*n)
}
function patchTyre(p){
 if(!p.flat)return
 if(Math.abs(p.v)>1){say('停车后按 X 换备胎',1.4);return}
 p.flat=null;p.t+=4;say('备胎已装好 · 用时 4 秒',1.6)
}
function panelHit(p,dx,dz,force){
 if(!p.axles||force<.15)return
 const x=-(dx*Math.cos(p.a)+dz*Math.sin(p.a)),z=dx*Math.sin(p.a)-dz*Math.cos(p.a)
 const {w,l}=specs[state.car]
 const f=Math.max(.001,Math.abs(x)/w,Math.abs(z)/l)
 p.dents.push([x/f,z/f,force]);if(p.dents.length>9)p.dents.shift()
 p.wear=-1
 if(p.axles.length&&!p.flat&&force>.65&&p.hp<75){
 p.flat=p.axles.reduce((a,b)=>Math.hypot(a.x-x/f,a.z-z/f)<Math.hypot(b.x-x/f,b.z-z/f)?a:b)
 say('爆胎！停车后按 X 换备胎',3)
 }
}
function chassisTick(p,dt){
 const sn=Math.sin(p.a),cs=Math.cos(p.a),speed=Math.abs(p.v)
 const road=p.real?.edge
 const rough=p.real?road?.kind==='residential':Math.abs(p.x-near(p.x))>10&&Math.abs(p.z-near(p.z))>10
 p.terrain=p.real?.inGarage?'车库':p.weather===2?'积雪':p.slick>p.t?'结冰':rough?'砂石':p.wet>.25?'湿地':'柏油'
 p.boostGrip=(rough?.78:1)*(p.flat?.71:1)
 p.soil=clamp(p.soil+dt*(speed>4?(rough?.11:.003)-p.wet*.052:0),0,1)
 p.dirt.visible=p.soil>.28
 if(p.flat&&speed>1){
 p.yaw-=Math.sign(p.flat.x)*dt*Math.min(1.7,speed*.1)
 p.v*=Math.exp(-dt*.19)
 }
 let pitch=0,roll=0,mean=0
 for(const w of p.axles){
 const x=p.x-cs*w.x+sn*w.z,z=p.z-sn*w.x-cs*w.z
 const pos=Math.abs(x-near(x))<Math.abs(z-near(z))?z:x
 const ridge=Math.abs(Math.abs(pos-near(pos))-38)
 const bump=!p.real&&ridge<1.2?.085*(1+Math.cos(ridge*PI/1.2))*.5:0
 const surface=Math.sin(x*.72-z*1.71)*Math.sin(x*2.11+z*.97)*(rough?.046:.014)
 const target=p.y>.5?-.057:surface+bump+(p.flat===w?-.094:0)
 const hz=[19,26,21][state.car]+p.mods[3]*2
 w.v+=((target-w.h)*hz*hz-w.v*hz*1.45)*dt
 w.h=clamp(w.h+w.v*dt,-.14,.14)
 pitch+=Math.sign(w.z)*w.h;roll+=Math.sign(w.x)*w.h;mean+=w.h
 w.o.scale.y=p.flat===w?.76:1
 w.o.position.y=w.y+w.h-p.bounce+w.z*p.pitch-w.x*p.roll
 }
 p.pitch-=pitch*.46*dt;p.roll+=roll*.63*dt;p.bounce+=mean*.95*dt
 if(p.weather===2&&!p.real?.inGarage&&speed>2&&p.y<.5)skid(p,true)
 else p.snowTrail=null
}
function pollPad(p){
 let pad
 try{pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean)}catch{p.pad={};return}
 if(!pad){p.pad={};return}
 const btn=n=>pad.buttons[n]?.value||0
 const axis=pad.axes[0]||0
 const prior=p.pad
 const wheel=pad.mapping!=='standard'&&/wheel|logitech|thrustmaster|g29|g920|g923|方向盘/i.test(pad.id)
 const pedal=i=>pad.axes[i]==null||pad.axes[i]===0?0:clamp((1-pad.axes[i])*.5,0,1)
 p.pad={steer:Math.abs(axis)<.09?0:axis,gas:wheel?pedal(1):btn(7),brake:wheel?pedal(2):btn(6),drift:btn(0)>.4,boost:btn(1),cam:btn(3),up:btn(5),down:btn(4),repair:btn(2)}
 if(p.pad.boost&&!prior.boost)sprint()
 if(p.pad.cam&&!prior.cam)switchView()
 if(p.pad.up&&!prior.up)shiftCar(p,1)
 if(p.pad.down&&!prior.down)shiftCar(p,-1)
 if(p.pad.repair&&!prior.repair)patchTyre(p)
}
function motorVoice(osc,i){
 const real=new Float32Array(16),imag=new Float32Array(16)
 imag.set([[0,.76,.14,.3,.06,.19,.04,.08],[0,.55,.51,.09,.38,.13,.17,.08,.11],[0,.96,.24,.14,.12,.05,.03,.04]][i])
 osc.setPeriodicWave(audioCtx.createPeriodicWave(real,imag))
}
function glassRain(p,c,w,h){
 const phase=p.driveTime*4.6,angle=-.32-(1-Math.cos(phase))*.98
 const r=Math.min(h*.79,w*.49)
 if(!p.drops)p.drops=Array.from({length:280},()=>({x:Math.random(),y:Math.random(),size:.7+Math.random()*2.3,hide:0}))
 const dt=Math.min(.08,p.driveTime-(p.dropTime||p.driveTime))
 p.dropTime=p.driveTime
 for(const d of p.drops){
 d.y=(d.y+dt*d.size*.031)%1
 const x=d.x*w,y=d.y*h
 for(const u of [.29,.75]){
 const dx=x-w*u,dy=y-h-16,len=Math.hypot(dx,dy)
 if(len<r*1.04&&len>r*.26&&Math.abs(Math.atan2(dy,dx)-angle)<.23)d.hide=p.driveTime+.82
 }
 if(d.hide>p.driveTime)continue
 c.beginPath();c.ellipse(x,y,d.size,d.size*1.45,-.13,0,tau);c.fillStyle='#48739a66';c.fill()
 c.beginPath();c.arc(x,y,d.size,.26,2.65);c.strokeStyle='#e8f8ffc9';c.lineWidth=1;c.stroke()
 }
 return angle
}

// One small environment probe is shared across vehicles and updated at a limited cadence.
let carProbe
function polishDrive(p){
 p.finish=[]
 const paintTypes=new Map()
 avatar.traverse(m=>{
 if(!m.userData.body||!m.material?.isMeshPhysicalMaterial)return
 const base=m.material
 if(!paintTypes.has(base)){
 const coat=base.clone()
 coat.envMapIntensity=1.5;paintTypes.set(base,coat);p.finish.push(coat)
 }
 m.material=paintTypes.get(base)
 })
 p.sunset=0
 p.sky=canvasTex(768,384,()=>{})
 p.skyAt=-1;p.reflectAt=-1
 p.glow=put(city,new T.PointLight(0xffd298,0,26),0,4,0)
}
function stopPolish(p){
 city.remove(p.glow);p.sky.dispose()
 for(const m of p.finish)m.dispose()
 cityLight.color.setHex(0xffefd4)
 city.children.find(q=>q.isHemisphereLight).intensity=1.42
}
function horizon(p){
 if(p.night||p.t<p.skyAt||p.skyTo)return
 p.skyAt=p.t+.28
 const t=p.driveTime,phase=t/360*tau-.84
 const day=clamp(.55+Math.cos(phase)*.95,0,1),gold=Math.sin(day*PI)
 p.sunset=1-day
 const c=p.sky.image.getContext('2d')
 c.drawImage(skyGradient(p.weather).image,0,0,768,384)
 const cloud=morningSky(p.weather).image
 c.globalAlpha=.39
 const slide=t*2%768
 for(const off of [slide-768,slide])c.drawImage(cloud,off,0,768,384)
 c.globalAlpha=1
 c.fillStyle='rgba(245,118,52,'+gold*.51+')';c.fillRect(0,0,768,384)
 c.fillStyle='rgba(4,12,40,'+(1-day)*.91+')';c.fillRect(0,0,768,384)
 const x=384+Math.sin(phase-p.a)*340,y=185-135*day
 if(![1,2,3,6].includes(p.weather)&&Math.cos(phase-p.a)>.08){
 const glow=c.createRadialGradient(x,y,1,x,y,96)
 glow.addColorStop(0,'#fffad9');glow.addColorStop(.13,'#fff3c0cc');glow.addColorStop(1,'#ffc09500')
 c.fillStyle=glow;c.fillRect(x-97,y-97,194,194)
 }
 if(day<.5)for(let i=0;i<80;i++){
 c.fillStyle='rgba(225,238,255,'+(.54-day)+')';c.fillRect(i*349%768,i*53%137,1.2,1.2)
 }
 p.sky.needsUpdate=true;city.background=p.sky
 city.fog.color.setHex(0x192b49).lerp(new T.Color(0xbcd6e5),day).lerp(new T.Color(0xf7b77d),gold*.61)
 cityLight.color.setHex(0x9bc2ff).lerp(new T.Color(0xffefd4),day).lerp(new T.Color(0xffaf67),gold*.48)
 cityLight.intensity=(p.weather===0?2.1:1.22)*(.21+.79*day)
 city.children.find(q=>q.isHemisphereLight).intensity=.53+day*.88
 p.glow.intensity=(1-day)*76
}
function roadReflections(p){
 horizon(p)
 if(!p.night){
 const a=p.driveTime/360*tau-.84
 cityLight.position.set(cityLight.target.position.x-32*Math.sin(a),p.ground+48+14*Math.cos(a),cityLight.target.position.z+32*Math.cos(a))
 }
 p.glow.position.set(p.x+6,p.ground+5,p.z-4)
 if(!budget16||!p.finish.length||p.view===1||p.driveTime<p.reflectAt)return
 p.reflectAt=p.driveTime+(budget16===1?1.35:narrow?.95:.48)
 if(!carProbe){
 const cube=new T.WebGLCubeRenderTarget(64,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 carProbe=new T.CubeCamera(.5,112,cube)
 }
 carProbe.position.set(p.x,p.ground+p.y+1.4,p.z)
 const hidden=[avatar,way,sphere,marker,p.battle.root],visibility=hidden.map(o=>o.visible)
 hidden.forEach(o=>o.visible=false)
 renderer.shadowMap.autoUpdate=false
 try{carProbe.update(renderer,city)}
 finally{hidden.forEach((o,i)=>o.visible=visibility[i]);renderer.shadowMap.autoUpdate=true}
 for(const m of p.finish){
 const map=carProbe.renderTarget.texture
 if(m.envMap!==map){m.envMap=map;m.needsUpdate=true}
 m.roughness=.18+p.soil*.18-p.wet*.055
 m.clearcoatRoughness=.085+p.soil*.1
 }
}
function cabinTrim(c,w,dash,unit,accent,p){
 c.save()
 const n=state.car
 c.translate(w*.5,dash);c.scale(unit,unit)
 function plate(x,y,width,height,rad,color){
 c.fillStyle=color;c.beginPath();c.roundRect(x,y,width,height,rad);c.fill()
 }
 if(n===0){
 plate(-590,48,375,31,6,'#633d2d');plate(424,48,236,31,6,'#633d2d')
 for(let i=0;i<6;i++)plate(-524,53+i*4,286,1,1,'#ac774b')
 for(let j=0;j<2;j++){
 c.strokeStyle='#c7d3da';c.lineWidth=5;c.beginPath();c.moveTo(-364,128+j*11);c.lineTo(-344,116+j*11);c.lineTo(-324,128+j*11);c.stroke()
 }
 }else if(n===1){
 for(const [x,y,r] of [[310,70,112],[-308,75,45]]){
 c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle='#10131a';c.fill();c.lineWidth=7;c.strokeStyle=accent;c.stroke()
 }
 for(let j=0;j<5;j++)plate(-336,55+j*10,56,4,2,'#727e8c')
 }else{
 plate(-224,-32,658,193,23,'#0e1827')
 plate(-214,-20,637,169,15,'#14293d')
 plate(-213,156,636,4,2,'#62dcff')
 for(let j=0;j<4;j++){
 const x=236+50*j
 plate(x,167,44,31,10,'#829096')
 for(let k=0;k<4;k++)plate(x+4,171+k*6,36,3,1,'#071824')
 }
 }
 c.fillStyle=accent;c.font='bold 13px Arial';c.textAlign='center'
 c.fillText(['CITROËN    C5  2.3','MINI   /   COOPER','GLE    4MATIC'][n],-345,17)
 c.restore()
}
const tyreButton=document.createElement('button')
tyreButton.textContent='换备胎 X';tyreButton.className='glass';tyreButton.hidden=true
tyreButton.onclick=()=>{if(trip&&!modal.open)patchTyre(trip)}
$('helpers').append(tyreButton)

