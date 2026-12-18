'use strict'
let state={car:0,day:1,coins:1200,parts:12,vehicles:specs.map((_,i)=>({mods:[0,0,0,0,0,0],own:[0,1],slots:[i===1?1:0],damage:0}))}
try{state=JSON.parse(localStorage.cityGarageV1)||state}catch{}
upgradeSave()
state.district??=[0,1]
setDistrict()
$('district').onclick=chooseDistrictHome
state.evening??={wins:0,best:{},stars:0}
$('evening').onclick=()=>{if(!trip&&!leaving)nightMenu()}
state.city??={visited:[],best:[],spares:[null,null],active:[false,false]}
$('roam').onclick=()=>{if(!leaving&&!trip)cityMap()}
$('career').onclick=()=>career()
const save=()=>{try{localStorage.cityGarageV1=JSON.stringify(state)}catch{$('mission').textContent='浏览器无法保存进度'}}
const current=()=>state.vehicles[state.car], modal=$('modal')
const paths={
 home:'M3 11L12 3L21 11V21H15V14H9V21H3Z',
 school:'M3 21H21M4 20V10L12 5L20 10V20M12 5V1H17V3H13M10 20V16H14V20M11 11H13',
 company:'M3 21H21M5 21V3H15V21M15 9H20V21M9 7H11M9 11H11M9 15H11',
 garage:'M2 21V8L12 3L22 8V21M6 21V11H18V21M7 15H17M7 19H17',
 tool:'M21 4L17 8L14 7L13 4L16 1A6 6 0 0 0 9 9L2 17A3 3 0 1 0 6 21L14 13A6 6 0 0 0 21 4Z',
 sun:'M12 2V0M12 22V24M2 12H0M22 12H24M5 5L3 3M19 19L21 21M5 19L3 21M19 5L21 3',
 sound:'M2 9H6L12 4V20L6 15H2ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
 mute:'M2 9H6L12 4V20L6 15H2ZM16 9L22 15M16 15L22 9',
 storm:'M7 16A5 5 0 1 1 7 6A6 6 0 0 1 19 8A4 4 0 0 1 18 16M13 11L9 18H15L11 23',
 wave:'M11 3A9 9 0 0 0 11 21M14 7A5 5 0 0 1 14 17M17 3A10 10 0 0 1 17 21M9 12H11',
 shield:'M12 2L21 6Q21 19 12 22Q3 19 3 6ZM8 12L11 15L16 9',
 jump:'M4 12L12 4L20 12M4 20L12 12L20 20',bolt:'M14 1L4 14H11L10 23L20 9H13Z',
 magnet:'M4 3V14A8 8 0 1 0 20 14V3H15V14A3 3 0 1 1 9 14V3ZM5 8H8M16 8H19',
 frost:'M12 1V23M3 6L21 18M3 18L21 6M9 3L12 6L15 3M9 21L12 18L15 21',
 drone:'M4 4L20 20M4 20L20 4M1 4H7M17 4H23M1 20H7M17 20H23M9 12A3 3 0 1 1 15 12A3 3 0 1 1 9 12',
 wheel:'M2 12A10 10 0 1 0 22 12A10 10 0 1 0 2 12M8 12A4 4 0 1 0 16 12A4 4 0 1 0 8 12'
}
function icon(id){return '<svg viewBox="-1 -1 26 26" fill="none" stroke="'+(id==='sun'?'#ffb312':'currentColor')+'" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">'+(id==='sun'?'<circle cx="12" cy="12" r="7" fill="#ffce23"/>':'')+'<path d="'+paths[id]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const forecasts=[['晴天','24°C','早高峰拥堵，带上清障装备'],['暴雨','18°C','道路积水，涉水套件更有用'],['暴雪','−6°C','路面湿滑，升级轮胎更稳'],['台风','21°C','注意阵风和散落的路障'],['怪兽入侵','29°C','城市警报，护盾可以抵挡撞击'],['僵尸暴动','15°C','尸群出没，推荐脉冲装备'],['大雾','12°C','视野受限，推荐侦察无人机']]
const dayType=()=> (state.day-1)%forecasts.length
const gear=[
 ['脉冲波','wave',0,6,'震开附近 25 米内的车辆和障碍。'],
 ['弹跳器','jump',0,4,'跃过前方拥堵，空中免碰撞。'],
 ['能量推铲','tool',240,8,'持续 5 秒推开堵路车辆。'],
 ['牵引器','magnet',400,7,'将前方车流移向路边，吸取附近补给。'],
 ['能量盾','shield',450,12,'6 秒内免受碰撞伤害。'],
 ['冰冻波','frost',500,9,'冻结周围车流 6 秒，可安全穿过。'],
 ['激光枪 · 光束炮','bolt',650,5,'清除前方 65 米内的路障和入侵者。'],
 ['闪现器','jump',700,10,'沿当前方向闪现 36 米。'],
 ['侦察无人机','drone',360,12,'10 秒内在导航图上标记附近障碍。'],
 ['巨型车轮','wheel',580,12,'6 秒内抬高车身，碾过路障。'],
 ['氮气加速','bolt',360,9,'4 秒极速冲刺。']
]
const money=()=>{$('cash').textContent=state.coins.toLocaleString();$('parts').textContent=state.parts}
function select(i){
 state.car=(i+3)%3;refreshGarage();save();money();display.forEach(fit);display.forEach((o,j)=>bodyDamage(o,state.vehicles[j].damage,specs[j]));dirty=true
 $('mission').textContent=state.day===100?'终极挑战 · 七灾连袭':'今日挑战 · '+objective()[0]
 let w=dayType(),d=forecasts[w]
 world.style.background='linear-gradient('+['#51b3f1','#8aaccb','#a6c6df','#94a9bb','#f3ad8e','#81bfc7','#a4b7c7'][w]+',#dafaff 58%,#f0f5ff)'
 roofLight.intensity=[2.24,1.12,1.61,1.12,1.9,1.4,1.2][w]
 $('day').textContent='DAY '+String(state.day).padStart(2,'0')
 $('week').textContent='星期'+'一二三四五'[(state.day-1)%5]+'　07:00'
 $('weather').innerHTML=icon(w===0?'sun':w===2?'frost':'storm')+'<b>'+d[0]+'　'+d[1]+'</b><small>'+d[2]+'</small>'
 $('cars').replaceChildren()
 specs.forEach((s,j)=>{
 let b=document.createElement('button'),on=state.car===j;b.className='car'+(on?' active':'');b.setAttribute('aria-pressed',on)
 b.innerHTML='<b>'+s.name+'</b><em>Lv.'+level(state.vehicles[j])+'</em><small>'+s.info+'</small><div class="stats">'+s.stats.map((v,k)=>'<div class="stat">'+['速度','操控','防护'][k]+'<i>'+Array.from({length:5},(_,a)=>'<u style="background:'+(a<v+state.vehicles[j].mods[k]?['#54c5ff','#61e0be','#ffb963'][k]:'')+'"></u>').join('')+'</i></div>').join('')+'</div>'
 b.onclick=()=>select(j);$('cars').append(b)
 })
 $('gear').innerHTML=Array.from({length:capacity()},(_,n)=>{
 let g=gear[current().slots[n]]
 return '<button class="slot '+(!g?'empty':'')+'" title="'+(g?g[0]:'安装装备')+'">'+(g?icon(g[1]):'+')+'</button>'
 }).join('')
}
$('audio').innerHTML=icon('mute')
$('prev').onclick=()=>select(state.car-1);$('next').onclick=()=>select(state.car+1)
$('view').onclick=e=>{if(!trip&&!narrow&&!inspectMode)select(Math.floor(e.clientX/innerWidth*3))}
select(state.car);resize()
let last=0
function loop(t){requestAnimationFrame(loop);let dt=Math.min(.08,(t-last)/1000);last=t;adapt16(dt);if(leaving)animateDoor(dt);else if(trip)drive(dt);else showroom(dt)}
requestAnimationFrame(loop)
const modData=[['发动机','提高加速与极速'],['全地形轮胎','转向更灵敏，减少冰雪打滑'],['装甲','减轻碰撞损伤'],['悬挂','减少颠簸和侧翻'],['涉水套件','降低积水减速'],['自动修复','行驶中恢复耐久']]
const evoName=['悬浮模式','极速模式','机甲模式']
function evolved(){return level(current())>=20||current().mods.every(a=>a===2)}
let tab=0
function workshop(n=0){
 tab=n
 const v=current(),s=specs[state.car],cost=Math.ceil(v.damage*[1,1.3,1.7][state.car]*(state.home.level?.5:1))
 money()
 modal.className='shop'
 modal.innerHTML='<div class="shophead"><h2>'+s.name+' · 改装</h2><b>金币 '+state.coins+'　零件 '+state.parts+'</b><button aria-label="关闭" class="close">×</button></div><div class="tabs">'+['装备库','性能升级','维修','火力升级','外观套件'].map((a,i)=>'<button class="'+(n===i?'active':'')+'">'+a+'</button>').join('')+'</div>'
 modal.querySelector('.close').onclick=()=>modal.close()
 modal.querySelectorAll('.tabs button').forEach((b,i)=>b.onclick=()=>{modal.scrollTop=0;workshop(i)})
 function line(name,desc,ic,label,fn,highlight){
 let a=document.createElement('div');a.className='shopline'
 a.innerHTML='<div class="slot">'+icon(ic)+'</div><div><b>'+name+'</b><small>'+desc+'</small></div><button class="'+(highlight?'buy':'')+'">'+label+'</button>'
 let btn=a.querySelector('button');btn.disabled=!fn
 btn.onclick=()=>{let y=modal.scrollTop,before=state.coins;fn()
 if(before>state.coins){state.record.ledger.unshift({day:state.day,car:s.name,net:state.coins-before,expense:name});state.record.ledger.length=Math.min(14,state.record.ledger.length)}
 save();tone(650);select(state.car);workshop(n);modal.scrollTop=y}
 modal.append(a)
 }
 let full=v.slots.length>=capacity()
 let info=document.createElement('div');info.className='shopinfo'
 info.textContent=[full?'装备槽已满，请先卸下装备。':'购买即安装，数字键按安装顺序使用。当前 '+v.slots.length+' / '+capacity()+' 槽',evolved()?'已解锁 '+evoName[state.car]:'六项升满解锁 '+evoName[state.car]+' · '+['悬浮避开积水和路障','极速提高 40%','重装车体自动清障'][state.car],'当前耐久 '+Math.ceil(100-v.damage)+'% · 每次出发至少恢复到 60%','每辆车独立升级 · 武器默认可用 · 最高 Lv.2','每辆车独立安装外观套件'][n]
 modal.append(info)
 if(n===4)shop30()
 if(n===0)gear.forEach(([name,ic,price,cool,desc],i)=>{
 let own=v.own.includes(i),slot=v.slots.indexOf(i)
 line(name,desc+' 冷却 '+(own?cooldown(i):cool)+' 秒',ic,slot>=0?'卸下 '+(slot+1):own?'安装':price+' 金币',slot>=0?()=>v.slots.splice(slot,1):full||(!own&&price>state.coins)?null:()=>{if(!own){v.own.push(i);state.coins-=price}v.slots.push(i)},slot<0&&!full)
 })
 if(n===1)modData.forEach(([name,desc],i)=>{
 let l=v.mods[i],c=180*(l+1),p=2*(l+1)
 line(name+'　Lv.'+l,desc,'tool',l===2?'满级':c+' 金币 + '+p+' 零件',l===2||state.coins<c||state.parts<p?null:()=>{v.mods[i]++;state.coins-=c;state.parts-=p},l<2)
 })
 if(n===3)tuning.forEach(([name,desc],i)=>{
 const level=v.arsenal?.[i]||0,cost=300*(level+1),parts=3*(level+1)
 line(name+'　Lv.'+level,desc,'bolt',level===2?'满级':cost+' 金币 + '+parts+' 零件',level===2||state.coins<cost||state.parts<parts?null:()=>{
 state.coins-=cost;state.parts-=parts;v.arsenal??=[0,0,0,0];v.arsenal[i]++
 },level<2)
 })
 if(n===2)line('整车维修','修复车身、玻璃、轮胎和车灯，恢复全部耐久','tool',cost?cost+' 金币':'完好',cost&&state.coins>=cost?()=>{state.coins-=cost;v.damage=0}:null,true)
 if(!modal.open)modal.showModal()
}
$('modify').onclick=$('gear').onclick=()=>workshop()
let audioCtx,sound=false,motor
function engineSound(){
 if(!sound||!trip||modal.open)stopEffects()
 if(motor){motor.stop();motor.disconnect();motor=null}
 if(!sound||!trip||modal.open)return
 audioCtx??=new AudioContext()
 audioCtx.resume()
 motor=audioCtx.createOscillator()
 motorVoice(motor,state.car)
 motor.frequency.value=38
 let gain=audioCtx.createGain()
 gain.gain.value=.072
 motor.connect(gain).connect(audioCtx.destination)
 motor.start()
}
modal.addEventListener('close',engineSound)
function tone(f){
 if(!sound)return
 audioCtx??=new AudioContext();audioCtx.resume()
 let osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.frequency.value=f;osc.type='triangle'
 gain.gain.value=.15;gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.28)
 osc.connect(gain).connect(audioCtx.destination);osc.start();osc.stop(audioCtx.currentTime+.3)
}
$('audio').onclick=()=>{sound=!sound;$('audio').innerHTML=icon(sound?'sound':'mute');tone(670);engineSound()}
function popup(title,desc,actions){
 keys={};modal.className=''
 modal.innerHTML='<h2>'+title+'</h2><p>'+desc+'</p><div class="actions"></div>'
 for(let [i,[label,fn]] of actions.entries()){
 let b=document.createElement('button');b.textContent=label;b.className=i?'secondary':'primary'
 b.onclick=()=>{modal.close();fn()};modal.lastChild.append(b)
 }
 modal.showModal()
 engineSound()
}
function pause(){
 if(!trip||modal.open)return
 if(trip.arena?.mode)return popup('挑战暂停','结束本局会结算挑战。一命七天将中断连胜。',[['继续驾驶',()=>{}],['结束挑战',()=>finish20(trip)]])
 if(trip.real)return popup('实景驾驶暂停','已行驶 '+(trip.meters/1000).toFixed(2)+' km · 还可按 M 更改目的地',[['继续驾驶',()=>{}],['结算回库',()=>finishNJ(trip,false)]])
 if(trip.night)return popup('夜归暂停','放弃将失去本次夜归的奖励。',[['继续驾驶',()=>{}],['放弃夜归',clearTrip]])
 let exp=trip.stage===2
 popup('已暂停',trip.roam?'已发现 '+trip.found.size+' / 6 个地标，回库结算后保存。当天的接送任务仍可继续。':exp?'已完成接送，探索奖励会在结算时一并领取。':'跟随蓝色箭头进入目的地光圈。\n开启辅助转向后，仍需自己加速和清障。',[['继续驾驶',()=>{}],[exp?'结束探索':'放弃本次行程',exp?()=>endRun(true):clearTrip]])
}
$('pause').onclick=pause
$('go').onclick=()=>planLeg(0)
$('help').onclick=()=>popup('早高峰大作战','早上 7 点从家出发，7:30 前送娃到学校，8 点前送老婆到公司。每 8 秒相当于游戏里 1 分钟。\n\nW / S　油门、刹车和倒车\nA / D　转向，方向键也可驾驶\nJ 自动/手动挡　[ 降挡　] 升挡　X 停车换备胎\n空格　漂移　 R　回正　 P　暂停\nC　切换跟车、驾驶舱、引擎盖和电影视角。电影视角按 V 切换机位。雨雪天自动开启雨刷与车灯。出现绕行提示时按 B 改道。\n鼠标瞄准　左键连射　右键火炮\n中键或 L 蓄力激光，松开发射。Q 导弹　E 电磁脉冲　F 电锯　G 引力炮　T 慢动作\nH 召唤车队，再按 H 挑战巨兽。改装 → 火力升级。\n红圈落地前驶离，撞击变身怪可造成伤害。\n1 – 5　使用装备　 N　辅助转向\n\n车速超过 30 km/h 时，按住转向和空格甩尾。松开空格回正，连续漂移满 6 米可积攒冲刺能量。反打出弯、擦车和穿插可蓄氮气，充满按 Shift。以 36 km/h 以上驶上蓝色斜坡飞跃。6 秒内连续得分可连击，无伤 200 米分数翻倍。\n最高评分 '+(state.highRun||0)+' 分。\n\n出发前选路线，可答应家人顺路停靠。黄色路线为当前选择，沿蓝色箭头通过各个光圈，到校后可重新选路。按 M 或点小地图查看行程。收集金色补给箱。碰撞会损伤车辆，影响家人心情和收入。每天结算后自动保存在本机浏览器。\n\n夜归接送从车库出发。进入光圈时减速至 20 km/h 以下接人。按 M 查看夜归路线。\n\n城市漫游可直接从车库进入，点击地图选地标或挑战。M 打开地图，P 暂停结算，回库不推进日期。购车后在同一位置换回原车。',[['知道了',()=>{}]])
modal.oncancel=e=>{if(trip&&!modal.classList.contains('itinerary'))e.preventDefault()}
const lookup={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}
window.onkeydown=e=>{
 if(modal.open||leaving)return
 let k=e.key.toLowerCase();k=lookup[k]||k
 if(!trip){if(k==="escape"&&inspectMode)toggleInspect();if(['a','d'].includes(k)){e.preventDefault();select(state.car+(k==='a'?-1:1))}return}
 if(!e.ctrlKey&&!e.metaKey)e.preventDefault()
 if(e.repeat)return
 keys[k]=true
 if(k==='p'||k==='escape')pause()
 if(k==='u')special20(false)
 if(k==='y')special20(true)
 if(k==='c')switchView()
 if(k==='j')shiftCar(trip,0)
 if(k==='['||k===']')shiftCar(trip,k==='['?-1:1)
 if(k==='x')patchTyre(trip)
 if(k==='v')cycleFilm()
 if(k==='b')takeBypass()
 if('qefgth'.includes(k)&&k.length===1)activateSkill(k)
 if(k==='l')beginBeam()
 if(k==='r')recover()
 if(k==='shift')sprint()
 if(k==='n')$('navMode').click()
 if(k==='m')tripMap()
 if('12345'.includes(k))useGear(Number(k)-1)
}
window.onkeyup=e=>{let k=e.key.toLowerCase();if(k==='l')endBeam();keys[lookup[k]||k]=false}
window.onblur=()=>{keys={};pause()}
for(let b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>keys[b.dataset.key]=false
 b.oncontextmenu=e=>e.preventDefault()
}
