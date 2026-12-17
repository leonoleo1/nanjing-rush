'use strict'
const beasts20=[
 ['秦淮河','秦淮水怪','涌浪打滑',0x34dfff],
 ['中华门','石甲巨兽','落石封路',0xf39241],
 ['新街口','霓虹机械巨人','电磁过热',0xed59ff],
 ['夫子庙','百灯妖王','灯灵围攻',0xff3333],
 ['龙蟠中路','地底蠕虫','钻地突袭',0x9cea57],
 ['学校','超级作业怪','试卷干扰',0xffe893],
 ['公司','加班魔王','时间偷取',0x9878ff]
]
const modes20=[
 ['rescue','末日救援','四站救援 · 管理燃油，收集基地物资','人'],
 ['boss','异兽连战','击破七只异兽，每轮选强化','只'],
 ['survive','末日求生','车流中抵挡不断增援的怪群','秒'],
 ['smash','疯狂破坏','180 秒内击毁车辆、异兽和建筑','分'],
 ['race','极速通勤','禁用武器，最快完成两站接送','秒'],
 ['week','一命七天','连续接送，每天继承剩余耐久','天'],
 ['bounce','欢乐物理','低重力、弹力碰撞，挑战漂移距离','米'],
 ['day','日常接送','选路出发，途中获得强化',''],
 ['free','南京自由行','进入秦淮实景，自选目的地','']
]
const forms20=['法兰西重炮','白色闪电','黑色堡垒']
function ledger20(){return state.brawl??={best:{},beasts:[],badges:[],week:null}}
function medal20(name){
 const book=ledger20()
 if(!book.badges.includes(name)){book.badges.push(name);save()}
}
function menu20(){
 if(trip||leaving||inspectMode||modal.open)return
 const book=ledger20()
 modal.className='arena20'
 modal.innerHTML='<div class="shophead"><h2>南京末日狂飙 <small>V25.0</small></h2><button class="secondary">返回车库</button></div><p>当前觉醒 · '+forms20[state.car]+'　按 U 变形，按 Y 呼叫家人支援</p><div class="modes20"></div><h3>异兽图鉴　'+book.beasts.length+' / 7</h3><div class="dex20"></div><p>成就　'+(book.badges.join(' · ')||'击破异兽、完成三次强化或七日接送解锁')+'</p>'
 modal.querySelector('button').onclick=()=>modal.close()
 const hub=document.createElement('button')
 hub.className='base25';hub.textContent='末日基地 · 新车与家人技能';hub.onclick=hub25
 modal.querySelector('p').before(hub)
 if(book25().report)hub.after(newsButton25())
 for(const [id,title,hint,unit] of modes20){
 const b=document.createElement('button')
 b.innerHTML='<b>'+title+'</b><em>'+(id==='week'&&book.week?'续 · 第 '+book.week.day+' 天':book.best[id]!=null?'最佳 '+book.best[id]+unit:'试玩')+'</em><small>'+hint+'</small>'
 b.onclick=()=>{
 modal.close()
 if(id==='day')return planLeg(0)
 if(id==='free')return njPlanner()
 if(id==='week'&&book.week)select(book.week.car)
 initTrip(0,false,id)
 }
 modal.querySelector('.modes20').append(b)
 }
 beasts20.forEach(([area,name,skill,color],i)=>{
 const b=document.createElement('div')
 b.style.borderColor='#'+color.toString(16).padStart(6,'0')
 b.innerHTML=area+'<br><b>'+(book.beasts.includes(i)?'✓ ':'')+name+'</b><br>'+skill
 modal.querySelector('.dex20').append(b)
 })
 modal.showModal();modal.scrollTop=0
}
$('arena20').onclick=menu20
const ultimate20=$('ultimate20'),support20=$('support20')
ultimate20.onclick=()=>special20(false)
support20.onclick=()=>special20(true)
function setup20(p,mode){
 if(p.real)return
 const book=ledger20()
 const a=p.arena={mode,rank:0,powers:{},next:300,energy:100,bond:55,active:0,wave:0,due:1,kills:0,score:0,eventAt:12,deck:[],timer:0,clean:p.hits}
 p.racing=mode==='race'
 $('hud').classList.toggle('race20',p.racing)
 $('powers20').hidden=p.racing
 if(mode==='week'){
 book.week??={day:1,car:state.car,hp:100}
 p.hp=book.week.hp;p.run.hp=p.hp;save()
 }
 if(mode&&!['week','race'].includes(mode)){
 p.stage=2;p.path=[];p.hp=100;setGoal()
 }
 if(p.racing||['boss','survive'].includes(mode))p.run.nextWave=Infinity
 if(p.racing){p.battle.gun.visible=false;p.event=Infinity;p.battle.guards=true}
 $('hud').classList.toggle('fixed20',mode==='boss'||mode==='survive')
 if(mode==='boss'){p.event=Infinity;p.battle.guards=true;a.due=0}
 if(mode)say(modes20.find(m=>m[0]===mode)[2],3)
}
function finish20(p,won=false){
 const a=p.arena,id=a.mode,book=ledger20()
 if(a.ended)return
 a.ended=true
 const [,name,,unit]=modes20.find(m=>m[0]===id)
 let result={rescue:p.storm.rescue,boss:a.kills,survive:Math.floor(a.timer),race:+a.timer.toFixed(1),week:(book.week?.day||1)-(won?0:1),bounce:Math.floor(p.driftTotal),smash:a.score}[id]
 const valid=id!=='race'||won
 const best=book.best[id]
 const record=valid&&(best==null||(id==='race'?result<best:result>best))
 if(record)book.best[id]=result
 const again=id==='week'&&won&&result<7
 if(id==='week'){
 book.week=again?{day:result+1,hp:p.hp,car:state.car}:null
 if(result===7)medal20('七日全勤')
 }
 if(id==='boss'&&result===7)medal20('南京守护者')
 if(id==='race'&&won)medal20('准点快车')
 if(id==='survive'&&result>=120)medal20('坚守两分钟')
 if(id==='bounce'&&result>=100)medal20('漂移大师')
 const coins=Math.min(1200,Math.floor(p.run.points/15)+(won?250:0)+a.kills*40)
 state.coins+=coins;money();save()
 const back=()=>{clearTrip();menu20()}
 popup(name+' · '+(p.storm.empty?'燃油耗尽 · ':'')+(valid?result+unit:'未完成'),(record?'个人新纪录！　':'')+'奖励 '+coins+' 金币\n'+(again?'次日耐久 '+Math.ceil(p.hp)+'% · 可回库后续玩':'本局强化 '+a.rank+' 次　最高连击 '+p.run.best),[[again?'下一天':'再来一次',()=>{clearTrip();initTrip(0,false,id)}],['挑战大厅',back],['返回车库',clearTrip]])
 report25(p,coins)
}
function checkpoint20(p){
 if(p.path.length>1)return nextPoint(p)
 if(p.stage===1)return finish20(p,true)
 p.stage=1;closeEvent(p);startLeg(p,0,false);setGoal()
 say('已到校 · 接下来送老婆上班！',2)
}
function round20(p,dt){
 const a=p.arena,id=a.mode
 a.timer+=dt
 if(id&&p.hp<=0){finish20(p);return true}
 if(id==='rescue'&&Math.hypot(p.x-p.goal[0],p.z-p.goal[1])<13){
 const b=book25(),s=p.storm
 s.rescue++;b.rescued++;b.stock+=2+b.base;s.fuel=Math.min(100+20*b.base,s.fuel+43)
 p.hp=Math.min(100,p.hp+15);scoreRun(p,'救援成功',350);save()
 if(s.rescue===4){finish20(p,true);return true}
 rescue25(p)
 }
 if(id==='race'||id==='week'){
 if(p.t>(p.stage+1)*240)finish20(p)
 else if(Math.hypot(p.x-p.goal[0],p.z-p.goal[1])<13)checkpoint20(p)
 if(p.racing||modal.open)return true
 }
 if(id==='smash'&&a.timer>=180){finish20(p,true);return true}
 if(id==='boss'&&a.kills>=7){finish20(p,true);return true}
 if(id==='boss'&&p.t>=a.due){
 const o=p.run.boss
 if(!o||o.fly||!actors.includes(o)){
 if(!o||o.hp<=0)arenaStage20(p,a.kills)
 p.run.phase=1;summon(p);a.due=Infinity
 }
 }
 if(id==='survive'&&p.t>=a.due){
 a.wave++;a.due=p.t+Math.max(3,8-a.wave*.22)
 for(let i=0;i<Math.min(10,3+Math.floor(a.wave/2));i++){
 const o=spawn(...wavePosition(p,26+rand(22),rand(18)-9),i%3?7:6,p.a+PI)
 o.hunter=true;o.speed=3+Math.min(7,a.wave*.28)
 }
 say('第 '+a.wave+' 波 · 迎战异兽群',1.8)
 }
 if(id&&id!=='rescue'&&p.stage===2&&Math.hypot(p.x-p.goal[0],p.z-p.goal[1])<13){
 p.hp=Math.min(100,p.hp+18);setGoal();scoreRun(p,'补给抵达',150)
 }
 if(p.hp>0)progress20(p,dt)
 return !!id||modal.open
}


