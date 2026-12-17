'use strict'
// Each turn is a navigation point. Named stops require a slow approach.
let nightPlan={school:true,dinner:true,weather:0}
const eveningHome=[0,800,'家','home']
function nightRoute({school,dinner}){
 const schoolGate=[...stops[0],'child'],office=[...stops[1],'wife']
 const first=school?schoolGate:office,last=school?office:schoolGate
 const route=[]
 let from=eveningHome
 for(const target of [first,last,eveningHome]){
 const path=districtPath(from,target)
 if(dinner&&target===eveningHome){
 const [a,b]=path.at(-1)||from
 path.push([(a+target[0])/2,(b+target[1])/2,'晚餐取餐点','meal'])
 }
 route.push(...path,target)
 from=target
 }
 return route
}
function eveningKey(plan){return [...state.district,plan.school,plan.dinner,plan.weather].join('-')}
function nightLimit(plan){return [480,560,600][plan.weather]}
function nightClock(t){const m=Math.floor(t/8);return (18+Math.floor(m/60))+':'+String(m%60).padStart(2,'0')}
function nightMenu(p=null){
 const record=state.evening,plan={...nightPlan}
 keys={};modal.className='evening itinerary'
 modal.innerHTML='<div class="shophead"><h2>夜归接送</h2><b>★ '+record.stars+'　·　团聚 '+record.wins+' 次</b><button class="close" aria-label="关闭">×</button></div>'+
 '<div class="sunset"><div id="eveningMap"></div><section><div id="eveningChoices"></div><p id="nightBrief"></p><button class="primary" id="nightStart"></button></section></div>'
 modal.querySelector('.close').onclick=()=>modal.close()
 function draw(){
 const route=nightRoute(plan),pending=p?p.path:route
 const point=districtPoint
 const pos=p?[p.x,p.z]:eveningHome
 const line=[pos,...pending]
 if(p){
 const nav=guidance(p)
 line.splice(1,0,[nav.x,nav.z])
 }
 const pins=route.filter(q=>q[3]).map((q,i)=>{
 const [x,y]=point(q),done=p&&!pending.some(a=>a[3]===q[3])
 const offset=q[3]==='home'||q[3]==='meal'?23:-14
 return '<g transform="translate('+x+' '+y+')"><circle r="9" fill="'+(done?'#65e5b5':'#ffbd69')+'" stroke="#151634" stroke-width="3"/><text x="'+(clamp(x,68,262)-x)+'" y="'+offset+'" text-anchor="middle">'+(done?'✓ ':i+1+' · ')+q[2]+'</text></g>'
 }).join('')
 $('eveningMap').innerHTML='<svg viewBox="0 0 330 330">'+districtMap('night')+'<polyline points="'+districtLine(line)+'" stroke="#7bf4f6" stroke-width="4" fill="none" stroke-linejoin="round"/>'+pins+'<g transform="translate('+point(pos)+') rotate('+((p?.a??0)*180/PI)+')"><path d="M0 -10 L8 9 0 6 -8 9Z" stroke="#276bbb" fill="white"/></g></svg>'
 const choices=$('eveningChoices');choices.replaceChildren()
 if(!p){
 for(const [key,items] of [['school',['先接老婆','先接孩子']],['weather',['晴夜','暴雨','暴雪']],['dinner',['直接回家','顺路取餐']]]){
 const row=document.createElement('div')
 items.forEach((label,i)=>{
 const b=document.createElement('button')
 b.textContent=label;b.setAttribute('aria-pressed',Number(plan[key])===i)
 b.onclick=()=>{plan[key]=key==='weather'?i:!!i;draw()}
 row.append(b)
 })
 choices.append(row)
 }
 }else choices.textContent='下一站 · '+pending.find(q=>q[3])[2]+'　已接 '+p.family+'/2 人　心情 '+p.joy
 const best=record.best[eveningKey(plan)]
 $('nightBrief').textContent=(p?nightClock(p.t):'18:00 出发')+(p?'　已行驶 '+(p.meters/1000).toFixed(1)+' km':' · '+specs[state.car].name)+'\n请在 '+nightClock(nightLimit(plan))+' 前回家。进入停靠点时减速至 20 km/h 以下。\n'+(plan.dinner?'取餐耗时 3 分钟，送到家加 240 金币。':'直接回家可以节省时间。')+'\n心情 ≥ 90 再奖 150 金币。\n基础奖励 '+nightPay(plan)+' 金币 · '+(best?'最佳 '+best+' 秒':'暂无成绩')
 $('nightStart').textContent=p?'继续驾驶':'出发接家人'
 }
 $('nightStart').onclick=()=>{modal.close();if(!p){nightPlan=plan;depart(-2,false)}}
 draw();modal.showModal();modal.scrollTop=0;engineSound()
}
function nightPay(plan){return [700,940,1050][plan.weather]}
function enterNight(p){
 Object.assign(p,{night:true,stage:2,family:0,meal:false,path:nightRoute(nightPlan),deadline:nightLimit(nightPlan)})
 alignDeparture(p,eveningHome)
 setNightLighting(true);nextNightStop(p)
 say('夜归接送 · 按 N 辅助转向，进站减速至 20 km/h 以下',6)
}
function nextNightStop(p){
 p.goal=p.path[0]
 for(const [id,obj] of Object.entries(nightRig.stops)){
 const dest=p.path.find(q=>q[3]===id)
 obj.visible=!!dest
 if(dest)obj.position.set(dest[0]+15,0,dest[1]+15)
 }
 marker.scale.setScalar(p.goal[3]?1:.62);marker.position.set(p.goal[0],0,p.goal[1])
 if(roadSign)marker.remove(roadSign)
 roadSign=decal(marker,p.goal[2]||'前方转弯','white',p.goal[3]?'#a55721':'#3551a6',0,7,0,13,3)
}
function nightHUD(p,n){
 const i=p.path.findIndex(q=>q[3]),stop=p.path[i]
 const d=Math.ceil(lengthOf([p.x,p.z],p.path.slice(0,i+1)))
 const turn=Math.abs(n.err)>2.6?'请掉头':Math.abs(n.err)>.47?n.err>0?'向右转':'向左转':'直行 '+Math.ceil(n.turn)+' m'
 $('dest').innerHTML='<b class="gold">'+nightClock(p.t)+'　剩余 '+Math.max(0,Math.ceil(p.deadline-p.t))+' s</b><br>'+stop[2]+'　'+d+' m<br><small>'+(d<60?'减速至 20 km/h 以下':turn)+'</small>'
}
function nightTick(p){
 if(p.hp<=0||p.t>p.deadline)return finishNight(p,false)
 // Accept a different street if the driver reaches the named stop directly.
 const target=p.path.findIndex(q=>q[3])
 if(target>0&&Math.hypot(p.x-p.path[target][0],p.z-p.path[target][1])<=16){
 p.path.splice(0,target);nextNightStop(p)
 }
 if(Math.hypot(p.x-p.goal[0],p.z-p.goal[1])>16){p.warned=false;return}
 const stop=p.goal[3]
 if(stop&&Math.abs(p.v)*3.6>20){
 if(!p.warned){p.warned=true;say('车速过快！请刹车或倒回光圈。',3)}
 return
 }
 p.warned=false
 p.path.shift()
 if(stop){
 p.v=p.sway=p.yaw=0;tone(840)
 if(stop==='home')return finishNight(p,true)
 if(stop==='meal'){p.meal=true;p.t+=24;if(p.t>p.deadline)return finishNight(p,false);say('晚餐已取到！趁热带回家。')}
 else{
 p.family++;if(stop==='child')p.child=true
 say(stop==='child'?'孩子　爸爸，今天我拿了小红花！':'老婆　今天辛苦啦，我们一起回家。')
 }
 }
 nextNightStop(p)
}
function finishNight(p,ok){
 if(p.settled)return
 p.settled=true
 const record=state.evening,v=current(),key=eveningKey(nightPlan)
 const stars=ok?1+Number(p.meal)+Number(p.joy>=90):0
 const pay=ok?nightPay(nightPlan)+(p.meal?240:0)+(p.joy>=90?150:0):0
 const summary=runResult(p)
 const net=p.coins+pay,xp=stars*40,parts=p.parts+stars*2
 if(ok){
 record.wins++;record.stars+=stars
 record.best[key]=Math.min(record.best[key]??Infinity,+p.t.toFixed(1))
 }
 v.damage=Math.max(v.damage,clamp(Math.round(100-p.hp),0,100));v.xp+=xp
 state.coins+=net;state.parts+=parts
 state.record.ledger.unshift({day:state.day,car:specs[state.car].name,expense:ok?'夜归接送':'夜归途中收集',net})
 state.record.ledger.splice(14);save();money()
 popup(ok?'一家人到家了！ '+ '★'.repeat(stars):p.hp<=0?'车辆损坏，救援已到':'错过回家时间',summary+nightClock(p.t)+'　接到家人 '+p.family+'/2　心情 '+p.joy+'\n'+(ok?'准时到家 +'+nightPay(nightPlan)+(p.meal?'　晚餐 +240':'')+(p.joy>=90?'　平稳驾驶 +150':''):'仅保留途中收集的物资')+'\n金币 +'+net+'　零件 +'+parts+'　经验 +'+xp+'\n早晨接送日期不变。',[['返回车库',clearTrip]])
 report25(p,net)
}

