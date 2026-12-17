'use strict'
// The first two bays each retain one independently upgraded reserve car.
const originals=specs.slice(0,2),originalModels=display.slice(0,2),cityModels=[]
const cityCars=[
 {...arcadeSpecs[0],name:'赤焰 RS',badge:'R S',plate:'苏A·RS060',info:'街道跑车 · 日落橙',color:0xff5315,w:1.01,l:2.28,h:1.32,belt:.91,front:1.06,top:.28,end:-.84,back:-1.98,stats:[5,4,2],driveScale:1.17,price:900},
 {...arcadeSpecs[1],name:'荒野 X4',badge:'X 4',plate:'苏A·X4060',info:'越野旅行车 · 苔原绿',color:0x668647,w:1.04,l:2.26,h:1.91,belt:1.18,wheel:.433,axle:1.42,front:1.19,top:.87,end:-2,back:-2.13,stats:[3,5,5],price:1600}
]
function customTrim(p,i,s){
 const {w,l,h,belt:b}=s
 box(p,trim,0,b-.28,l,1.78,.39,.1,.045)
 for(let side of [-1,1]){
 if(i){
 cyl(p,led,side*.68,b-.26,l+.066,.132,.044,'z')
 ring(p,chrome,side*.68,b-.26,l+.082,.155,.025)
 box(p,trim,side*.79,h+.069,-.56,.084,.125,2.68,.03)
 for(let z of [-1.42,1.42])box(p,trim,side*w,.78,z,.14,.193,1.07,.052)
 box(p,trim,side*w,.285,0,.25,.102,1.91)
 }else{
 for(let j=0;j<3;j++)box(p,led,side*(.56+j*.107),b-.249,l+.055,.046,.172,.022).rotation.z=side*-.42
 box(p,trim,side*w,.53,-.75,.081,.28,.42,.03).rotation.x=.45
 box(p,trim,side*.63,b,-l+.19,.074,.19,.14)
 }
 }
 if(i){
 for(let j=-3;j<=3;j++)box(p,chrome,j*.128,b-.27,l+.055,.039,.24,.02)
 for(let z of [-1.74,-1.22,.54])box(p,trim,0,h+.12,z,1.71,.075,.08)
 box(p,0xe59324,0,h+.255,-1.32,1.45,.27,.75,.07)
 for(let x of [-.44,.44])box(p,trim,x,h+.26,-1.32,.094,.28,.77)
 }else{
 box(p,trim,0,b+.1,-l+.16,1.93,.065,.29,.03)
 box(p,red,0,b-.19,-l-.063,1.68,.023,.014)
 box(p,trim,0,.293,l,2.04,.06,.29)
 }
}
function refreshFleet(){
 cityCars.forEach((car,i)=>{
 if(i===0&&book25().slot>=0){install25(book25().slot);return}
 const active=state.city.active[i]
 specs[i]=active?car:originals[i]
 const model=active?(cityModels[i]??=vehicle(i)):originalModels[i]
 if(display[i]===model)return
 roofScene.remove(display[i]);display[i]=model;roofScene.add(model)
 model.position.x=(i-1)*spacing;model.rotation.y=-.67
 })
}
function swapCityCar(i){
 const data=state.city,car=cityCars[i]
 if(!data.spares[i]){
 if(state.coins<car.price)return
 state.coins-=car.price
 data.spares[i]=makeVehicle()
 state.record.ledger.unshift({day:state.day,car:car.name,expense:'购车',net:-car.price})
 state.record.ledger.splice(14)
 }
 if(!i&&book25().slot>=0)switch25(-1)
 const old=state.vehicles[i]
 state.vehicles[i]=data.spares[i];data.spares[i]=old;data.active[i]=!data.active[i]
 modal.close();select(i)
}
const sites=[
 [-400,400,'中华门'],[0,0,'东水关'],[400,-600,'月牙湖'],
 [0,-800,'西安门'],[-400,0,'夫子庙'],[-800,-200,'朝天宫']
]
const jobs=[
 {name:'环城冲刺',route:[0,1,2],limit:110,bonus:420,desc:'从中华门经东水关到月牙湖，限时 110 秒。'},
 {name:'精密运输',route:[4,3],bonus:360,desc:'从夫子庙送瓷器到西安门，途中损失耐久不能超过 8 点。'},
 {name:'日落杯',route:[5,4,3,0,5],limit:240,bonus:900,desc:'朝天宫出发，经夫子庙、西安门和中华门，240 秒内返回朝天宫。'}
]
let roamPlan={site:0,job:-1}
function enterRoam(p){
 Object.assign(p,{stage:2,path:[],roam:true,found:new Set(state.city.visited),best:state.city.best.slice(),wins:0,xp:0})
 planRoam(p,roamPlan)
 say('城市漫游 · 按 M 或点小地图换目的地，暂停可结算回库',6)
}
function planRoam(p,plan){
 p.job=plan.job;p.step=0
 aimFor(p,p.job<0?plan.site:jobs[p.job].route[0])
}
function aimFor(p,i){
 p.site=i;p.goal=sites[i]
 marker.scale.setScalar(1);marker.position.set(p.goal[0],0,p.goal[1])
 if(roadSign)marker.remove(roadSign)
 roadSign=decal(marker,p.goal[2],'white','#0878ad',0,7,0,13,3)
}
function roamStatus(p){
 const j=jobs[p.job]
 if(!j)return '城市漫游 · M 地图'
 if(!p.step)return j.name+' · 起点'
 return j.name+' '+(j.limit?Math.max(0,Math.ceil(p.start+j.limit-p.t))+' s':'耐久损失 '+Math.ceil(p.loss)+'/8')
}
function roamTick(p){

 if(p.hp<=0)return settleRoam(p)
 const j=jobs[p.job]
 if(j&&p.step){
 p.loss+=Math.max(0,p.lastHP-p.hp);p.lastHP=p.hp
 if(j.limit?p.t-p.start>j.limit:p.loss>8){
 p.job=-1;say('挑战未完成 · M 地图可重新挑战');tone(210);return
 }
 }
 sites.forEach(([x,z,name],i)=>{
 if(Math.hypot(p.x-x,p.z-z)>17)return
 let msg=''
 if(!p.found.has(i)){
 p.found.add(i);p.coins+=150;p.parts+=2;p.xp+=25
 msg='发现 '+name+'　+150 金币'
 if(p.found.size===sites.length){p.coins+=500;msg+='　全城打卡 +500'}
 }
 if(i===p.site){
 if(j){
 if(!p.step){p.start=p.t;p.loss=0;p.lastHP=p.hp}
 p.step++
 if(p.step===j.route.length){
 const time=+(p.t-p.start).toFixed(1)
 p.best[p.job]=Math.min(p.best[p.job]??Infinity,time)
 p.coins+=j.bonus;p.parts+=4;p.xp+=60;p.wins++;p.job=-1
 msg=j.name+' 完成！'+time+' 秒　+'+j.bonus+' 金币'
 }else{
 aimFor(p,j.route[p.step])
 msg+=(msg?' · ':'')+(p.step===1?'挑战开始':'通过检查点')+' → '+p.goal[2]
 }
 }
 if(p.job<0){
 const next=sites.findIndex((_,n)=>!p.found.has(n))
 aimFor(p,next<0?(i+1)%sites.length:next)
 if(!msg)msg='已抵达 '+name+' · 下一站 '+p.goal[2]
 }
 }
 if(msg){say(msg);tone(835)}
 })
}
function settleRoam(p){
 if(p.settled)return
 p.settled=true
 const summary=runResult(p)
 const v=current(),count=p.found.size-state.city.visited.length
 state.city.visited=[...p.found];state.city.best=p.best
 state.coins+=p.coins;state.parts+=p.parts;v.xp+=p.xp
 v.damage=Math.max(v.damage,clamp(Math.round(100-p.hp),0,100))
 state.record.ledger.unshift({day:state.day,car:specs[state.car].name,expense:'城市漫游',net:p.coins})
 state.record.ledger.splice(14);save();money()
 popup(p.hp<=0?'救援车已到达':'城市漫游结算',summary+'本次发现 '+count+' 处地标　累计 '+p.found.size+'/6\n完成挑战 '+p.wins+' 次　行驶 '+(p.meters/1000).toFixed(2)+' km\n金币 +'+p.coins+'　零件 +'+p.parts+'　经验 +'+p.xp+'\n车辆耐久 '+(100-v.damage)+'%　接送日期不变',[['返回车库',clearTrip]])
 report25(p,p.coins)
}

