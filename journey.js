'use strict'
// Each leg follows streets on the same 200 m grid as the physical intersections.
const routes=[
 {name:'主路直达',desc:'转弯少，早高峰车流密集',tag:'直达',path:[]},
 {name:'分流绕行',desc:'避开直达路线，主干道提速',tag:'快速',path:[]},
 {name:'街巷穿行',desc:'多弯窄街，补给丰富，适合小车',tag:'灵活',path:[]}
]
const stories=[
 ['全城赶早','科巷早市开张，临时摊位挤占了车道。','前方施工围挡刚搬上路，注意找缺口。','散落的包裹拖慢了早高峰，配送车正陆续并线。','道路恢复通行，今天早餐还热着。','works','cargo','merge'],
 ['潮水越过堤岸','秦淮河面水位上涨，低洼路段开始积水。','雨势增强，前方下穿道进水了。','河水倒灌，积水区扩大。涉水套件能保持车速。','排涝车已赶到，水位正在回落。','water','water','works'],
 ['一夜冰封','新雪盖住车辙，清雪车刚刚出库。','雪又大了，桥面出现暗冰。','融雪剂还没送到，阴面路口再次结冰。','云层散开了，孩子发来一张雪人照片。','ice','ice','service'],
 ['风眼过境','台风外围抵达，广告牌开始晃动。','横风正在增强，前方注意稳住方向。','大风吹倒了围挡，第二轮阵风即将到来。','风眼经过，街道安静下来。','wind','works','wind'],
 ['楼群里的脚印','秦淮河面雷达出现异常，远处传来震动。','目击报告确认，巨兽正沿街区移动！','巨兽追上来了，前方还有同伴拦路。','巨兽掉头奔向东水关，警报解除。','beast','beast','works'],
 ['失联的街区','夫子庙附近几个路口突然失联，别在路口久留。','第一批僵尸已经涌上街道。','隔离线被冲破，注意两侧合围的尸群。','最后一辆疏散车已离开街区。','horde','horde','service'],
 ['白雾之城','能见度下降，导航收到多起事故报告。','雾更浓了，前方有连环追尾。','起雾路段继续延伸，留意油污和停驶车辆。','河风吹散大雾，终于看清了天际线。','fog','spill','fog']
]
const errands=[
 [['早餐铺','爸，想带两个牛肉锅贴和同桌分享。','好香！我给你也留了一个。'],['文具店','爸，今天美术课还缺一盒彩笔。','太好了，今天就画咱家的车！'],['打印店','爸爸，能帮我印一下运动会报名表吗？','我报名接力赛啦！']],
 [['咖啡店','早会前想顺路买杯咖啡。','这杯拿铁正好提神，谢谢。'],['花店','同事今天退休，想给她带束花。','这束向日葵她一定喜欢。'],['快递点','开会要用的样品到了，能顺路取一下吗？','样品拿到了，今天可以放心开会了。']]
]
const startPoint=stage=>stage?stops[0]:eveningHome
const requestFor=stage=>errands[stage][(state.day-1+stage*2)%3]
function itinerary(stage,index,accept){
 let list=routes[index].path[stage].map(([x,z],i,path)=>[x,z,roadBetween([x,z],path[i+1]||stops[stage])])
 if(accept){
 const [x,z]=startPoint(stage),[gx,gz]=list[0]||stops[stage]
 list.unshift([x+100*Math.sign(gx-x),z+100*Math.sign(gz-z),requestFor(stage)[0],true])
 }
 list.push(stops[stage])
 return list
}
function lengthOf(origin,list){
 let total=0
 for(let q of list){total+=Math.abs(q[0]-origin[0])+Math.abs(q[1]-origin[1]);origin=q}
 return total
}
function mapSVG(stage,index,accept){
 const point=districtPoint,lines=districtLine
 const path=itinerary(stage,index,accept),from=startPoint(stage)
 let svg='<svg viewBox="0 0 330 330" role="img" aria-label="秦淮接送路线图">'+districtMap()
 for(const i of [0,1,2,index])svg+='<polyline fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="'+(i===index?'#ffcc33':'#80a2bb')+'" stroke-width="'+(i===index?5:2)+'" points="'+lines([from,...itinerary(stage,i,false)])+'"/>'
 for(let [q,label] of [[from,'出发'],[path.at(-1),stage?'公司':'学校'],...(accept?[[path[0],path[0][2]]]:[])]){
 let [x,y]=point(q),tx=x>260?x-62:x+10
 svg+='<circle cx="'+x+'" cy="'+y+'" r="6" stroke="#142336" stroke-width="3" fill="white"/><rect x="'+tx+'" y="'+(y-(q[3]===true?31:10))+'" width="51" height="20" rx="5" fill="#0c1826"/><text x="'+(tx+25)+'" y="'+(y+(q[3]===true?-17:4))+'" text-anchor="middle" fill="white" font-size="12">'+label+'</text>'
 }
 if(trip&&trip.stage===stage&&trip.path.length&&trip.route===index){
 const [x,y]=point([trip.x,trip.z])
 svg+='<polyline fill="none" stroke="#42f4ed" stroke-width="4" stroke-linejoin="round" points="'+lines([[trip.x,trip.z],[guidance(trip).x,guidance(trip).z],...trip.path])+'"/>'
 svg+='<circle cx="'+x+'" cy="'+y+'" r="7" fill="#26e1ff" stroke="white" stroke-width="2"/>'
 }
 return svg+'</svg>'
}
function planLeg(stage=0){
 let index=stage?trip.route:(state.lastRoute??0),accept=false
 const d=stories[dayType()],req=requestFor(stage)
 modal.className='planner'
 modal.innerHTML='<div class="shophead"><h2>'+(startPoint(stage)[2]+' → '+stops[stage][2])+'</h2><b>'+(stage?clockTime():'07:00')+' 出发</b></div><p>第 '+state.day+' 天 · '+d[0]+'　'+d[stage?3:1]+'</p><div class="planGrid"><div id="routeMap"></div><div id="options"></div></div><button id="favor"></button><div class="actions">'+(!stage?'<button class="secondary" id="backHome">返回车库</button>':'')+'<button class="primary" id="confirmTrip"></button></div>'
 const render=()=>{
 $('routeMap').innerHTML=mapSVG(stage,index,accept)
 $('options').replaceChildren()
 routes.forEach((route,i)=>{
 const b=document.createElement('button')
 b.setAttribute('aria-pressed',index===i)
 b.innerHTML='<b>'+route.name+'</b><strong>'+(lengthOf(startPoint(stage),itinerary(stage,i,false))/1000).toFixed(1)+' km</strong><small>'+streetList(startPoint(stage),[...route.path[stage],stops[stage]])+" · "+route.desc+'</small>'
 b.onclick=()=>{index=i;render()};$('options').append(b)
 })
 $('favor').setAttribute('aria-pressed',accept)
 $('favor').innerHTML='<b>'+(accept?'✓ 已答应':'＋ 顺路停靠')+' · '+req[0]+'</b><small>'+(stage?'老婆':'孩子')+'　'+req[1]+'</small><small>用时 2 分钟　送达奖励 120 金币、2 零件</small>'
 $('confirmTrip').textContent=stage?'去公司 · 08:00 前到达':'去学校 · 07:30 前到达'
 }
 $('favor').onclick=()=>{accept=!accept;render()}
 if(!stage)$('backHome').onclick=()=>modal.close()
 $('confirmTrip').onclick=()=>{
 modal.close();state.lastRoute=index;save()
 if(!stage){depart(index,accept);return}
 else{startLeg(trip,index,accept);setGoal()}
 say(stage?d[3]:d[1],5)
 }
 render();modal.showModal();modal.scrollTop=0;engineSound()
}
function startLeg(p,index,accept){
 const stage=p.stage
 p.routes.push(index);p.route=index;p.path=itinerary(stage,index,accept);p.legLength=lengthOf(startPoint(stage),p.path)
 alignDeparture(p,startPoint(stage))
 p.request=accept;p.picked=false;p.newsStep=0;p.storyEvents=[];p.heat=stage

 p.tripNotes??=[]
 if(stage)p.storyEvents.push(stories[p.kind][6])
}
function nextPoint(p){
 const q=p.goal
 if(q[3]){
 p.t+=16;p.v=0;p.picked=true;p.joy=Math.min(100,p.joy+8)
 say((p.stage?'老婆　':'孩子　')+requestFor(p.stage)[2]+'　+2 分钟',4)
 }
 p.path.shift()
 markStop(p)
}
function markStop(p){
 p.goal=p.path[0]
 const last=p.path.length===1
 marker.scale.setScalar(last?1:.69)
 marker.position.set(p.goal[0],0,p.goal[1])
 if(roadSign)marker.remove(roadSign)
 roadSign=decal(marker,p.goal[2],'white',p.goal[3]?'#bc6611':'#0878ad',0,7,0,13,3)
}
function delivered(p){
 const s=p.stage,req=requestFor(s)
 if(!s&&!p.hits&&!p.run.damaged&&p.hp>=p.run.hp)scoreRun(p,'完美到校',1000,40)
 if(p.picked){p.favors++;if(s===1)p.wife=true;p.coins+=120;p.parts+=2}
 const result=p.picked?req[0]+' ✓　+120 金币　+2 零件':routes[p.route].name+' · 准时送达'
 p.tripNotes.push(result)
 p.stage++;p.v=0;p.yaw=0;p.turn=0;p.sway=0;p.path=[];p.storyEvents=[];p.heat=0
 closeEvent(p)
 if(!s){
 popup(stops[0][2]+' · 准时到校',result+'\n孩子　'+(p.picked?'谢谢爸爸，放学见！':'放学也来接我哦！')+'\n\n城市广播　'+stories[p.kind][3],[['选择去公司的路线',()=>planLeg(1)]])
 }else{
 setGoal()
 popup('全家准时到达！',result+'\n老婆　辛苦啦，晚上见！\n\n'+stories[p.kind][4]+'\n自由探索每个补给站奖励 160 金币和 3 零件。',[['自由探索',()=>say('自由探索 · 前往蓝色补给站')],['结算',()=>endRun(true)]])
 }
}
function chapter(p){
 if(p.stage===2)return
 if(p.apex&&p.t>=p.nextWave){
 p.storyEvents.push(['wind','ice','spill','beast','water','horde','fog'][p.wave++%7])
 p.nextWave=p.t+16;p.event=p.t
 say('第 100 天 · 七灾连袭　挑战 '+p.wave,2)
 }
 const remain=lengthOf([p.x,p.z],p.path)
 const story=stories[p.kind]
 if(!p.newsStep&&remain<p.legLength*.63){
 p.newsStep=1;p.heat++
 p.storyEvents.push(story[p.stage?7:5])
 p.event=Math.min(p.t+3,p.event)
 say('广播　'+(p.stage?'最后一段路，'+eventTypes[story[7]][0]+'，注意避让。':story[2]),4)
 }
 if(p.kind===6||p.kind===2||p.kind===1)city.fog.far=[0,172,148,0,0,0,101][p.kind]-p.heat*(p.kind===6?19:28)
}
function remaining(p){
 return p.stage<2?lengthOf([p.x,p.z],p.path):lengthOf([p.x,p.z],[p.goal])
}
function placeScenery(p){
 discardScenery(p)
 const root=p.scenery=group(city)
 p.streets=[]
 if(p.route===2){
 const points=[startPoint(p.stage),...p.path.filter(q=>!q[3])]
 for(let i=1;i<points.length;i++){
 const [x,z]=points[i-1],[u,v]=points[i]
 const a=group(root,(x+u)/2,0,(z+v)/2)
 a.rotation.y=-Math.atan2(u-x,z-v)
 p.streets.push({x:a.position.x,z:a.position.z,vertical:u===x})
 for(let s of [-1,1]){
 box(a,0x99372a,s*10.6,3.2,0,.65,6.4,.65)
 box(a,0xffba39,s*10.6,1.3,0,.74,.25,.74)
 box(a,0x812c26,s*7,5.4,0,1,1.6,1)
 cyl(a,0xde3926,s*7,4.8,0,.56,1.24)
 for(let j=-69;j<=69;j+=11){
 box(a,0x674034,s*10.6,.37,j,.53,.74,10.9)
 box(a,0xffc662,s*10.6,.78,j,.6,.109,10.9)
 }
 }
 box(a,0xb63b28,0,6.42,0,23,1.22,1.5)
 box(a,0x213440,0,7.27,0,24,.5,2.3)
 for(let s of [-1,1])decal(a,roadBetween([x,z],[u,v]),'#ffe1a1','#593c2f',0,6.42,s*.81,4.45,1.23).rotation.y=s>0?0:PI
 }
 }
 if(p.route===2)batch(root).name="routeMesh"
 if(p.request){
 let [x,z,label]=p.path[0],a=group(root,x,0,z)
 if(startPoint(p.stage)[1]===z)a.rotation.y=PI/2
 box(a,0xffb830,10,1.7,0,3.2,3.4,4)
 box(a,0x254357,10,1.85,2.05,2.8,1.45,.13)
 box(a,0xf24d36,10,3.48,0,3.9,.28,4.8)
 for(let s of [-1,1])decal(a,label,'#fff','#964a29',10,2.99,s*2.15,3.2,.8).rotation.y=s>0?0:PI
 }
}
function discardScenery(p){
 if(!p.scenery)return
 const mesh=p.scenery.getObjectByName('routeMesh')
 if(mesh){mesh.geometry.dispose();mesh.material.dispose()}
 city.remove(p.scenery);p.scenery=null
}
function sideStreets(p){
 if(p.stage===2||p.route!==2)return
 for(const lane of p.streets){
 const side=lane.vertical?'x':'z',along=lane.vertical?'z':'x'
 if(Math.abs(p[along]-lane[along])>74)continue
 const delta=p[side]-lane[side]
 if(Math.abs(delta)<9.4||Math.abs(delta)>14)continue
 p[side]=lane[side]+Math.sign(delta)*9.34
 const tangent=lane.vertical?(Math.cos(p.a)>=0?0:PI):(Math.sin(p.a)>0?PI/2:-PI/2)
 p.a=p.travel=tangent;p.yaw=0
 impact(7,.45)
 }
}
function tripMap(){
 if(trip?.real&&!modal.open)return njPlanner(trip)
 if(trip?.night&&!modal.open)return nightMenu(trip)
 if(trip?.roam&&!modal.open)return cityMap()
 const p=trip
 if(!p||p.stage===2||modal.open)return
 keys={};modal.className='planner itinerary'
 modal.innerHTML='<div class="shophead"><h2>'+routes[p.route].name+'</h2><b>剩余 '+(remaining(p)/1000).toFixed(2)+' km</b></div><div class="planGrid"><div id="routeMap">'+mapSVG(p.stage,p.route,p.request)+'</div><div><h3>'+stories[p.kind][0]+'</h3><p>'+stories[p.kind][p.stage?3:p.newsStep?2:1]+'</p><b class="gold">'+clockTime()+'　→　'+(p.stage?'08:00':'07:30')+'</b><p>下一站　'+p.goal[2]+'<br>终点　'+stops[p.stage][2]+'<br>'+(p.request?(p.picked?'✓ 已取到物品':'待停靠 · '+requestFor(p.stage)[0]):'无停靠请求')+'</p></div></div><div class="actions"><button class="primary">继续驾驶</button></div>'
 modal.querySelector('button').onclick=()=>modal.close()
 modal.showModal();engineSound()
}
$('map').onclick=tripMap
$('map').title='查看行程地图（M）'
