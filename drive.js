'use strict'
// Streets follow the grid. Recalculate the turn whenever the driver changes streets.
function guidance(p){
 if(p.real)return njGuidance(p)
 let [gx,gz]=p.goal,dx=gx-p.x,dz=gz-p.z
 let useX=Math.abs(dz)<15||Math.abs(dx)>15&&Math.abs(p.x-near(p.x))>13
 if(Math.abs(dx)<15&&Math.abs(dz)>15)useX=false
 let x=useX||Math.abs(dx)<15?gx:near(p.x),z=!useX||Math.abs(dz)<15?gz:near(p.z)
 let dir=Math.atan2(x-p.x,p.z-z)
 return {x,z,dir,err:angle(dir-p.a),distance:Math.abs(dx)+Math.abs(dz),turn:Math.hypot(x-p.x,z-p.z),useX}
}
function physics(dt){
 let p=trip,w=p.weather,m=p.mods,k=specs[state.car].stats,t=p.t
 const car=driving[state.car],lastSpeed=p.v
 let nav=guidance(p),steer=Number(!!keys.d)-Number(!!keys.a)||p.pad.steer||0,drift=keys[' ']||p.pad.drift
 let ice=(w===2?1-.17*(2-m[1]):1)*(p.slick>t?.53:1)
 ice*=roadGrip(p)*p.boostGrip
 if(p.arena?.powers.tires&&ice<1)ice=Math.min(1,ice*1.2)
 let max=13+1.65*k[0]+2.2*m[0]+(t<p.boost?13:0)
 if(p.hp<45)max*=.84
 if(p.storm&&p.hp<25)max*=.74
 if(p.arena?.heavy>t)max*=.66
 max*=specs[state.car].driveScale??1
 if(p.rank)max*=1.055
 if(state.home.active&&state.car===2)max*=1.18
 if(p.evo&&state.car===1)max*=1.4
 if(w===1&&!(p.evo&&state.car===0))max*=.74+m[4]*.13
 if(w===2)max*=state.car===2?.97:.9
 if(p.stage<2){
 if(p.route===1&&mainStreet(currentStreet(p)))max*=1.15
 if(p.route===2)max*=state.car===1?1.08:.94
 }
 if(p.auto&&!steer){
 if(p.real&&Math.abs(nav.err)>.65)max=Math.min(max,6)
 let follow=p.real?nav.dir:nav.useX?Math.atan2(clamp(nav.x-p.x,-26,26),p.z-nav.z):Math.atan2(nav.x-p.x,clamp(p.z-nav.z,-26,26))
 steer=clamp(angle(follow-p.a)*3.5,-1,1)
 if(Math.abs(nav.err)>.36||nav.turn<18)max=Math.min(max,10)
 if(p.real&&!p.real.inGarage&&nav.distance<35)max=Math.min(max,4.6)
 if(p.night&&p.goal[3]&&nav.distance<37)max=Math.min(max,5)
 }
 handleCar(p,dt,lastSpeed,steer,!!drift,ice,max)
 suspension(p,dt,lastSpeed)
 chassisTick(p,dt)
 let prevX=p.x,prevZ=p.z
 p.x+=Math.cos(p.a)*p.sway*dt;p.z+=Math.sin(p.a)*p.sway*dt
 if(w===3&&t%14<4&&Math.abs(p.v)>1)p.x+=Math.cos(p.a)*dt*(2+p.heat*.45-m[3]*.42)
 p.x+=Math.sin(p.travel)*dt*p.v;p.z-=Math.cos(p.travel)*dt*p.v
 p.meters+=Math.abs(p.v)*dt
 if(p.real){njRouteUpdate(p,dt);drivingMoves(p,dt);return}
 sideStreets(p)
 let x=near(p.x),z=near(p.z)
 if(Math.abs(p.x-x)>13&&Math.abs(p.z-z)>13){
 // Keep the tangential velocity along the curb instead of pinning the car against it.
 const vertical=Math.abs(p.x-x)<Math.abs(p.z-z)
 const tangent=vertical?(Math.cos(p.travel)>=0?0:PI):(Math.sin(p.travel)>=0?PI/2:-PI/2)
 const severity=Math.abs(Math.sin(p.travel-tangent))
 if(vertical)p.x=x+Math.sign(p.x-x)*12.85
 else p.z=z+Math.sign(p.z-z)*12.85
 p.travel=tangent
 p.a=angle(tangent+clamp(angle(p.a-tangent),-.12,.12))
 impact(10,severity)
 }
 if(Math.max(Math.abs(p.x),Math.abs(p.z))>limit+10){
 p.x=clamp(prevX,-limit,limit);p.z=clamp(prevZ,-limit,limit);p.v*=.72;p.a=angle(p.a+PI);p.travel=p.a;say('已到城区边界，自动掉头')
 }
 if(m[5]&&Math.abs(p.v)>2)p.hp=Math.min(100,p.hp+dt*m[5]*.29)
 const flight=clamp((t-p.jump)/1.6,0,1)
 p.y=(p.arena?.mode==="bounce"||p.arena?.moon>t?30:16)*flight*(1-flight)+(p.evo&&state.car===0?.4:0)
 runTick(p,dt)
 traffic(dt)
}
function chase(dt){
 let p=trip,sa=Math.sin(p.a),ca=Math.cos(p.a)
 if(!p.real){placeTiles();signals(p)}
 updateDriver(p,dt);weatherFX(p,dt)
 if(p.night)nightLights(p)
 avatar.position.set(p.x,p.ground+p.y+(p.big>p.t?.29:0),p.z)
 avatar.scale.setScalar(p.big>p.t?1.35:1)
 let bump=Math.max(0,1-(p.t-p.bump)/.36)*p.kick
 avatar.rotation.order='YXZ';avatar.rotation.y=PI-p.a;avatar.rotation.z=Math.sin((p.t-p.bump)*23)*bump*.085+p.roll
 avatar.position.y+=bump*.092+p.bounce
 if(p.storm?.rollAt!=null){
 const roll=clamp((p.t-p.storm.rollAt)/1.32,0,1)
 avatar.rotation.z+=tau*roll*p.storm.rollSide
 avatar.position.y+=Math.sin(PI*roll)*1.85
 }
 avatar.rotation.x=p.pitch-bump*.062-(p.y>1?Math.cos((p.t-p.jump)*PI/1.6)*.27:0)
 sphere.visible=p.t<p.shield;sphere.position.copy(avatar.position);sphere.position.y+=1;sphere.rotation.y=-p.a
 rain.visible=p.weather===2&&!p.real?.inGarage
 if(rain.visible){rain.position.set(p.x,p.ground+7.5-(p.t*4)%7.5,p.z)}
 let zoom=(narrow?10:8.45)+(p.run.slow>0?-.65:0)
 const offset=angle(p.travel-p.a)*.28
 sa=Math.sin(p.a+offset);ca=Math.cos(p.a+offset)
 camera.position.set(p.x-sa*zoom,p.ground+3.99+p.y*.45+bump*.09*Math.sin(55*(p.t-p.bump)),p.z+ca*zoom)
 camera.lookAt(p.x+sa*9,p.ground+.86+p.y*.25,p.z-ca*9)
 driveView(p,dt,bump)
 roadSign.quaternion.copy(camera.quaternion)
 if(motor)motor.frequency.setTargetAtTime(p.rpm/[30,20,32][state.car],audioCtx.currentTime,.05)
 let nav=guidance(p),dir=nav.dir
 const then=nav.x===p.goal[0]&&nav.z===p.goal[1]?(p.path[1]||p.goal):p.goal
 way.children.forEach((a,i)=>{
 if(p.real)return njArrow(p,a,i)
 let d=8+i*7,u=Math.min(d,nav.turn),r=d-u,rot=r?Math.atan2(then[0]-nav.x,nav.z-then[1]):dir
 a.position.set(p.x+Math.sin(dir)*u+Math.sin(rot)*r,0,p.z-Math.cos(dir)*u-Math.cos(rot)*r)
 a.rotation.y=-rot;a.visible=d<remaining(p)
 })
 roadReflections(p);spray(p,dt);if((!p.real||p.real.battle35&&!p.real.inGarage)&&!p.racing)combatFrame(p);movie25(p);renderStreet(p);record25(p)
 hud(nav)
}
function miniMap(p,n){
 let c=$('map').getContext('2d')
 c.fillStyle='#102237';c.fillRect(0,0,172,172)
 let scale=p.scan>p.t?.32:.19
 c.save();c.translate(86,86);c.rotate(-p.a);c.scale(scale,scale);c.translate(-p.x,-p.z)
 for(let x=-1000;x<=1000;x+=200)for(let z=-1000;z<=1000;z+=200){
 if(Math.abs(x-p.x)>680||Math.abs(z-p.z)>680)continue
 for(const [dx,dz] of [[200,0],[0,200]]){
 if(x+dx>1000||z+dz>1000)continue
 const name=roadBetween([x,z],[x+dx,z+dz]),w=mainStreet(name)?17:11
 c.fillStyle=name==='支路'?'#314358':w===17?'#667f96':'#485e77'
 c.fillRect(x-w,z-w,dx+w*2,dz+w*2)
 }
 }
 if(p.roam)sites.forEach(([x,z],i)=>{c.fillStyle=p.found.has(i)?'#65dfbf':'#fff';c.beginPath();c.arc(x,z,4/scale,0,tau);c.fill()})
 if(p.incident){
 let e=p.incident;c.fillStyle='#ff9944';c.beginPath();c.arc(e.x,e.z,5/scale,0,tau);c.fill()
 }
 if(p.scan>p.t)for(let o of actors){c.fillStyle=o.id===8?'#ffd433':'#ff6541';c.fillRect(o.x-7,o.z-7,14,14)}
 c.strokeStyle='#32eeff';c.lineWidth=4/scale;c.beginPath();c.moveTo(p.x,p.z);c.lineTo(n.x,n.z);c.lineTo(p.goal[0],p.goal[1]);for(let q of p.path.slice(1))c.lineTo(q[0],q[1]);c.stroke()
 c.fillStyle='#ffcd34';c.beginPath();c.arc(...p.goal.slice(0,2),6/scale,0,tau);c.fill();c.restore()
 c.fillStyle='white';c.beginPath();c.moveTo(86,74);c.lineTo(78,94);c.lineTo(86,91);c.lineTo(94,94);c.fill()
}
function clockTime(){
 let m=420+Math.floor(trip.t/8)
 return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
}
function hud(n){
 let p=trip
 if(p.real)njMini(p);else{miniMap(p,n);eventHUD(p)}
 if(p.real)$('dest').innerHTML='<b class="gold">'+p.goal[2]+'　'+(p.real.remaining/1000).toFixed(2)+' km</b><br>'+Math.ceil(n.turn)+' m · '+n.next+'<br><small>'+ (p.real.inGarage?'B1 地库出口':n.distance<35?'减速停车':Math.abs(n.err)>.45?n.err>0?'向右转':'向左转':'沿指引行驶')+'</small>'
 else if(p.night)nightHUD(p,n)
 else $('dest').innerHTML='<b class="gold">'+(p.roam?roamStatus(p):p.stage===2?'自由探索':clockTime()+'　'+['07:30','08:00'][p.stage]+' 前')+'</b><br>'+(p.stage<2?stops[p.stage][2]:p.goal[2])+'　'+Math.ceil(remaining(p))+' m<br><small>'+(p.goal[3]?p.goal[2]+' '+Math.ceil(n.distance)+' m':Math.abs(n.err)>2.6?'请掉头':Math.abs(n.err)>.47?n.err>0?'向右转':'向左转':'直行 '+Math.ceil(n.turn)+' m')+'</small>'
 $('bubble').hidden=p.t>p.speech
 drawMeters(p);hud20(p);hud25(p);frame30(p)
 tyreButton.hidden=!p.flat
 $('navMode').textContent='辅助转向 '+(p.auto?'开':'关')
 Array.from($('abilities').children).forEach((b,i)=>{b.disabled=p.cd[i]>0;b.lastChild.textContent=b.disabled?Math.ceil(p.cd[i])+'s':''})
}
function drive(dt){
 let p=trip
 if(modal.open||dt<=0)return
 if(p.run.slow>0){p.run.slow=Math.max(0,p.run.slow-dt);dt*=.38}
 pollPad(p)
 steerPhone(p,dt)
 if(wheelPointer!==null)p.pad.steer=wheelAxis
 updateForecast(p,dt)
 if(dt>.04){let parts=Math.ceil(dt/.025);for(let j=0;j<parts;j++){p.t+=dt/parts;physics(dt/parts)}}
 else {p.t+=dt;physics(dt)}
 p.cd=p.cd.map(t=>Math.max(0,t-dt))
 if(p.real){routeBattle35(p,dt);njFrame(p);chase(dt);return}
 tick25(p,dt);chapter(p);chase(dt)
 if(round20(p,dt))return
 if(p.night)return nightTick(p)
 if(p.roam)return roamTick(p)
 if(p.hp<=0||p.stage<2&&p.t>(p.stage+1)*240){endRun(p.stage===2);return}
 if(Math.hypot(p.x-p.goal[0],p.z-p.goal[1])<13){
 tone(800)
 if(p.stage<2){
 if(p.path.length>1)nextPoint(p)
 else delivered(p)
 }else{p.score++;p.coins+=160;p.parts+=3;setGoal();say('补给站　+160 金币　+3 零件')}
 }
}
function endRun(ok){
 if(trip.roam)return settleRoam(trip)
 let p=trip,v=current()
 const summary=runResult(p)
 const bill=settle(p,ok),coins=bill.net,parts=bill.parts
 state.coins+=coins;state.parts+=parts;v.damage=clamp(Math.round(100-p.hp),0,100)
 if(ok)state.day++
 save();money()
 popup(ok?'今日接送完成':p.hp<=0?'车辆已损坏':'迟到了',summary+clockTime()+'　家庭心情 '+p.joy+' / 100\n'+p.tripNotes.join('\n')+'\n完成路遇任务 '+p.completed+' 次\n漂移总里程 '+Math.floor(p.driftTotal)+' m\n'+bill.text+'\n净收入 '+(coins>=0?'+':'')+coins+'　零件 +'+parts+'\n车辆耐久 '+(100-v.damage)+'%'+(ok?'\n明日预报　'+forecasts[dayType()][0]:'\n可回车库调整装备再出发。'),[[ok?'迎接下一天':'返回车库',clearTrip]])
 report25(p,coins)
}

