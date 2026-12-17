'use strict'
// All lanes share a signed forward coordinate. Right-hand traffic uses offsets +3 and +8.
function roadFrame(a){
 const h=Math.round(a/(PI/2))*PI/2
 return {dx:Math.round(Math.sin(h)),dz:-Math.round(Math.cos(h))}
}
function phase(x,z,vertical,t){
 const seconds=((t+near(x)/grid*4+near(z)/grid*3+(vertical?0:11))%22+22)%22
 return seconds<8?0:seconds<10?1:2
}
function intersection(o,dx,dz){
 const u=dx*o.x+dz*o.z
 const stop=Math.ceil((u-1)/grid)*grid
 return {gap:stop-u-18,color:phase(dx?stop*dx:o.x,dz?stop*dz:o.z,!!dz,trip.t)}
}
let lights3=[],busModel,vanModel
function makeSignals(){
 if(lights3.length)return
 for(let i=0;i<9;i++)for(let j=0;j<4;j++){
 const a=group(city),h=j*PI/2
 a.rotation.y=-h
 const frame=group(a)
 cyl(frame,0x424e5a,12,3.4,15,.14,6.8)
 box(frame,0x414958,8.5,6.8,15,7.3,.19,.18)
 box(frame,0x121d29,6,6.25,15,3.54,1.1,.45,.16)
 batch(frame)
 const bulbs=[0x42ff96,0xffbd27,0xff3934].map((c,k)=>{
 const o=cyl(a,solid(c),7.1-k*1.1,6.26,15.25,.394,.08,'z',18)
 o.castShadow=false;return o})
 lights3.push({a,i,j,bulbs})
 }
}
function signals(p){
 const x=near(p.x),z=near(p.z)
 for(let s of lights3){
 const X=x+(s.i%3-1)*grid,Z=z+(Math.floor(s.i/3)-1)*grid
 s.a.position.set(X,0,Z)
 const state=phase(X,Z,s.j%2===0,p.t)
 s.a.visible=Math.hypot(X-p.x,Z-p.z)<205
 s.bulbs.forEach((o,i)=>o.visible=i===state)
 }
}
function commercial(bus){
 const g=new T.Group(),length=bus?9:6
 box(g,trim,0,.54,0,2.33,.47,length)
 if(bus){
 box(g,0xf6f5db,0,1.73,0,2.45,2.46,length,.18)
 box(g,0x128e94,0,.99,0,2.49,.61,length+.03)
 box(g,0x1c3546,0,2.14,0,2.49,1.16,length+.04)
 for(let i=-4;i<=4;i++)box(g,0x0e1a26,0,2.15,i,2.51,1.22,.073)
 box(g,0xe0e3dc,0,3,-1,1.9,.34,3)
 }else{
 box(g,0x4284bf,0,1.39,2,2.32,2.14,1.98,.14)
 box(g,0x1b344c,0,1.89,2,2.38,.79,2)
 box(g,0xe8e4d8,0,1.99,-1,2.45,2.62,3.97)
 for(let i=-1;i<=1;i++)box(g,0x626978,.96*i,2,-3,.056,2.43,.05)
 }
 for(let side of [-1,1]){
 for(let z of [-1,1])cyl(g,rubber,side*1.05,.47,z*length*.32,.47,.44,'x',16)
 box(g,0xf83b28,side*.93,.82,-length/2-.04,.33,.22,.093)
 box(g,0xfff2bb,side*.91,.9,length/2+.025,.34,.22,.092)
 }
 batch(g);shadow(g,3.9,length*1.36)
 decal(g,bus?'南京 · 夫子庙':'同城配送',bus?'#ffcd33':'#fff',bus?'#101920':'#2865a2',0,2.19,-length/2-.07,1.89,.52).rotation.y=PI
 return g
}
function commuter(x,z,a,id,kind='car'){
 const o=spawn(x,z,id,a),{dx,dz}=roadFrame(a)
 const bus=kind==='bus',van=kind==='van'
 if(bus||van){
 city.remove(o.obj)
 o.obj=(bus?(busModel??=commercial(true)):(vanModel??=commercial(false))).clone()
 city.add(o.obj);o.obj.rotation.y=PI-a;o.obj.position.set(x,0,z)
 }
 if(kind==='taxi')box(o.obj,solid(0xffdf43),0,1.96,0,.75,.22,.31)
 const lateral=-dz*x+dx*z
 Object.assign(o,{dx,dz,kind,center:near(lateral),lane:lateral-near(lateral),half:bus?4.5:van?3:2.2,
 cruise:(bus?8.5:van?10:10+rand(5))*[1,.79,.68,.77,.93,.9,.72][trip.weather],wait:0,nextStop:trip.t+4+rand(8),change:0})
 o.speed=o.cruise*.78
 o.brake=box(o.obj,red,0,bus?2.72:van?3.2:1.18,-o.half-.08,1.11,.076,.065)
 o.flash=box(o.obj,solid(0xffb02e),0,.88,-o.half-.115,.31,.14,.058)
 o.flash.visible=false
 if(trip.night)for(const side of [-1,1]){
 const x=side*(bus||van ? .93 : .71)
 put(o.obj,new T.Sprite(tailGlow),x,.88,-o.half-.14).scale.set(1.35,.68,1)
 box(o.obj,led,x,.92,o.half+.11,.39,.15,.06)
 }
 return o
}
function initTraffic(){
 makeSignals()
 const start=actors.length
 commuter(8,770,0,2,'bus')
 commuter(3,752,0,0,'taxi')
 commuter(-3,730,PI,3)
 commuter(-8,755,PI,2,'van')
 commuter(8,705,0,4)
 commuter(3,686,0,2,'van')
 commuter(3,648,0,1)
 for(const o of actors.slice(start)){
 o.x+=eveningHome[0];o.z+=eveningHome[1]-800;o.center+=eveningHome[0]*-o.dz
 o.obj.position.set(o.x,0,o.z)
 }
}
function populate(p){
 for(let i=0;i<5&&actors.length<(p.stage===2?52:[62,33,44][p.route]);i++){
 const a=Math.floor(rand(4))*PI/2,{dx,dz}=roadFrame(a)
 let lane=rand()<.5?3:8
 let across=near(-dz*p.x+dx*p.z)+(Math.floor(rand(3))-1)*grid+lane
 const u=dx*p.x+dz*p.z+rand(454)-227
 let x=dx*u-dz*across,z=dz*u+dx*across
 if(Math.abs(x)>limit+10||Math.abs(z)>limit+10)continue
 let d=Math.hypot(x-p.x,z-p.z)
 if(d<70||d>242||Math.abs(u-near(u))<22||actors.some(q=>Math.hypot(q.x-x,q.z-z)<13))continue
 const f=rand(),w=p.kind
 if(p.route===2&&f<.28)spawn(x,z,8,a)
 else if(f<.22||([4,5].includes(w)&&f<.39))spawn(x,z,f<.14?8:f<.22?5:w+2,a)
 else{
 const k=rand(),type=lane===8&&k<.16?'bus':k<.24?'van':k<.38?'taxi':'car'
 commuter(x,z,a,type==='taxi'?0:Math.floor(rand(5)),type)
 }
 }
}
function pilot(o,p,dt){
 const {dx,dz}=o,stop=intersection(o,dx,dz)
 const lane=-dz*o.x+dx*o.z-o.center,alt=o.lane===3?8:3
 const safe=1.6+o.speed*(p.weather===2?1.1:.68)
 let gap=100,ahead=o.cruise,free=true
 for(let j=-1;j<actors.length;j++){
 const q=j<0?p:actors[j]
 if(q===o||q.fly||q.id===8||q.slide)continue
 const x=q.x-o.x,z=q.z-o.z,u=x*dx+z*dz
 if(u<-13||u>42)continue
 const side=-dz*x+dx*z
 if(Math.abs(side+lane-alt)<2.65&&u<22)free=false
 if(u<=0||Math.abs(side)>2.39)continue
 const space=u-o.half-(q.half||2.2)
 if(space<gap){gap=space;ahead=Math.max(0,(q===p?p.v:q.speed)*Math.cos(o.a-q.a))}
 }
 if(o.kind==='bus'||o.kind==='taxi'){
 if(o.lane===8&&p.t>o.nextStop&&stop.gap>34&&stop.gap<137){
 o.wait=p.t+(o.kind==='bus'?5:3);o.nextStop=p.t+22
 }
 }
 if(o.kind!=='bus'&&gap<safe+6&&ahead<o.cruise-2&&free&&p.t>o.change&&stop.gap>31&&stop.gap<146){
 o.lane=alt;o.change=p.t+5
 }
 const delta=o.lane-lane,lateral=clamp(delta*1.95,-2.95,2.95)*Math.min(1,o.speed/3)
 let desired=o.cruise
 if(gap<safe+9)desired=Math.min(desired,Math.max(0,ahead+(gap-safe)*.87))
 const line=stop.gap-o.half
 if(stop.color&&line>-.4&&(stop.color===2||line>o.speed*.78))desired=Math.min(desired,Math.sqrt(10*Math.max(0,line-.35)))
 if(p.t<o.wait)desired=0
 o.brake.visible=desired<o.speed-.6||o.speed<.6
 o.flash.visible=(Math.abs(delta)>.23||p.t<o.wait)&&p.t% .72<.36
 o.flash.position.x=delta<0?-.85:.85
 o.speed+=clamp(desired-o.speed,-dt*7,dt*2.9)
 const move=Math.min(dt*o.speed,Math.max(0,gap-.32))
 const pull=o.punctured?o.punctured*Math.min(1,o.speed/4)*(.95+.46*Math.sin(p.t*8)):0
 o.x+=dx*move-dz*(lateral+pull)*dt;o.z+=dz*move+dx*(lateral+pull)*dt
 if(o.punctured)o.obj.rotation.z=.075*o.punctured
 o.obj.rotation.y=PI-o.a-Math.atan2(lateral,Math.max(4,o.speed))
}
// Project both oriented footprints onto their local axes to reject near misses.
function touching(o,p,d){
 if(o.id>=6)return d<(o.id===6?4.2+(o.giant||1)-1:3.17)
 const half=o.half|| (o.id===5?.29:2.17),width=o.id===5?1.31:half>2.3?1.22:.98
 const s=specs[state.car]
 if(d>half+s.l+1)return false
 const delta=o.a-p.a,c=Math.abs(Math.cos(delta)),r=Math.abs(Math.sin(delta)),x=o.x-p.x,z=o.z-p.z
 for(let [a,l,w] of [[p.a,s.l+c*half+r*width,s.w+r*half+c*width],[o.a,half+c*s.l+r*s.w,width+r*s.l+c*s.w]]){
 const sn=Math.sin(a),cs=Math.cos(a)
 if(Math.abs(sn*x-cs*z)>l||Math.abs(cs*x+sn*z)>w)return false
 }
 return true
}
function shove(o,heading,side,energy,chain=0){
 if(o.id<6)trip.cleared++
 const speed=clamp(energy,5,18)*(o.kind==='bus'?.68:o.kind==='van'?.85:1)
 const f=speed*.74,l=(side||1)*speed*.71
 o.slide={vx:f*Math.sin(heading)+l*Math.cos(heading),vz:-f*Math.cos(heading)+l*Math.sin(heading),spin:(side||1)*speed*.11,age:0,chain}
 o.speed=0
}
function displaced(o,dt){
 const s=o.slide
 s.age+=dt
 const damp=Math.exp(-dt*(trip.weather===2?.69:1.55-.48*trip.wet))
 o.x+=s.vx*dt;o.z+=s.vz*dt;o.a+=s.spin*dt
 s.vx*=damp;s.vz*=damp;s.spin*=damp
 o.obj.position.set(o.x,0,o.z);o.obj.rotation.y=PI-o.a
 if(o.rollPower>6){
 const t=clamp((trip.t-o.rollStart)/1.1,0,1)
 o.obj.position.y=Math.sin(t*PI)*Math.min(3.6,o.rollPower*.24)
 o.obj.rotation.z=tau*t
 }
 if(s.chain<2&&s.age<.74){
 for(let q of actors){
 if(q===o||q.fly||q.slide||q.id>5||dist(o,q)>3.05)continue
 if((q.x-o.x)*s.vx+(q.z-o.z)*s.vz<=0)continue
 const speed=Math.hypot(s.vx,s.vz)
 if(speed<1.7)continue
 if(q.id<5)strike(trip,q,Math.round(speed*2.5))
 if(!q.wreck)shove(q,Math.atan2(s.vx,-s.vz),Math.sign(s.spin),speed*.75,s.chain+1)
 if(speed>5)playEffect('crash',.3,q)
 s.vx*=.74;s.vz*=.74
 }
 }
}
