'use strict'
const views=['跟车','驾驶舱','引擎盖','电影']
const glassHUD=document.createElement('canvas')
glassHUD.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
$('hud').prepend(glassHUD)
const weatherLabel=document.createElement('div')
weatherLabel.id='skyReport';$('hud').append(weatherLabel)
const rearCamera=new T.PerspectiveCamera(30,4,.25,150)
const mirror=document.createElement('canvas')
mirror.width=360;mirror.height=90
$('cameraMode').onclick=()=>switchView()
function switchView(){
 if(!trip||modal.open)return
 trip.view=(trip.view+1)%4
 trip.orbit=0
 $('filmSide').hidden=trip.view!==3
 $('hud').classList.toggle('cockpit',trip.view===1)
 trip.mirrorTime=-1
 $('cameraMode').textContent='C '+views[trip.view]
 tone(410)
}
function startImmersion(p){
 $('filmSide').hidden=true;bypass.hidden=true
 Object.assign(p,{view:0,weather:p.kind,wet:p.kind===1?1:p.kind===3 ? .61:0,spring:0,camAngle:p.a,mirrorTime:-1,climate:-1,wear:-1,driveTime:0})
 $('cameraMode').textContent='C 跟车'
 const lamp=new T.SpotLight(0xe1f4ff,120,45,.55,.78,1.13)
 p.lamp=lamp;city.add(lamp,lamp.target)
 updateForecast(p)
}
function stopImmersion(p){
 stopPolish(p)
 $('hud').classList.remove('cockpit')
 city.remove(p.lamp,p.lamp.target)
 glassHUD.getContext('2d').clearRect(0,0,glassHUD.width,glassHUD.height)
}
function roadGrip(p){
 const winter=p.weather===2?[1.02,.91,1.21][state.car]:1
 return clamp(winter*(1-p.wet*[.08,.15,.035][state.car])*(p.hp<45 ? .81:1),.55,1.22)
}
// Mission, dialogue and achievements keep the departure forecast.
function updateForecast(p,dt=0){
 const cycles=[[0,1,0,6],[1,0,1,3],[2,6,2,0],[3,1,3,0],[4,1,4,6],[5,6,5,1],[6,0,6,1]]
 const step=Math.floor(p.driveTime/46),left=46-p.driveTime%46
 const track=cycles[p.kind],w=track[step%4],next=track[(step+1)%4]
 const label=['晴','暴雨','暴雪','台风','异变天空','尸潮薄雾','浓雾']
 const wet=w===1?1:w===3 ? .61:0
 p.wet+=clamp(wet-p.wet,-dt*.32,dt*.72)
 weatherLabel.textContent=(p.real?.inGarage?'B1':p.real?.edge?.name||currentStreet(p))+' · '+label[w]+' · '+p.terrain+(left<10?'　'+Math.ceil(left)+'s → '+label[next]:p.wet>.18||w===2?' · 自动灯光':'')+(p.flat?'　爆胎 · 停车 X' :p.hp<45?'　胎压低':p.hp<60?'　车灯受损':'')
 if(p.skyTo){
 const alpha=Math.min(1,(p.driveTime%46)/3)
 const sky=cached(mats,'changingSky',()=>canvasTex(512,512,()=>{}))
 const c=sky.image.getContext('2d')
 c.drawImage(p.skyFrom.image,0,0,512,512)
 c.globalAlpha=alpha;c.drawImage(p.skyTo.image,0,0,512,512);c.globalAlpha=1
 sky.needsUpdate=true;city.background=sky
 if(alpha===1){city.background=p.skyTo;p.skyTo=null}
 }
 if(p.climate===step)return
 p.climate=step;p.weather=w
 if(step){
 say('秦淮路况 · '+label[w]+'　'+['路面逐渐干燥','注意积水，提前制动','路滑，减速转弯','注意横风','留意巨兽','注意避让','能见度下降'][w],4)
 if(!p.night){p.skyFrom=city.background;p.skyTo=skyGradient(w);cityLight.intensity=w===0?2.1:1.23}
 city.fog.near=w===6?8:26;city.fog.far=w===6?83:w===0?205:142
 rain.visible=w===2;rain.material.size=w===2 ? .19:.096
 roadEffects()
 if(w===1||w===2)p.storyEvents.push(w===1?'water':'ice')
 }
}
const originalsV8=new WeakMap()
function bodyDamage(car,damage,s,dents=[]){
 const old=car.getObjectByName('wear')
 if(old)car.remove(old)
 const level=damage>=70?4:damage>=55?3:damage>=40?2:damage>=15?1:0
 // Only the original family cars have unique panel geometry.
 for(const part of car.children){
 if((!part.userData.body&&!part.userData.lens)||!part.geometry||s.badge||s.electric)continue
 const g=part.geometry,a=g.attributes.position
 if(a.count<800)continue
 if(!originalsV8.has(g))originalsV8.set(g,a.array.slice())
 a.array.set(originalsV8.get(g))
 for(let j=0;j<a.count&&(level||dents.length);j++){
 const x=a.getX(j),z=a.getZ(j)
 for(const [dx,dz,force] of dents){
 const dent=Math.exp(-((x-dx)**2+(z-dz)**2+(a.getY(j)-.78)**2)*3.8)*force
 a.setX(j,a.getX(j)-dx*.21*dent);a.setZ(j,a.getZ(j)-dz*.11*dent)
 }
 if(dents.length||z<s.front||a.getY(j)<s.belt-.22)continue
 const dent=Math.exp(-((x-.31)**2+(z-s.l+.47)**2)*6)
 a.setY(j,a.getY(j)-level*.047*dent)
 }
 a.needsUpdate=true;g.computeVertexNormals()
 }
 if(!level)return
 const g=group(car);g.name='wear'
 const {w,l,belt:b,h,end}=s
 for(let n=0;n<level*3;n++){
 const y=b-.21+.025*n
 rod(g,n%2?trim:chrome,[-.4+n*.015,y,-l-.013],[-.18+n*.017,y+.053,-l-.015],.005)
 }
 if(level>=2){
 const lx=s===specs[1] ? .58:.65
 for(let j=0;j<5;j++){
 const z=l-(s===specs[1] ? .037:.085)
 const y=b-.255
 rod(g,trim,[lx,y,z],[lx+.105*Math.cos(1.27*j),y+.071*Math.sin(1.27*j),z-.019],.009)
 }
 for(let n=0;n<7;n++){
 const x=.25*Math.cos(n*2.4),y=.14*Math.sin(n*2.4)
 const rear=t=>[.27+t*x,b+.2+t*y,s.back+(end-s.back)*(.2+t*y)/(h-b-.068)-.101]
 rod(g,0xc5d6dc,rear(0),rear(.55),.005);rod(g,0xc5d6dc,rear(.55),rear(1),.003)
 }
 }
 if(level>=3){
 box(g,rubber,w-.134,.048,s.axle,.268,.081,.42,.034)
 box(g,trim,0,.265,-l+.006,w*1.75,.138,.141,.045).rotation.z=.085
 }
 if(level===4)g.children.at(-1).rotation.z=.143
}
function driveView(p,dt,bump){
 const car=specs[state.car],sa=Math.sin(p.a),ca=Math.cos(p.a),v=p.view
 p.driveTime+=dt
 const wear=100-p.hp
 const grade=[15,40,55,70].filter(x=>x<=wear).length
 if(p.wear!==grade){bodyDamage(avatar,wear,car,p.dents);p.wear=grade}
 roadFilm(p,car)
 p.camAngle=angle(p.camAngle+angle(p.a-p.camAngle)*(1-Math.exp(-dt*8)))
 avatar.visible=v!==1;p.battle.gun.visible=v!==1&&v!==2
 avatar.getObjectByName('modules').visible=v!==2
 const beam=p.night?nightRig.beam:p.lamp
 p.lamp.visible=!p.night&&(p.sunset>.48||p.real?.edge.level<0||p.wet>.18||p.weather===2||p.weather===6)
 if(!p.night){
 beam.position.set(p.x+sa*2.6,p.ground+p.y+1.04,p.z-ca*2.6)
 beam.target.position.set(p.x+sa*16,p.ground,p.z-ca*16)
 }
 beam.intensity=(p.night?175:120)*(p.hp<60 ? .48:1)
 if(v===0){
 const lag=angle(p.camAngle-p.a)*.42
 camera.position.x-=ca*lag*5;camera.position.z-=sa*lag*5
 camera.lookAt(p.x+sa*9,p.ground+.87+p.y*.25+p.pitch*.4+(p.run.boss?.hp&&!p.run.boss.fly&&innerHeight<560?1.28:0),p.z-ca*9)
 }else if(v===3){
 const swing=[.55*Math.sin(p.driveTime*.51),PI*.41,PI,-PI*.41][p.orbit||0],a=p.camAngle+swing
 camera.position.set(p.x-10*Math.sin(a),p.ground+3.95+p.y*.5+1.12*Math.cos(p.driveTime*.75),p.z+10*Math.cos(a))
 const lead=p.orbit?0:4
 camera.lookAt(p.x+sa*lead,p.ground+1+p.y,p.z-ca*lead)
 }else{
 const forward=v===1 ? .23:car.front+.04,side=v===1?-.36:0
 const height=avatar.position.y+(v===1?car.h-.16:car.belt+.37)*avatar.scale.y
 camera.position.set(p.x+sa*forward+ca*side,height,p.z-ca*forward+sa*side)
 camera.lookAt(p.x+sa*24,height-1.7+4*p.pitch,p.z-ca*24)
 camera.rotateZ(p.roll*.45+bump*.012)
 }
 drawCabin(p)
}


