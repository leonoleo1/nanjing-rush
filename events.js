'use strict'
// Events are authored in street coordinates. Positive offsets point right and down the route.
const eventTypes={
 works:['道路施工','从路障缺口穿过',0xff9c27],
 speed:['学校慢行区','以 35 km/h 以内通过黄线',0xffce41],
 service:['流动维修站','驶过绿色标记，修复 25% 耐久',0x41ffac],
 cargo:['快递散落','捡起至少两箱补给',0xffbc24],
 express:['快速通道','穿过蓝门，获得 5 秒加速',0x40dcff],
 merge:['车辆并线','注意斜切进来的车',0xff923f],
 spill:['路面漏油','绕开油污，避免打滑',0xffa145],
 ice:['路面结冰','从冰面旁通过，避免打滑',0xa6efff],
 water:['下穿道积水','避开积水或使用涉水套件',0x56caff],
 wind:['突发横风','预留方向修正空间',0xffb255],
 fog:['雾中追尾','绕开连环事故',0xff954b],
 beast:['怪兽拦路','避开怪兽或使用装备',0xf296ff],
 horde:['尸群出没','在尸群合围前通过',0xbaff86]
}
const eventUI=document.createElement('div')
eventUI.id='incident';eventUI.hidden=true;$('hud').append(eventUI)
function closeEvent(p){
 if(p.incident)city.remove(p.incident.root)
 p.incident=null;eventUI.hidden=true
}
function drawEvent(p){
 if(p.storyEvents.length)return p.storyEvents.shift()
 if(!p.deck.length){
 const special=['merge','water','ice','wind','beast','horde','fog'][p.kind]
 p.deck=['works','speed','service','cargo','express','merge','spill'].filter(k=>k!==special)
 for(let i=p.deck.length-1;i;i--){
 let j=Math.floor(Math.random()*(i+1));[p.deck[i],p.deck[j]]=[p.deck[j],p.deck[i]]
 }
 p.deck.splice(1,0,special);p.deck.splice(5,0,special)
 if(p.lastEvent===p.deck[0])[p.deck[0],p.deck[2]]=[p.deck[2],p.deck[0]]
 }
 return p.deck.shift()
}
function beginEvent(p,type){
 let heading=Math.round(p.a/(PI/2))*PI/2
 const dx=Math.sin(heading),dz=-Math.cos(heading),vertical=Math.abs(dz)>.5
 const x=vertical?near(p.x):p.x+dx*107,z=vertical?p.z+dz*107:near(p.z)
 const root=group(city,x,0,z);root.rotation.y=-heading
 const e=p.incident={type,x,z,dx,dz,root,start:p.t,hit:p.hit,objects:[],offset:Math.random()<.5?3:-3,wind:Math.random()<.5?1:-1}
 p.lastEvent=type
 const [label,,tint]=eventTypes[type],k=solid(tint)
 function actor(side,forward,id,speed=0){
 let o=spawn(x-dz*side+dx*forward,z+dx*side+dz*forward,id,heading,speed)
 e.objects.push(o);return o
 }
 for(let side of [-1,1]){
 box(root,trim,side*10,.86,0,.11,1.72,.11)
 box(root,k,side*10,1.65,0,.25,.49,.25)
 decal(root,label,'white','#243247',side*10,2.5,0,5.6,1.25)
 }
 if(type==='works'){
 e.offset*=1.55
 for(let j=-10;j<=10;j+=2.5)if(Math.abs(j-e.offset)>3.6)actor(j,0,5)
 for(let j=0;j<5;j++){
 let side=-Math.sign(e.offset)*(9-j*1.75),f=4+j*3
 cyl(root,0xff6828,side,.29,f,.24,.58)
 cyl(root,0xfff1de,side,.41,f,.251,.12)
 }
 }else if(type==='speed'){
 for(let i=0;i<5;i++)box(root,k,0,.036,i*2.55,21,.021,.32)
 for(let s of [-1,1]){
 cyl(root,red,8*s,2.9,11,1,.13,'z');cyl(root,led,8*s,2.9,11,.83,.15,'z')
 decal(root,'35','#172136',null,s*8,2.91,11.09,2.18,1.3)
 }
 }else if(type==='service'||type==='express'){
 const m=e.offset=Math.random()<.5?3:8
 for(let s of [-1,1])box(root,k,m+s*3,2.05,0,.16,4.1,.18)
 box(root,k,m,4.1,0,6.16,.17,.18)
 box(root,k,m,.04,0,6,.02,.47)
 decal(root,type==='service'?'＋ 维修':'极速通道','#fff','#126478',m,4.7,0,5.8,1.15)
 if(type==='service'){
 box(root,k,m,.04,4,1,.02,4);box(root,k,m,.04,4,4,.02,1)
 }
 }else if(type==='cargo'){
 for(let i=-2;i<=2;i++)actor(Math.sin(i)*e.offset,i*11,8)
 }else if(type==='merge'){
 let o=actor(Math.sign(e.offset)*8,-27,Math.floor(rand(5)),7)
 o.merge=true
 }else if(type==='fog'){
 for(let i=0;i<4;i++)actor(e.offset+i-2,i*6,i).obj.rotation.y+=i*.38
 }else if(type==='beast'||type==='horde'){
 for(let i=-1;i<=1;i++)actor(i*7,i*3,type==='beast'?6:7)
 if(type==='horde')for(let i=-2;i<3;i++)actor(i*4,14,7)
 if(p.heat&&type==='horde')for(let i=-2;i<=2;i++)actor(i*4,22,7)
 if(p.heat&&type==='beast'){
 let giant=e.objects[1];giant.giant=1+p.heat*.68;giant.obj.scale.setScalar(1.93*giant.giant)
 }
 }else if(type==='wind'){
 for(let i=0;i<6;i++)decal(root,e.wind>0?'→ → →':'← ← ←','#ffe191',null,0,.09,15-i*6,12,3,true)
 }else{
 const surface=type==='water'?0x318aba:type==='ice'?0xc6efff:0x18203a
 for(let i=-2;i<=2;i++){
 let a=cyl(root,paint(surface,.32),e.offset+Math.sin(i)*.54,.036,i*3,4,.016)
 a.scale.z=6
 if(type!=='spill')a.scale.x+=p.heat
 }
 }
}
function eventHUD(p){
 const e=p.incident
 eventUI.hidden=!e
 if(!e)return
 let [name,detail,color]=eventTypes[e.type]
 let meters=Math.max(0,Math.ceil(e.distance))
 if(e.type==='wind')detail=e.wind>0?'向右吹，注意修正方向':'向左吹，注意修正方向'
 eventUI.style.setProperty('--alert','#'+color.toString(16).padStart(6,'0'))
 eventUI.innerHTML='<b>'+name+'　'+(meters?meters+' m':'通过中')+'</b><span>'+detail+'</span>'
}
function tickEvents(p,dt){
 if(!p.incident){
 if(p.t<p.event||p.v<4)return
 const nav=guidance(p)
 if(nav.turn<150||Math.abs(nav.err)>.42)return
 beginEvent(p,drawEvent(p))
 }
 const e=p.incident,kind=e.type
 const side=(p.x-e.x)*-e.dz+(p.z-e.z)*e.dx
 const left=e.distance=(e.x-p.x)*e.dx+(e.z-p.z)*e.dz
 if(p.t-e.start>33||left>158||Math.abs(side)>20){
 closeEvent(p);p.event=p.t+5;return
 }
 if(kind==='merge'){
 let car=e.objects[0]
 if(car&&!car.fly&&car.ice<=p.t){
 let u=clamp((p.t-e.start-1)/3,0,1)
 let offset=8*Math.sign(e.offset)*u*u*(3-2*u)
 car.x=e.x+e.dx*((p.t-e.start)*7-27)-e.dz*(8*Math.sign(e.offset)-offset)
 car.z=e.z+e.dz*((p.t-e.start)*7-27)+e.dx*(8*Math.sign(e.offset)-offset)
 car.obj.rotation.y=PI-car.a+Math.sign(e.offset)*.43*Math.sin(u*PI)
 }
 }
 if(kind==='wind'&&Math.abs(left)<18&&p.y<1){
 const shift=e.wind*dt*(3.3+p.heat*.5-p.mods[3]*.6)
 p.x-=e.dz*shift;p.z+=e.dx*shift
 }
 if(['water','ice','spill'].includes(kind)&&Math.abs(left)<11&&Math.abs(side-e.offset)<(kind==='spill'?4:4+p.heat)&&p.y<1&&p.shield<p.t&&!e.touched){
 if(kind==='water'&&(p.mods[4]||p.evo&&state.car===0))e.protected=true
 else{
 e.touched=true
 if(kind==='water')p.v*=[.68,.54,.85][state.car]
 else{p.slick=p.t+2.3;p.travel+=Math.sign(e.offset)*.23}
 say(kind==='water'?'积水阻力增大':'轮胎打滑，轻打方向',1.7)
 }
 }
 if(left<=0&&e.passed===undefined){
 e.passed=Math.abs(side-e.offset)<3.14
 e.slow=Math.abs(p.v)*3.6<=35.01
 }
 if(left>-(kind==='cargo'?28:kind==='merge'?36:kind==='horde'?21:13))return
 let ok=p.hit===e.hit,message='平稳通过'
 if(kind==='speed'){ok=e.slow;message='礼让慢行';if(ok)p.joy=Math.min(100,p.joy+8)}
 if(kind==='works')ok=e.passed||ok
 if(kind==='service'||kind==='express'){
 ok=e.passed
 if(ok&&kind==='service'){p.hp=Math.min(100,p.hp+25);message='维修完成'}
 if(ok&&kind==='express'){p.boost=p.t+5;message='加速 5 秒'}
 }
 if(kind==='cargo')ok=e.objects.filter(o=>o.collected).length>=2
 if(e.touched)ok=false
 if(ok){p.completed++;p.coins+=40;tone(830);say(message+'　+40 金币',2)}
 else if(kind==='speed')say('错过慢行奖励，下次提前刹车',2)
 closeEvent(p)
 p.event=p.t+7+Math.random()*7
}