let trip=null,keys={}
const stops=[null,[-600,-800,'新街口']]
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const angle=v=>Math.atan2(Math.sin(v),Math.cos(v))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function say(text,sec=4){$('bubble').textContent=text;trip.speech=trip.t+sec}
function initTrip(route=0,accept=false,mode=null){
 if(inspectMode)toggleInspect()
 if(!city)makeCity()
 let w=route===-2?nightPlan.weather:mode==='week'?((state.brawl?.week?.day||1)-1)%7:dayType(),v=current()
 trip={pitch:0,roll:0,bounce:0,sway:0,x:eveningHome[0]+3,z:eveningHome[1],y:0,a:0,travel:0,v:0,hp:Math.max(60,100-v.damage),joy:100,t:0,stage:0,coins:0,parts:0,cd:v.slots.map(()=>0),mods:v.mods,kind:w,hit:0,jump:-9,bump:-9,kick:0,event:8,deck:[],slick:0,completed:0,shield:0,push:0,scan:0,big:0,boost:0,auto:false,evo:evolved(),speech:0,turn:0,score:0}
 keys={}
 city.background=new T.Color([0x89ccfa,0x698ba9,0xdbe3ec,0x758998,0xf3aca0,0x8cbcbc,0xbdcdd1][w])
 city.fog=new T.Fog(city.background,w===6?8:34,w===6?83:w===0?236:160)
 city.background=skyGradient(w)
 roadEffects();cityLight.intensity=w===0?2.1:1.23;rain.visible=w===2
 rain.material.size=w===2?.19:.096
 avatar=display[state.car].clone();city.add(avatar);prepareDriver(trip);engineSound()
 $('lobby').hidden=$('skyui').hidden=true;$('hud').hidden=false
 $('abilities').replaceChildren()
 v.slots.forEach((id,i)=>{
 let b=document.createElement('button')
 b.innerHTML=icon(gear[id][1])+'<span>'+(i+1)+' '+gear[id][0]+'</span><b></b>';b.onclick=()=>useGear(i);$('abilities').append(b)
 })
 $('navMode').onclick=()=>{trip.auto=!trip.auto;say(trip.auto?'转向辅助已开启，按住油门，注意避障':'手动转向')}
 $('reset').onclick=recover
 trackCareer(trip);trip.rank=tier(v);trip.nextWave=4;trip.wave=0
 startLeg(trip,route<0?0:route,accept);resize();tone(600)
 if(route===-2)enterNight(trip)
 else if(route===-1)enterRoam(trip)
 else if(route!==-3)setGoal()
 if(route!==-3&&!trip.real&&!trip.roam&&!trip.night)say(['孩子　爸爸，前面堵车！试试装备键。','老婆　积水好深，咱们慢一点。','孩子　今天能堆雪人吗？','老婆　风好大，小心方向！','孩子　那只紫色怪兽是不是来上学的？','老婆　今天走路上班有点危险。','孩子　前面的楼怎么不见了？'][w],6)
 startCombat(trip);setupRun(trip);setupChassis(trip);polishDrive(trip);startImmersion(trip);initTraffic();initHandling(trip);if(trip.rank===4)trip.charge=100
 if(route===-3){
 enterNJ(trip)
 if(trip.real.battle35){
 setup20(trip,null);boot25(trip);trip.battle.root.visible=true
 $('hud').classList.add('route35')
 }
 }
 else {setup20(trip,mode);boot25(trip)}
}
function clearTrip(){
 stopTilt()
 $('hud').classList.remove('route35')
 $('powers20').hidden=$('confetti20').hidden=true
 $('hud').classList.remove('race20','boss20','fixed20')
 stop16()
 if(trip.real)leaveNJ(trip)
 stopImmersion(trip);stopCombat(trip)
 if(trip.rearLights)trip.rearLights.emissiveIntensity=0
 if(trip.headLights)trip.headLights.emissiveIntensity=0
 if(trip.night)setNightLighting(false)

 clearHandling(trip);discardScenery(trip)
 if(trip.wake){city.remove(trip.wake);trip.wake.geometry.dispose()}
 closeEvent(trip);city.remove(avatar);for(let a of actors){releaseWreck(a);city.remove(a.obj)}
 for(let a of fx)city.remove(a.obj)
 actors=[];fx=[];trip=null;keys={};engineSound()
 $('hud').hidden=true;$('lobby').hidden=$('skyui').hidden=false
 select(state.car);resize()
}
function setGoal(){
 closeEvent(trip);trip.event=trip.t+8
 let p=trip
 if(p.stage<2){placeScenery(p);markStop(p);return}
 marker.scale.setScalar(1);discardScenery(p)
 p.goal=[clamp(near(p.x)+(p.x<0?400:-400),-1000,1000),clamp(near(p.z)+(Math.random()>.5?200:-200),-1000,1000),'补给站']
 marker.position.set(p.goal[0],0,p.goal[1])
 if(roadSign)marker.remove(roadSign)
 roadSign=decal(marker,p.goal[2],'white','#0878ad',0,7,0,13,3)
}
function spawn(x,z,id,a,speed=0){
 let item=id===8
 let obj=item?group(city):carModels[id].clone()
 if(item){box(obj,solid(0xffbc18),0,1.2,0,1.15,1.15,1.15);box(obj,led,0,1.2,0,.23,1.18,1.18)}
 else city.add(obj)
 obj.position.set(x,0,z);obj.rotation.y=PI-a
 const actor={x,z,obj,a,id,speed,ice:0,fly:0,side:0}
 actors.push(actor);return actor
}
function toss(o,side,powered=true){
 if(o.fly)return
 if(o.id<6)trip.cleared++;o.fly=.01;o.side=side||1;o.heading=trip.a;o.powered=powered;tone(170)
}
function pulse(color,radius){
 let obj=mesh(city,cached(geos,'pulse',()=>new T.TorusGeometry(1,.024,6,36)),solid(color),trip.x,.65,trip.z)
 obj.rotation.x=PI/2;fx.push({obj,radius,duration:.6,t:0})
}
function useGear(n){
 if(trip?.racing)return
 let p=trip,id=current().slots[n]
 if(!p||p.real||modal.open||id===undefined||p.cd[n]>0)return
 equipmentBonus(id,p);p.cd[n]=cooldown(id);if(id===6)playEffect('laser',.65);else tone(480);say(gear[id][0]+' 已启动',1.6)
 let dx=Math.sin(p.a),dz=-Math.cos(p.a)
 if([0,3,5,6].includes(id)){
 let radius={0:25,3:42,5:32,6:65}[id]
 pulse(id===6?0xff6740:0x35f7ff,radius)
 for(let o of actors){
 let x=o.x-p.x,z=o.z-p.z,side=x*-dz+z*dx
 if(dist(o,p)>radius||o.fly||o.wreck||(o.slide&&id!==6))continue
 if(o.id===8){if(id===3){o.x=p.x;o.z=p.z}continue}
 if(id===6){
 if(x*dx+z*dz>0&&Math.abs(side)<6)strike(p,o,130)
 continue
 }
 if(id===5)o.ice=p.t+6
 else if(o.guard)strike(p,o,65)
 else toss(o,Math.sign(side))
 }
 if(id===6){
 let obj=box(city,solid(0xff8555),p.x+dx*32,1.4,p.z+dz*32,.5,.45,65)
 obj.rotation.y=-p.a;fx.push({obj,t:0,duration:.28})
 }
 }
 if(id===1){p.jump=p.t;p.run.launch=p.meters}
 if(id===2)p.push=p.t+5
 if(id===4)p.shield=p.t+6
 if(id===7){p.x+=dx*36;p.z+=dz*36;p.shield=p.t+1}
 if(id===8)p.scan=p.t+10
 if(id===9)p.big=p.t+6
 if(id===10)p.boost=p.t+4
}
function recover(){
 if(phoneTilt.enabled){resetTilt();trip.phoneAxis=0}
 let p=trip
 if(!p||modal.open)return
 if(p.real)return njReset(p)
 if(p.storm)p.storm.rollAt=null
 if(Math.abs(Math.sin(p.a))<.707){p.x=near(p.x);p.a=Math.cos(p.a)>0?0:PI}
 else{p.z=near(p.z);p.a=Math.sin(p.a)>0?PI/2:-PI/2}
 p.v=0;p.sway=0;p.turn=0;p.yaw=0;p.slideMeters=0;p.countered=false;p.trail=null;p.travel=p.a;p.bump=-10;p.shield=p.t+3;say('车辆已回正',1.5)
}
function impact(amount,severity=1,contact=null){
 let p=trip
 if(p.t<p.hit||p.t<p.shield)return
 if(p.arena?.mode==='bounce'){p.jump=p.t;p.sway+=Math.sign(p.turn||1)*4;amount*=.25}
 if(p.storm?.van===1)amount*=.68
 if(current().visual30===3)amount*=.72
 highlight25(p,2)
 p.hits++;p.hit=p.t+1.3
 const force=contact?severity:clamp(severity,.06,1)*clamp(Math.abs(p.v)/15,.3,1)
 p.hp-=amount*(p.rank>=2?.84:1)*(.25+.75*force)*(1-.095*specs[state.car].stats[2]-.12*p.mods[2])
 p.joy=Math.max(0,p.joy-Math.ceil((6-p.mods[3])*force*[.76,1.16,.92][state.car]));playEffect(contact?.scrape?'scrape':'crash',.24+.58*force,contact?{x:p.x+contact.dx,z:p.z+contact.dz}:null)
 if(!contact)impactDebris(p,force)
 if(p.storm&&force>.79&&Math.abs(p.v)>17&&!contact?.scrape){
 p.storm.rollAt=p.t;p.storm.rollSide=Math.sign(p.turn||p.sway)||1
 highlight25(p,5)
 }
 panelHit(p,contact?.dx??Math.sin(p.a),contact?.dz??-Math.cos(p.a),force)
 p.bump=p.t;p.kick=force;p.slideMeters=0;p.countered=false;p.yaw*=.4
 if(!contact)p.v*=.96-force*(.24-.035*p.mods[3])*1.57/driving[state.car].mass
 if(p.flat)say('爆胎 · 停稳后点换备胎或按 X',2.6)
 else if((state.car===2&&p.stage===1||state.car===0&&p.stage===0)&&p.t>=p.speech&&p.t>=p.run.chat)quip(p,'hit')
 else say(p.stage===0?'孩子　哎哟！书包都飞了！':p.stage===1?'老婆　慢点，咖啡洒了！':'碰撞受损',2)
}
function traffic(dt){
 let p=trip,w=p.kind
 chain16(p)
 if(p.arena?.freeze>p.t){
 for(const w of p.battle.warnings)w.t+=dt
 for(const o of actors)if(o.attack)o.attack+=dt
 return
 }
 monsterTick(p,dt)
 tickEvents(p,dt)
 populate(p)
 for(let i=actors.length-1;i>=0;i--){
 let o=actors[i],item=o.id===8,d=dist(p,o)
 if((d>258&&!o.guard)||o.fly>1.1||o.slide?.age>9){releaseWreck(o);city.remove(o.obj);actors.splice(i,1);continue}
 burning(o,p.t)
 if(o.slide&&!o.fly){
 displaced(o,dt)
 if(o.id<5&&!o.wreck&&p.t>=o.recontact&&p.y<1.6&&touching(o,p,d)){
 if(p.t<Math.max(p.shield,p.push,p.big,p.run.saw||0)||p.evo&&state.car===2)toss(o,1)
 else resolveBump(p,o)
 }
 continue
 }
 if(o.fly){
 o.fly+=dt
 const angle=o.heading,side=o.side*(o.powered?13:6)
 o.obj.position.x+=dt*(side*Math.cos(angle)+Math.sin(angle)*5)
 o.obj.position.z+=dt*(side*Math.sin(angle)-Math.cos(angle)*5)
 o.obj.position.y=Math.sin(o.fly*PI/1.15)*(o.powered?4:.18)
 if(o.powered)o.obj.rotation.z+=dt*6
 else{o.obj.rotation.y+=dt*o.side*1.4;o.obj.position.y-=Math.max(0,o.fly-.83)*8}
 continue
 }
 if(item){o.obj.rotation.y+=dt*2;o.obj.position.y=.25*Math.sin(p.t*3)}
 if(o.id!==8&&!o.guard)o.obj.scale.y=(o.ice>p.t?.8:1)*(o.id===6?1.93*(o.giant||1):1)
 if(o.ice<=p.t){
 if(o.hunter)o.a=Math.atan2(p.x-o.x,o.z-p.z)
 if(o.raider)chaseRaider(p,o,dt)
 else if(o.kind)pilot(o,p,dt)
 else if(!o.merge){o.x+=Math.sin(o.a)*o.speed*dt;o.z-=Math.cos(o.a)*o.speed*dt}
 if([6,7].includes(o.id)&&d<23){o.obj.lookAt(p.x,0,p.z);o.x+=(p.x-o.x)*dt*.088;o.z+=(p.z-o.z)*dt*.088}
 }
 o.obj.position.x=o.x;o.obj.position.z=o.z
 if(o.drone)continue
 if(item?d<3.6:touching(o,p,d)){
 if(item){o.collected=true;p.coins+=30;p.parts++;tone(910);say('补给　+30 金币　+1 零件',1.8);city.remove(o.obj);actors.splice(i,1)}
 else if(p.y<1.6){
 if(o.id<5&&p.shield>p.t&&p.v>8){combo25(p,6);strike(p,o,155);if(o.wreck)continue}
 if(o.id<5&&p.run.saw>p.t){if(p.boost>p.t)combo25(p,3);strike(p,o,p.boost>p.t?235:105);if(!o.wreck)shove(o,p.a,1,14);continue}
 if(o.id<5&&p.t>=Math.max(p.shield,p.push,p.big)&&!(p.evo&&state.car===2)){
 resolveBump(p,o);continue
 }
 if(p.t>Math.max(p.shield,p.push,p.big,o.ice)&&!(p.evo&&(state.car===2||state.car===0&&o.id===5))){
 const lateral=Math.abs((o.x-p.x)*Math.cos(p.a)+(o.z-p.z)*Math.sin(p.a))
 const relative=Math.abs(p.v-o.speed*Math.cos(o.a-p.a))
 if(p.t>=p.hit)kickVehicle(p,o,(o.x-p.x)*Math.cos(p.a)+(o.z-p.z)*Math.sin(p.a))
 impact(o.id===6?22:10,(1-.4*lateral)*clamp(relative/15,.32,1))
 }
 const side=Math.sign((o.x-p.x)*Math.cos(p.a)+(o.z-p.z)*Math.sin(p.a))
 if(o.id>5)ramMonster(p,o,side)
 else if(p.push>p.t||p.big>p.t||p.shield>p.t)toss(o,side)
 else shove(o,p.a+(p.v<0?PI:0),side,Math.abs(p.v)*.69*driving[state.car].mass)
 }
 }
 }
 tickEffects35(dt)
}
function tickEffects35(dt){
 for(let i=fx.length-1;i>=0;i--){
 let a=fx[i];a.t+=dt
 if(a.fragment){a.fragment.y-=dt*16;a.obj.position.addScaledVector(a.fragment,dt);if(a.obj.position.y<.1&&a.fragment.y<0){a.obj.position.y=.1;a.fragment.y*=-.36}
 a.obj.rotation.x+=dt*11;a.obj.rotation.z+=dt*7}
 if(a.radius)a.obj.scale.setScalar(a.radius*a.t/a.duration)
 if(a.t>a.duration){city.remove(a.obj);fx.splice(i,1)}
 }
}