function cityMap(){
 const p=trip,data=state.city,found=p?.found??new Set(data.visited)
 let idx=p?.site??Math.max(0,sites.findIndex((_,i)=>!found.has(i))),job=p?.job??-1
 keys={};modal.className='atlas itinerary'
 modal.innerHTML='<div class="shophead"><h2>城市漫游</h2><b>已发现 '+found.size+' / 6　·　'+state.coins+' 金币</b><button class="close" aria-label="关闭">×</button></div>'+
 '<div class="atlasGrid"><div><div id="atlasMap"></div><p>▲ 当前位置　<span>✓ 已发现</span>　点击地标导航</p></div>'+
 '<div><h3>城市挑战</h3><div id="contracts"></div><p id="brief"></p><div id="launch"></div></div></div>'+
 (p?'<button id="returnCity">结束漫游 · 结算回库</button>':'<div id="reserve"></div>')
 modal.querySelector('.close').onclick=()=>modal.close()
 if(p)$('returnCity').onclick=()=>{modal.close();settleRoam(p)}
 else cityCars.forEach((s,i)=>{
 const b=document.createElement('button'),owned=data.spares[i]
 b.disabled=!owned&&state.coins<s.price
 b.innerHTML='<b>'+s.name+'</b>　'+s.info+'<strong>'+(owned?'换上 '+(data.active[i]?originals[i].name:s.name):s.price+' 金币购买')+'</strong>'
 b.onclick=()=>swapCityCar(i);$('reserve').append(b)
 })
 const x=p?.x??eveningHome[0]+3,z=p?.z??eveningHome[1]
 function redraw(){
 const j=jobs[job],step=p&&job===p.job&&j?p.step:0
 const route=j?j.route.slice(step):[idx]
 const pins=sites.map((p,i)=>{
 const [a,b]=districtPoint(p)
 return '<button style="left:'+a/3.3+'%;top:'+b/3.3+'%" class="'+(route.includes(i)?'on':'')+'">'+(found.has(i)?'✓ ':'')+p[2]+'</button>'
 }).join('')
 const line=[[x,z]]
 for(const i of route){
 const [a,b]=line.at(-1)
 const nav=guidance({x:a,z:b,a:0,goal:sites[i]})
 line.push([nav.x,nav.z],sites[i])
 }
 $('atlasMap').innerHTML='<svg viewBox="0 0 330 330">'+districtMap('roam')+'<polyline points="'+districtLine(line)+'" fill="none" stroke="#48eff5" stroke-width="4" stroke-linejoin="round"/><path transform="translate('+districtPoint([x,z])+') rotate('+((p?.a??0)*180/PI)+')" d="M0 -10L8 8L0 5L-8 8Z" fill="white" stroke="#0c5ca2" stroke-width="2"/></svg>'+pins
 $('atlasMap').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{idx=i;job=-1;redraw()})
 $('contracts').replaceChildren()
 jobs.forEach((v,i)=>{
 const b=document.createElement('button'),best=(p?.best??data.best)[i]
 b.className=i===job?'on':''
 b.innerHTML='<b>'+v.name+'</b><small>'+(best?'最佳 '+best+' 秒':'未完成')+'</small><strong>+'+v.bonus+' 金币</strong>'
 b.onclick=()=>{job=i;redraw()};$('contracts').append(b)
 })
 const same=p&&p.job===job&&(j||p.site===idx)
 $('brief').textContent=(j?j.desc+' 抵达起点后开始。':'首次发现每处地标可得 150 金币、2 零件和 25 XP。集齐额外奖励 500 金币。')+(p&&p.job>=0&&!same?' 更改导航将退出当前挑战。':'')
 $('launch').innerHTML='<small>'+specs[state.car].name+' · '+(p?'已收集 '+p.coins+' 金币':'漫游不推进日期')+'</small><button class="primary">'+(same?'继续驾驶':(j?'挑战':'导航')+' → '+sites[route[0]][2])+'</button>'
 $('launch').lastChild.onclick=()=>{
 modal.close()
 if(same)return
 roamPlan={site:idx,job}
 if(!p)depart(-1,false)
 else{planRoam(p,roamPlan);say('导航已更新 · '+p.goal[2])}
 }
 }
 redraw();modal.showModal();modal.scrollTop=0;engineSound()
}