const choices20=[
 ['无限弹幕','机枪射速 +80%，热量减半','rapid'],
 ['量子闪避','每 15 秒获得 3 秒护盾','phase'],
 ['黑洞火炮','爆心吸附周围车辆与小怪','gravity'],
 ['裂变弹头','火炮直击额外造成 95 伤害','shell'],
 ['破甲激光','激光对每个目标额外造成 120 伤害','laser'],
 ['热能回收','每次击毁目标修复 3 点耐久','heal'],
 ['默契搭档','家庭支援充能翻倍','team'],
 ['超频核心','变形持续时间增加 4 秒','core'],
 ['冲刺电池','每 12 秒充满氮气','nitro'],
 ['全地形胎','湿滑路面抓地力提高 20%','tires']
]
function draft20(p){
 const a=p.arena,pool=choices20.filter(q=>!a.powers[q[2]])
 if(pool.length<3)pool.push(['应急维修','立即修复 30 耐久','fix'],['氮气瓶','氮气充满，立即加速 6 秒','gas'],['快速觉醒','立即充满变形能量','max'])
 keys={};modal.className='arena20'
 modal.innerHTML='<h2>选择本局强化 · '+(a.rank+1)+'</h2><p>三选一，效果保留到本次行程结束</p><div class="modes20 pick20"></div>'
 for(let i=0;i<3;i++){
 const [name,desc,key]=pool.splice(Math.floor(rand(pool.length)),1)[0]
 const b=document.createElement('button')
 b.innerHTML='<b>'+name+'</b><small>'+desc+'</small>'
 b.onclick=()=>{
 modal.close();a.powers[key]=true;a.rank++
 if(key==='fix')p.hp=Math.min(100,p.hp+30)
 if(key==='max')a.energy=100
 if(key==='gas'){p.boost=p.t+6;p.charge=100}
 if(a.rank===3)medal20('三重强化')
 tone(780);say('已强化 · '+name,1.6);engineSound()
 }
 modal.lastChild.append(b)
 }
 modal.showModal();engineSound()
}
function special20(family){
 const p=trip,a=p?.arena
 if(!a||modal.open||p.racing)return
 if(family){
 if(a.bond<100)return
 a.bond=0;p.hp=Math.min(100,p.hp+20+(book25().wife?15:0));p.shield=Math.max(p.shield,p.t+(book25().wife>=2?9:5))
 p.scan=p.t+(book25().child?20:12);p.run.cd.q=0;activateSkill('q')
 say('孩子　无人机出动！　老婆　护盾开启，修好啦！',3);return
 }
 if(a.energy<100||p.t<a.active)return
 a.energy=0;a.active=p.t+(a.powers.core?11:7);a.nextShot=p.t
 a.form??=form20()
 a.form.visible=true
 if(state.car===0){pulse(0x36daff,48);p.shield=a.active}
 if(state.car===1){p.boost=a.active;p.shield=a.active;a.freeze=p.t+5;p.sway=(Math.sign(p.turn)||1)*9}
 if(state.car===2){p.big=p.push=p.shield=a.active}
 playEffect('laser',.6)
 say(forms20[state.car]+' · '+['全向冲击波','时停 5 秒','机甲突进'][state.car],2)
}
function form20(){
 const g=group(avatar),glow=solid([0xffb12e,0x25f3ff,0xff4522][state.car])
 for(const s of [-1,1]){
 const arm=group(g,s*1.04,1.04,0)
 box(arm,trim,0,0,0,.27,.56,2.9,.08)
 box(arm,glow,s*.15,0,0,.06,.11,2.65)
 if(!state.car){
 cyl(arm,chrome,0,.69,.83,.2,3.45,'z')
 cyl(arm,glow,0,.69,2.48,.23,.25,'z')
 }else if(state.car===1){
 box(arm,glow,s*.38,.47,-1.39,1.27,.08,.62).rotation.z=s*.36
 cyl(arm,glow,0,0,-1.6,.2,.74,'z')
 }else{
 box(arm,trim,s*.33,.63,.12,.81,1.17,1.35,.15)
 for(let j=-1;j<=1;j++)box(arm,glow,s*.33,.65+j*.23,-.57,.65,.08,.06)
 box(arm,chrome,s*.31,-.25,.1,.67,1.43,.88,.08)
 box(arm,trim,s*.31,-.87,.5,.9,.46,1.63,.12)
 box(arm,chrome,0,-.12,2.4,.52,.73,1.2).rotation.x=.4
 }
 }
 return g
}
function evolve20(p){
 const a=p.arena
 if(!a.form)return
 a.form.visible=p.t<a.active
 if(!a.form.visible)return
 a.form.scale.x=clamp((a.active-p.t)*3,0,1)
 if(p.t<a.nextShot)return
 a.nextShot=p.t+1.35
 if(state.car===0){
 pulse(0xffcc43,48)
 for(const o of actors)if(o.id!==8&&dist(o,p)<48)strike(p,o,68)
 }else if(state.car===2){p.run.cd.q=0;activateSkill('q')}
}
function decorate20(o,i){
 const [area,name,,color]=beasts20[i],k=solid(color)
 o.variant=i;o.guard=name;o.core.material=k
 for(const s of [-1,1]){
 const g=group(o.obj,s*1.55,3.48,0)
 if(!i)for(let j=0;j<5;j++)box(g,k,s*j*.19,-j*.4,0,.15,1.8-j*.19,.39).rotation.z=s*.64
 if(i===1)for(let j=0;j<3;j++)box(g,j===1?k:0x726057,s*j*.22,-j*.89,0,1.19,.87,1.86,.17)
 if(i===2)for(const r of [1,1.3])ring(g,k,0,0,0,r,.06)
 if(i===3)for(let j=0;j<3;j++){cyl(g,k,s*.48,-j*1.3,0,.52,.91);cyl(g,yellow,s*.48,-j*1.3-.5,0,.25,.26)}
 if(i===4)for(let j=0;j<5;j++)ring(g,k,s*.7,-j*.6,.1,.63,.14,'y')
 if(i===5)for(let j=0;j<4;j++)box(g,j%2?k:0xffffff,s*j*.48,-j*.3,0,.68,2,.1).rotation.z=-s*.58
 if(i===6){ring(g,k,s*.39,0,0,1,.16);box(g,k,s*.39,.4,0,.11,.89,.1);box(g,k,s*.72,0,0,.73,.11,.1)}
 }
}
function attack20(p,o,x,z,rage){
 const i=o.variant
 if(i===3&&actors.filter(q=>q.hunter&&!q.fly).length<9){
 for(const side of [-1,1])spawn(o.x+side*5,o.z,7,0,5).hunter=true
 }
 if(i===4){o.x=x+Math.sin(p.a)*14;o.z=z-Math.cos(p.a)*14}
 const n=(i===0||i===1?1:0)+(rage?1:0)
 for(let j=-n;j<=n;j++){
 const d=6*j
 warningShot(p,o,x+d*Math.cos(p.a),z+d*Math.sin(p.a),Math.abs(j)*.22)
 p.battle.warnings.at(-1).orb.material=solid(beasts20[i][3])
 }
}
function curse20(p,o){
 const i=o.variant
 if(i===0)p.slick=p.t+3
 if(i===1)for(const j of [-1,1])spawn(...wavePosition(p,17,j*3),5,p.a)
 if(i===2){p.run.heat=100;p.run.overheat=true}
 if(i===4)p.jump=p.t
 if(i===5)p.arena.paper=p.t+2.5
 if(i===6){p.t+=4;p.arena.energy=Math.max(0,p.arena.energy-25)}
 say(beasts20[i][2]+'！驶离红圈',1.6)
}
function award20(p,o){
 const a=p.arena
 if(!a)return
 a.score+=o.block?300:o.boss?1500:o.id>=6?200:100
 a.energy=Math.min(100,a.energy+7)
 if(a.powers.heal)p.hp=Math.min(100,p.hp+3)
 if(o.boss){
 const book=ledger20()
 if(!book.beasts.includes(o.variant)){book.beasts.push(o.variant);medal20('初遇异兽');save()}
 a.kills++;a.due=p.t+3
 if(p.hp>0)p.hp=Math.min(100,p.hp+15)
 a.next=0
 }
}