function rearFeed(p){
 if(p.driveTime<p.mirrorTime)return
 p.mirrorTime=p.driveTime+.11
 const s=Math.sin(p.a),c=Math.cos(p.a)
 rearCamera.position.set(p.x-s*2,p.ground+p.y+1.54,p.z+c*2)
 rearCamera.lookAt(p.x-s*26,p.ground+p.y+.63,p.z+c*26)
 const width=Math.min(canvas.clientWidth,360),height=width/4
 const ratio=renderer.getPixelRatio()
 const old=way.visible;way.visible=false
 renderer.setViewport(0,0,width,height);renderer.setScissor(0,0,width,height);renderer.setScissorTest(true)
 renderer.shadowMap.autoUpdate=false
 renderer.render(city,rearCamera)
 mirror.getContext('2d').drawImage(canvas,0,canvas.height-height*ratio,width*ratio,height*ratio,0,0,360,90)
 renderer.setScissorTest(false);renderer.setViewport(0,0,canvas.clientWidth,canvas.clientHeight)
 renderer.shadowMap.autoUpdate=true;way.visible=old
}
function drawCabin(p){
 bypass.hidden=!alternate(p)
 const w=canvas.clientWidth,h=canvas.clientHeight
 const c=glassHUD.getContext('2d')
 if(glassHUD.width!==w||glassHUD.height!==h){glassHUD.width=w;glassHUD.height=h}
 c.clearRect(0,0,w,h)
 if(p.view!==1)return
 rearFeed(p)
 glass25(c,w,h,p)
 const unit=Math.min(w/1080,h/620),accent=['#f6b458','#ff7049','#64dfff'][state.car]
 function line(color,size,...pts){
 c.beginPath();for(const point of pts)c.lineTo(...point)
 c.strokeStyle=color;c.lineWidth=size;c.stroke()
 }
 function arc(x,y,r,color,size,start=0,end=tau){
 c.strokeStyle=color;c.lineWidth=size;c.beginPath();c.arc(x,y,r,start,end);c.stroke()
 }
 function rect(x,y,a,b,r,color){
 c.fillStyle=color;c.beginPath();c.roundRect(x,y,a,b,r);c.fill()
 }
 const dash=h*(narrow ? .72:.70)
 if(!p.real?.inGarage&&(p.wet>.06||p.weather===2)){
 const blade=glassRain(p,c,w,dash)
 for(const u of [.29,.75]){
 const a=blade
 const x=w*u,r=Math.min(h*.57,w*.49)
 const pt=t=>[x+Math.cos(a)*r*t,dash+16+Math.sin(a)*r*t]
 line('#131921',5,pt(0),pt(1));line('#050a12',8,pt(.29),pt(1.03))
 }
 }
 if(p.hp<63){
 for(let i=0;i<10;i++){
 const a=i*2.4,x=w*.77,y=h*.39,r=35+(100-p.hp)*.85
 line('#cceaffaf',1.2,[x,y],[x+r*.45*Math.cos(a+.21),y+r*.45*Math.sin(a+.21)],[x+r*Math.cos(a),y+r*Math.sin(a)])
 }
 }
 for(const sign of [-1,1]){
 const x=sign<0?w:0
 line('#101722',w*.052,[x+sign*w*.15,-10],[x-sign*12,dash])
 line('#384251',w*.009,[x+sign*w*.12,-10],[x-sign*w*.03,dash])
 }
 const mw=Math.min(w*.25,260),mx=w*.5-mw/2,my=9
 rect(mx-6,my-6,mw+12,mw/4+12,11,'#0a111b')
 c.save();c.translate(mx+mw,my);c.scale(-1,1);c.drawImage(mirror,0,0,mw,mw/4);c.restore()
 const grad=c.createLinearGradient(0,dash,0,h)
 grad.addColorStop(0,'#414d5f');grad.addColorStop(.25,'#181f29');grad.addColorStop(1,'#070b13')
 rect(-20,dash,w+40,h,40,grad)
 line(accent,2,[0,dash+32],[w,dash+32])
 if(w>=880&&h>400){
 cabinTrim(c,w,dash,unit,accent,p)
 c.save();c.translate(w*.5+215*unit,dash+14*unit);c.scale(unit,unit)
 rect(0,0,196,113,14,'#525968');rect(2,2,192,109,13,'#090e19')
 c.textAlign='left';c.font='bold 13px Arial';c.fillStyle=accent
 c.fillText('南京   /   秦淮区',16,23)
 const nav=guidance(p)
 c.fillStyle='#fff';c.font='bold 18px Arial'
 c.fillText((Math.abs(nav.err)>2.6?'↶':Math.abs(nav.err)<.47?'↑':nav.err>0?'→':'←')+'  '+Math.ceil(nav.turn)+' m',16,55)
 c.fillStyle='#a9c4d6';c.font='14px Arial'
 c.fillText(p.goal[2]||'前方转弯',16,81,166)
 const cooldown=p.real?0:Math.max(0,p.battle.reload-p.t)
 rect(16,94,164,4,2,'#334357')
 rect(16,94,164*(1-cooldown/2),4,2,accent)
 c.restore()
 }
 c.save();c.translate(w*.5,dash+51*unit);c.scale(unit,unit)
 rect(-189,-73,378,181,63,'#101620');rect(-169,-58,338,146,47,'#040910')
 c.textAlign='center'
 for(const d of [-1,1]){
 const x=d*87,v=d<0?Math.abs(p.v)*3.6/180:p.rpm/7400
 arc(x,6,53,'#425066',5,.77*PI,2.23*PI)
 arc(x,6,53,accent,5,.77*PI,(.77+1.46*Math.min(1,v))*PI)
 for(let i=0;i<=12;i++){
 const a=(.77+1.46*i/12)*PI
 line('#c5d6e2',1.5,[x+Math.cos(a)*41,6+Math.sin(a)*41],[x+Math.cos(a)*48,6+Math.sin(a)*48])
 }
 c.fillStyle='white';c.font='bold 25px Arial';c.fillText(d<0?Math.round(Math.abs(p.v)*3.6):Math.round(p.rpm),x,11)
 c.fillStyle=accent;c.font='12px Arial';c.fillText(d<0?'km/h':'RPM',x,29)
 }
 c.font='bold 20px Arial';c.fillText(p.v<0?'R':(p.manual?'M':'D')+p.gear,0,10)
 c.translate(0,133);c.rotate(p.turn*1.45)
 arc(0,0,196,'#070910',34);arc(0,0,194,'#343e49',21);arc(0,0,196,'#1b232e',17)
 arc(0,0,196,accent,18,-1.61,-1.53)
 for(const a of [.24,PI-.24,PI/2])line('#535d67',35,[0,0],[192*Math.cos(a),192*Math.sin(a)])
 rect(-74,-51,148,113,38,'#111721')
 c.fillStyle='#e2eaf1';c.font='bold 18px Arial';c.fillText(specs[state.car].badge||['CITROËN','MINI',state.home.active?'GT':'GLE'][state.car],0,-12)
 c.restore()
}