let cityParks
const parkAt=pos=>sites.some(([x,z])=>pos.x===x+100&&pos.z===z-100)
function buildParks(){
 const root=new T.Group()
 sites.forEach(([x,z,name],i)=>{
 const g=group(root,x,0,z)
 box(g,streetSurface,100,-.17,-100,200,.3,200)
 box(g,0x648357,100,.015,-100,176,.18,176)
 box(g,0xd6d5c6,57,.08,-57,89,.15,89)
 for(let n=16;n<=184;n+=8){
 for(const edge of [6,194]){
 box(g,0xffffff,n,.01,-edge,4,.02,.16);box(g,0xffffff,edge,.01,-n,.16,.02,4)
 }
 if(n>99){
 for(const [a,b] of [[n,-18],[18,-n],[n,-178],[178,-n]]){
 cyl(g,0x785941,a,2,b,.4,4)
 cyl(g,0x197966,a,5,b,2.6,4,'y',8)
 }
 }
 }
 function hall(x,z,y,w,roof){
 const h=group(g,x,y,z)
 box(h,0xf1ddbf,0,4,0,w,8,14)
 for(let j=-w/2+2;j<w/2;j+=4){
 box(h,0x492e26,j,3.7,7.1,3.6,6,.35)
 cyl(h,0x93291c,j,4,9,.47,8)
 cyl(h,0xdd3827,j,6.4,10,.6,1.5)
 }
 for(const side of [-1,1]){
 box(h,roof,0,10,side*5,w+6,.8,12).rotation.x=side*.33
 for(let k=-3;k<=3;k++)box(h,roof,side*(w/2+3+k),8.2+(k+3)**2*.055,10,1.3,.7,2)
 }
 box(h,roof,0,12,0,w+8,.8,.9)
 }
 if(i===1||i===2){
 box(g,0x34849a,100,.19,-109,160,.08,i===1?42:123)
 for(let k=0;k<30;k++)box(g,0x7ac3c4,26+k*17%142,.26,-95-k*13%30,4,.03,.27)
 for(let k=0;k<9;k++)box(g,0xd8d4bd,56,3-(k-4)**2*.15,-109+(k-4)*6,10,1,6.2)
 }
 if(i===0||i===1||i===3){
 for(const [depth,width] of (i===0?[[54,120],[102,95],[150,76]]:[[i===1?72:63,116]])){
 const a=group(g,81,0,-depth)
 for(const side of [-1,1])box(a,0x686866,side*(width/4+3),6,0,width/2-6,12,14)
 box(a,0x777671,0,11,0,width,5,14)
 for(let j=0;j<width;j+=3)box(a,0x56575a,j-width/2,14,6,1.9,1.8,2)
 for(let k=-5;k<=5;k++)box(a,0xb0aa91,6*Math.sin(k*.29),3+6*Math.cos(k*.29),7.3,1.85,1.2,.6).rotation.z=-k*.29
 }
 if(i===0)hall(81,-54,13,33,0x293642)
 }else{
 hall(67,-66,0,i===2?16:48,i===5?0xd39234:0x344654)
 if(i!==2)hall(67,-114,0,65,i===5?0xd39234:0x344654)
 }
 const sign=group(g,26,0,-26);sign.rotation.y=-PI/4
 for(let side of [-1,1])box(sign,0x812e22,side*7,3.5,0,.8,7,1)
 box(sign,0x612e24,0,6,0,17,2.9,1.2)
 box(sign,0x253746,0,7.6,0,19,.65,3)
 decal(sign,name,'#ffe3a1',null,0,6,.65,9,2.4)
 batch(g)
 })
 return root
}