// 37 encounters supplement the 13 road incidents in events.js.
const chance20=[
 ['鸭子空投','cargo',8,8],['备胎速递','service',0,1],['黄金车队','merge',8,4],
 ['工地封锁','works',5,5],['怪兽迁徙','beast',6,4],['丧尸游行','horde',7,9],
 ['夜市散场','speed',5,3],['石城落石','works',5,8],['暴走车展','merge',3,6],
 ['桥面结霜','ice',5,2],['水怪登陆','water',6,2],['雾中求援','fog',8,3],
 ['夫子庙灯会','express',8,6],['追兵突袭','wind',7,4],['机械护送','spill',4,3],
 ['孩子想飞','jump'],['弹簧路面','bounce'],['老婆找捷径','boost'],['超重行李','heavy'],
 ['江风吹袭','wind'],['冰冻时刻','freeze'],['赛车派对','big'],['无敌通行证','shield'],
 ['磁暴来袭','heat'],['临时修理厂','fix'],['无人机侦察','scan'],['全城停电','dark'],
 ['书包炸开','paper'],['液氮泄漏','ice'],['幸运补给','nitro'],['全家合唱','bond'],
 ['终极电池','core'],['反重力区','moon'],['武器试用','saw'],['精准导航','auto'],
 ['时间裂缝','slow'],['信号重启','reset']
]
function encounter20(p){
 const a=p.arena
 if(!a.deck.length)a.deck=chance20.slice()
 const [title,key,id,count]=a.deck.splice(Math.floor(rand(a.deck.length)),1)[0]
 if(count){
 p.storyEvents.push(key);p.event=p.t
 for(let j=0;j<count;j++){
 const o=spawn(...wavePosition(p,23+j*5,[3,-3,8,-8][j%4]),id,p.a+PI,id<5?7:0)
 if(id===6||id===7)o.hunter=true
 if(title==='鸭子空投'){
 for(const m of o.obj.children)m.visible=false
 const duck=group(o.obj)
 box(duck,yellow,0,1,0,1,.68,1.25,.25);box(duck,yellow,0,1.58,.36,.78,.74,.76,.22)
 box(duck,0xff6611,0,1.54,.82,.56,.14,.32)
 for(const s of [-1,1])box(duck,trim,s*.29,1.69,.69,.11,.12,.08)
 }
 }
 }else{
 const t=p.t
 const effects={
 jump:()=>p.jump=t,bounce:()=>{p.jump=t;p.boost=t+4},boost:()=>p.boost=t+9,heavy:()=>a.heavy=t+7,
 wind:()=>p.sway=4,freeze:()=>a.freeze=t+4,big:()=>p.big=t+7,shield:()=>p.shield=t+8,
 heat:()=>{p.run.overheat=true;p.run.heat=100},fix:()=>{p.hp=Math.min(100,p.hp+24);p.flat=null},
 scan:()=>p.scan=t+18,dark:()=>a.dark=t+4,paper:()=>a.paper=t+2,ice:()=>p.slick=t+3,nitro:()=>p.charge=100,
 bond:()=>a.bond=100,core:()=>a.energy=100,moon:()=>{a.moon=t+8;p.jump=t},saw:()=>p.run.saw=t+7,
 auto:()=>{p.auto=true;p.scan=t+7},slow:()=>slowTime(p,3),reset:()=>{p.cd.fill(0);p.run.cd={}}
 }
 effects[key]()
 }
 say('奇遇 · '+title,2.5);a.eventAt=p.t+19+rand(12)
}
function progress20(p,dt){
 const a=p.arena,r=p.run,k=a.powers
 a.energy=Math.min(100,a.energy+dt*2.8)
 if(p.hits!==a.clean){a.clean=p.hits;a.bond=Math.max(0,a.bond-6)}
 a.bond=Math.min(100,a.bond+dt*(Math.abs(p.v)>6?4:2)*(k.team?2:1))
 if(k.phase&&!(a.phase>p.t)){p.shield=Math.max(p.shield,p.t+3);a.phase=p.t+15}
 if(k.nitro&&!(a.nitro>p.t)){p.charge=100;a.nitro=p.t+12}
 evolve20(p)
 if(p.t>=a.eventAt&&p.v>2&&a.mode!=='boss')encounter20(p)
 if((a.mode!=='boss'&&a.next<=p.meters+r.points*.24)||!a.next){
 a.next=p.meters+r.points*.24+400+a.rank*90
 draft20(p)
 }
}
function hud20(p){
 const a=p.arena
 if(!a)return
 $('hud').classList.toggle('boss20',!!(p.run.boss?.hp&&!p.run.boss.fly))
 const mode=a.mode
 ultimate20.textContent=a.active>p.t?'觉醒 '+Math.ceil(a.active-p.t)+'s':'变形 '+Math.floor(a.energy)+'%'
 support20.textContent='支援 '+Math.floor(a.bond)+'%'
 ultimate20.disabled=a.energy<100||a.active>p.t;support20.disabled=a.bond<100
 $('confetti20').hidden=!(a.paper>p.t)
 $('confetti20').classList.toggle('blackout',a.dark>p.t)
 if(a.dark>p.t)$('confetti20').hidden=false
 if(!mode)return
 const info={rescue:'末日救援',boss:'异兽 '+a.kills+'/7 · '+(beasts20[p.run.boss?.variant]?.[0]||'备战'),smash:Math.ceil(180-a.timer)+' 秒 · '+a.score+' 分',survive:'第 '+a.wave+' 波 · '+Math.floor(a.timer)+' 秒',bounce:'漂移 '+Math.floor(p.driftTotal)+' 米',week:'第 '+ledger20().week?.day+' 天',race:'计时 '+a.timer.toFixed(1)+' 秒'}
 if(mode==='boss'){
 $('dest').innerHTML='<b class="gold">'+info[mode]+'</b><br>强化 '+a.rank+' · 击破 '+a.kills+' 只'
 return
 }
 const title=$('dest').querySelector('b')
 if(title)title.textContent=info[mode]
}
function vortex20(p,end){
 pulseAt20(end)
 for(const o of actors){
 if(o.fly||o.wreck||o.boss||o.id===8||dist(o,end)>19)continue
 if(o.id<5){o.slide={vx:(end.x-o.x)*2,vz:(end.z-o.z)*2,spin:3,age:0,chain:2};o.speed=0}
 else if(o.id>5){o.x+=(end.x-o.x)*.58;o.z+=(end.z-o.z)*.58}
 }
}
function pulseAt20(v){
 const obj=ring(city,solid(0xb671ff),v.x,.4,v.z,1,.04,'y')
 fx.push({obj,t:0,duration:.45,radius:19})
}