function impactDebris(p,force){
 if(force<.3)return
 const x=p.x+Math.sin(p.a)*2,z=p.z-Math.cos(p.a)*2
 for(let j=0;j<9;j++){
 const obj=box(city,j%3?chrome:solid(0xffb248),x,.74,z,.051,.056,.17)
 const direction=j*2.4
 fx.push({obj,t:0,duration:.6,fragment:new V(Math.cos(direction)*5,2+force*2,Math.sin(direction)*5)})
 }
 p.spring+=force*1.35
}
function roadFilm(p,s){
 if(!p.film){
 const g=p.film=group(avatar)
 for(const sign of [-1,1])for(let j=0;j<12;j++){
 const m=box(g,0x705742,sign*(s.w-.01),.34+.11*Math.sin(j*12.8),j*.15-.85,.023,.038+.01*(j%5),.12)
 m.rotation.x=-.27
 }
 const snow=p.snowCap=group(avatar)
 for(let j=0;j<6;j++)box(snow,0xe4efff,(j%3-1)*.44,s.h+.014,-.48-.26*Math.floor(j/3),.47,.04,.37,.018)
 }
 p.film.visible=p.wet>.25&&p.meters>80
 p.snowCap.visible=p.weather===2&&p.driveTime>4
}

// Offer a one-block diversion only if the driver can still reach a cross street.
const bypass=document.createElement('button')
bypass.id='bypass';bypass.hidden=true;bypass.textContent='B 绕行 · +400 m'
$('hud').append(bypass)
function alternate(p){
 const e=p.incident
 if(!e||!['water','ice','works'].includes(e.type)||p.roam||p.stage===2&&!p.night||e.detour)return null
 const dx=Math.round(e.dx),dz=Math.round(e.dz)
 const x=near(p.x),z=near(p.z),d=dx*(x-p.x)+dz*(z-p.z)
 if(d< -6||d>e.distance-18||!Number.isFinite(e.distance))return null
 if((p.goal[0]-x)*dx+(p.goal[1]-z)*dz<200)return null
 const side=(x*dz-z*dx>0?-1:1)*200
 const a=x+dz*side,b=z-dx*side
 return [[x,z],[a,b],[a+dx*200,b+dz*200],[x+dx*200,z+dz*200]]
}
function takeBypass(){
 const p=trip
 if(!p||modal.open)return
 const points=alternate(p)
 if(!points)return
 p.incident.detour=true
 if(points.at(-1)[0]===p.goal[0]&&points.at(-1)[1]===p.goal[1])points.pop()
 if(Math.hypot(points[0][0]-p.x,points[0][1]-p.z)<12)points.shift()
 const detour=points.map(([x,z],i)=>[x,z,roadBetween([x,z],points[i+1]||p.goal)])
 p.path.unshift(...detour)
 if(p.night)nextNightStop(p)
 else markStop(p)
 say('已改道 · 沿蓝色箭头绕行一个街区',2.5)
 bypass.hidden=true
}
bypass.onclick=takeBypass
function cycleFilm(){
 if(!trip||trip.view!==3||modal.open)return
 trip.orbit=((trip.orbit||0)+1)%4
 tone(390)
}
const filmSide=document.createElement('button')
filmSide.className='glass';filmSide.id='filmSide';filmSide.hidden=true;filmSide.textContent='V 换机位'
filmSide.onclick=cycleFilm
$('helpers').append(filmSide)