let nightRig
function makeNightRig(){
 const root=new T.Group(),beam=new T.SpotLight(0xd5eaff,175,60,.51,.72,1.18)
 root.add(beam,beam.target)
 const sky=canvasTex(1024,512,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h*.57)
 g.addColorStop(0,'#070d2d');g.addColorStop(.65,'#292b60');g.addColorStop(1,'#845284')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<300;i++){
 c.fillStyle=i%4?'#ffffff66':'#ffedca'
 c.fillRect(Math.random()*w,Math.random()*190,1.6,1.6)
 }
 })
 const windows=canvasTex(768,768,c=>{
 c.fillStyle='#060d24';c.fillRect(0,0,768,768)
 for(let x=0;x<768;x+=64)for(let y=0;y<768;y+=64){
 c.fillStyle=['#ffcd85','#ffae5c','#80bddd','#42618a','#162c51','#172345','#0f2341','#0f2341'][Math.floor(Math.random()*8)]
 c.fillRect(x+3,y+6,57,46)
 c.fillStyle='#15163155';c.fillRect(x+3,y+27,57,25);c.fillRect(x+29,y,3,64)
 }
 })
 windows.wrapT=T.RepeatWrapping
 const flare=canvasTex(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64)
 for(let [v,color] of [[0,'#ffffff'],[.09,'#fff2bd'],[.21,'#ffbf6999'],[.5,'#ff955233'],[1,'#ff8c3600']])g.addColorStop(v,color)
 c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const glow=new T.SpriteMaterial({map:flare,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const pool=new T.MeshBasicMaterial({map:flare,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.32})
 const fixtures=[]
 for(const tile of city.children.filter(o=>o.name==='tile')){
 const lamps=group(tile);fixtures.push(lamps)
 for(let i=0;i<4;i++){
 const side=group(lamps);side.rotation.y=i*PI/2
 for(const x of [-65,-13,39]){
 const light=put(side,new T.Sprite(glow),x,7.91,91)
 light.scale.set(6,6,1)
 const patch=mesh(side,cached(geos,'nightPool',()=>new T.PlaneGeometry(28,19)),pool,x,.038,94)
 patch.rotation.x=-PI/2;patch.castShadow=patch.receiveShadow=false
 }
 }
 }
 return {root,beam,sky,windows,fixtures,stops:nightStreets(root)}
}
function setNightLighting(enabled){
 nightRig??=makeNightRig()
 for(const snow of [true,false])canopy(snow).color.setHex(enabled?0x7280ad:0xffffff)
 const {root,sky,windows,fixtures}=nightRig
 const hemi=city.children.find(o=>o.isHemisphereLight),facade=mats.get('facade')
 for(const lights of fixtures)lights.visible=enabled
 hemi.color.setHex(enabled?0x829bff:0xeaf5ff)
 hemi.groundColor.setHex(enabled?0x956592:0xa1b2d4)
 hemi.intensity=enabled ? .68 : 1.42
 cityLight.color.setHex(enabled?0xbaceff:0xffefd4)
 facade.map=enabled?windows:streetMap
 facade.emissiveMap=enabled?windows:null
 facade.emissive.setHex(enabled?0xffffff:0)
 facade.emissiveIntensity=.82;facade.needsUpdate=true
 if(!enabled){city.remove(root);return}
 city.add(root);city.background=sky
 city.fog=new T.Fog(0x493960,23,trip.kind===0?190:125)
}
function nightLights(p){
 for(const person of [nightRig.stops.child,nightRig.stops.wife]){
 person.getObjectByName('wave').rotation.z=-.7+.28*Math.sin(6*p.t)
 }
 const {beam}=nightRig,s=Math.sin(p.a),c=Math.cos(p.a)
 beam.position.set(p.x+s*2.5,p.y+1.06,p.z-c*2.5)
 beam.target.position.set(p.x+s*16,0,p.z-c*16)
 cityLight.intensity=p.weather===1&&p.t%19>12&&p.t%19<12.37?1.6:.46
}

function nightStreets(root){
 const stops={}
 for(const id of ['child','wife','meal','home']){
 const a=stops[id]=group(root)
 a.rotation.y=-3*PI/4
 if(id==='child'||id==='wife'){
 const child=id==='child',coat=solid(child?0xffb43d:0xff6c86),skin=solid(0xffd3a3)
 const body=group(a)
 if(child)body.scale.setScalar(.79)
 for(const x of [-.13,.13]){
 box(body,0x24334b,x,.38,0,.21,.63,.21,.075)
 box(body,solid(0xdde6fe),x,.108,.06,.24,.16,.36,.06)
 }
 box(body,coat,0,.99,0,.58,.74,.4,.14)
 box(body,skin,0,1.61,0,.58,.55,.54,.19)
 box(body,0x231633,0,1.84,-.03,.64,.28,.6,.13)
 box(body,0x231633,0,child?1.7:1.5,-.2,.64,child ? .35 : .82,.29,.12)
 for(const x of [-.115,.115])cyl(body,trim,x,1.61,.272,.035,.02,'z',12)
 box(body,coat,-.34,1,0,.16,.56,.22,.065)
 const arm=group(body,.32,1.24,0);arm.name='wave'
 box(arm,coat,0,.24,0,.17,.5,.2,.06)
 box(arm,skin,0,.55,0,.17,.19,.18,.065)
 if(child){
 box(body,0x1747ad,0,1,-.2,.73,.6,.34,.1)
 for(const x of [-.2,.2])box(body,0x1747ad,x,1.06,.2,.077,.51,.04)
 }
 decal(a,child?'爸爸！这边！':'下班啦！','white','#ac5379',0,2.65,0,4.2,.94)
 }else{
 const meal=id==='meal',k=meal?0xb74625:0x375f74
 box(a,k,0,1.5,0,5,3,2.9)
 box(a,solid(0xffd492),0,1.68,1.46,4.5,1.59,.04)
 for(const x of [-1.3,0,1.3])box(a,k,x,1.68,1.51,.072,1.6,.1)
 box(a,k,0,1,1.69,5.2,.15,.6)
 for(let i=-5;i<=5;i++)box(a,i%2?k:solid(0xffe4bb),i*.5,2.68,1.68,.5,.28,1).rotation.x=.21
 decal(a,meal?'小 满 厨 房':'欢 迎 回 家','white',meal?'#b43d27':'#2b6797',0,3.38,1.5,5,1.13)
 }
 }
 return stops
}