function arenaStage20(p,index){
 const [x,z]=[[0,0],sites[0],[-600,-800],sites[4],[400,200],stops[0],stops[1]][index]
 for(const o of actors){releaseWreck(o);city.remove(o.obj)}
 actors=[];p.fuses=[]
 for(const f of fx)city.remove(f.obj)
 fx=[]
 for(const w of p.battle.warnings)p.battle.root.remove(w.mark,w.orb)
 p.battle.warnings=[]
 for(const m of p.run.rockets)p.battle.root.remove(m.obj)
 p.run.rockets=[]
 const sign=z>0?1:-1
 Object.assign(p,{x:x+3,z:z-sign*68,a:sign>0?PI:0,v:0,yaw:0,sway:0,turn:0,auto:false,trail:null})
 p.travel=p.camAngle=p.a
 p.shield=Math.max(p.shield,p.t+2)
 setGoal()
}
function family20(p,event){
 const lines={
 drift:['孩子　后排的书包也在漂移！','老婆　杯盖没拧紧，慢点！'],
 hit:['孩子　刚才掉下来的是咱家的零件吗？','老婆　今年保险又要涨了。'],
 fire:['孩子　无人机看到前面还有一辆！','老婆　你把后备箱改成弹药库了？'],
 jump:['孩子　好高！能看到秦淮河啦！','老婆　咖啡飞起来了！'],
 jam:['孩子　今天第一节是体育课！','老婆　前面路口试试右转。']
 }
 if(lines[event]&&Math.random()<.55){
 say(lines[event][p.stage?1:0],2.4);p.run.chat=p.t+7;return true
 }
 return false
}

