'use strict'
const ranks=['普通','精良','稀有','史诗','传说','神话']
const rarity=['#e1e7f0','#73de95','#5cc0ff','#c795ff','#ffac41','#ff686b']
const levels=[1,5,10,20,30]
const forms=[
 ['原厂家用车','舒适巡航版','智能悬挂版','反重力悬浮版','天空巡洋舰'],
 ['原厂家用车','极速拉力版','赛道运动版','量子穿梭版','时空闪电'],
 ['原厂家用车','重装越野版','重装装甲版','巨轮堡垒版','移动机械要塞']]
const milestones=[[7,'车身改色'],[15,'高级车间 · 强化七至十级'],[30,'极光 GT 购买资格'],[50,'未来科技 · 神话合成'],[100,'终极通勤 · 七灾连袭']]
const level=v=>Math.min(30,1+Math.floor(v.xp/100))
const tier=v=>levels.filter(l=>level(v)>=l).length-1
const costRate=()=>[8,6,state.home.active?4:13][state.car]
const makeVehicle=()=>({mods:[0,0,0,0,0,0],own:[0,1],slots:[0],damage:0,xp:0,kits:{}})
function upgradeSave(){
 state.home??={level:0,theme:0,active:false,reserve:null}
 state.record??={days:state.day-1,streak:0,requests:0,km:0,drifts:0,cleared:0,forecast:[],perfect:0,weekly:0,unlocked:[],ledger:[],final:0}
 for(let v of state.vehicles){v.xp??=0;v.kits??={}}
}
const badges=[
 ['中国好爸爸','连续准时 7 天',7,s=>s.streak],['模范丈夫','完成老婆的请求',10,s=>s.requests],
 ['法系情怀','C5 驾驶公里',100,s=>Math.floor(s.km)],['小钢炮','MINI 有效漂移',100,s=>s.drifts],
 ['公路坦克','GLE 清障',500,s=>s.cleared],['风雨无阻','通过全部情境',7,s=>s.forecast.length],
 ['完美通勤','零碰撞准时送达',1,s=>s.perfect],['末日幸存者','完成 100 天',100,s=>s.days],
 ['全城守护','完成终极通勤',1,s=>s.final]]
const objectives=[
 ['完成一次家人请求',p=>p.favors>0],['完成 4 个路遇任务',p=>p.completed>=4],['获得至少 3 个零件',p=>p.parts>=3],
 ['结束时耐久至少 65%',p=>p.hp>=65],['漂移累计 10 米',p=>p.driftTotal>=10],['两段路线不同',p=>p.routes[0]!==p.routes[1]],['家人心情至少 80',p=>p.joy>=80]]
const objective=()=>objectives[(state.day-1)%7]
function kit(id){return current().kits[id]??={grade:0,lv:1}}
const cooldown=id=>+(gear[id][3]*(1-.026*(kit(id).lv-1)-.064*kit(id).grade)).toFixed(2)
function equipmentBonus(id,p){
 const k=kit(id)
 if(k.grade>=3)p.hp=Math.min(100,p.hp+2)
 if(k.grade>=4)p.shield=Math.max(p.shield,p.t+1.5)
 if(k.grade===5)p.boost=Math.max(p.boost,p.t+2)
}
function trackCareer(p){
 Object.assign(p,{meters:0,hits:0,drifts:0,cleared:0,favors:0,routes:[],wife:false,apex:state.day===100})
}
function settle(p,ok){
 const v=current(),stats=state.record,day=state.day
 let notes=[],bonus=0,extra=0
 const prev=level(v)
 const xp=ok?100+Math.min(70,p.completed*4+p.favors*10):0
 v.xp+=xp
 if(ok){
 stats.days++;stats.streak++
 if(p.wife)stats.requests++
 if(!stats.forecast.includes(p.kind))stats.forecast.push(p.kind)
 if(!p.hits)stats.perfect++
 if(p.apex){stats.final=1;bonus+=5000;notes.push('七灾挑战成功 +5000')}
 stats.weekly+=p.completed
 if(objective()[1](p)){bonus+=150;extra+=2;notes.push('每日任务 +150 金币、2 零件')}
 if(stats.weekly>=35&&!stats.weekPaid){bonus+=700;extra+=10;stats.weekPaid=true;notes.push('周挑战 +700 金币、10 零件')}
 if(day%7===0){stats.weekly=0;stats.weekPaid=false}
 const drop=v.own[(day-1)%v.own.length]
 const k=kit(drop)
 if(k.lv<10&&(day>=15||k.lv<6)){k.lv++;notes.push('任务掉落 · '+gear[drop][0]+' 升至 Lv.'+k.lv)}
 else extra+=3
 if(level(v)>prev)notes.push('座驾 Lv.'+level(v)+' · '+forms[state.car][tier(v)])
 for(const [d,text] of milestones)if(day+1===d)notes.push('解锁 '+text)
 }else stats.streak=0
 if(state.car===0&&!state.city.active[0])stats.km+=p.meters/1000
 if(state.car===1&&!state.city.active[1])stats.drifts+=p.drifts
 if(state.car===2&&!state.home.active)stats.cleared+=p.cleared
 for(const [name,,target,count] of badges)if(!stats.unlocked.includes(name)&&count(stats)>=target){
 stats.unlocked.push(name);bonus+=300;notes.push('成就 · '+name+' +300')
 }
 const salary=ok?180:0,fees=Math.ceil(p.meters/1000*costRate()),income=p.coins+(ok?400+2*p.joy:0)
 const fuel=Math.min(fees,state.coins+salary+income+bonus)
 const net=income+salary+bonus-fuel
 stats.ledger.unshift({day,car:specs[state.car].name,income,salary,bonus,fuel,net})
 stats.ledger.length=Math.min(14,stats.ledger.length)
 return {net,parts:p.parts+(ok?6:0)+extra,text:'行程收入 '+income+'　工资 '+salary+'　奖励 '+bonus+'\n能源 −'+fuel+'　经验 +'+xp+'\n'+notes.join('\n')}
}
function capacity(){return [3,2,4][state.car]+Number(state.home.level>=2)}
function swapSpecial(){
 const h=state.home
 if(!h.reserve){state.coins-=4800;h.reserve=makeVehicle()}
 ;[h.reserve,state.vehicles[2]]=[state.vehicles[2],h.reserve]
 h.active=!h.active;select(2)
}
function career(n=0){
 const v=current(),s=state.record,h=state.home,i=state.car
 const lv=level(v),t=tier(v)
 modal.className='shop career'
 modal.innerHTML='<div class="shophead"><h2>家庭车库</h2><b>'+state.coins+' 金币　'+state.parts+' 零件</b><button class="close">×</button></div><div class="tabs">'+['进化','装备','车库','成就','账本'].map((label,j)=>'<button class="'+(j===n?'active':'')+'">'+label+'</button>').join('')+'</div>'
 modal.querySelector('.close').onclick=()=>modal.close()
 modal.querySelectorAll('.tabs button').forEach((b,j)=>b.onclick=()=>{modal.scrollTop=0;career(j)})
 const info=text=>{let a=document.createElement('div');a.className='careerText';a.textContent=text;modal.append(a)}
 function row(name,desc,actions=[],color='white'){
 let a=document.createElement('div');a.className='careerRow'
 a.innerHTML='<div><b style="color:'+color+'">'+name+'</b><small>'+desc+'</small></div>'
 let buttons=document.createElement('section')
 for(const [label,fn] of actions){
 const b=document.createElement('button');b.textContent=label;b.disabled=!fn
 b.onclick=()=>{
 const y=modal.scrollTop,old=state.coins
 fn()
 if(old>state.coins){
 s.ledger.unshift({day:state.day,car:name,net:state.coins-old,expense:label})
 s.ledger.length=Math.min(s.ledger.length,14)
 }
 select(state.car);tone(560);career(n);modal.scrollTop=y
 }
 buttons.append(b)
 }
 a.append(buttons);modal.append(a)
 }
 if(n===0){
 info(specs[i].name+'　Lv.'+lv+'　'+forms[i][t]+'\n'+(lv===30?'已满级':'下一级 '+v.xp%100+' / 100 XP · 成功通勤至少获得 100 XP'))
 for(let j=0;j<5;j++)row('Lv.'+levels[j]+'　'+forms[i][j],['出厂配置','专属灯带，极速与加速提升','尾翼，碰撞损伤降低','专属模组 · '+['悬浮越障','极速提升 40%','自动清障'][i],'终极套件，出发时冲刺满能量'][j],[[j<=t?'已解锁':'未解锁']],j<=t?'#ffcf43':'#99aac0')
 info('成长里程碑')
 milestones.forEach(([d,title])=>row('第 '+d+' 天',title,[[state.day>=d?'已到达':'未到达']]))
 }
 if(n===1){
 info(specs[i].name+' · 强化降低冷却，消耗零件合成更高品质。史诗使用时修复 2 点，传说附加护盾，神话附加冲刺。')
 for(let id of v.own){
 const k=kit(id),price=k.lv*45,parts=3*(k.grade+1)
 const can=k.lv<(state.day>=15?10:6),max=k.grade===5
 row(gear[id][0]+' · '+ranks[k.grade]+' Lv.'+k.lv,'冷却 '+cooldown(id)+' 秒'+(v.slots.includes(id)?'　已装备':''),[
 [can?'强化 '+price+' 币':state.day<15?'第15天解锁':'满级',can&&state.coins>=price?()=>{state.coins-=price;k.lv++}:null],
 [max?'神话':k.grade===4&&state.day<50?'第50天解锁':'合成 '+parts+' 零件',!max&&state.parts>=parts&&(k.grade<4||state.day>=50)?()=>{state.parts-=parts;k.grade++}:null],
 ['分解 +'+(k.grade*2+Math.floor(k.lv/2)+2),id>=2&&!v.slots.includes(id)?()=>{state.parts+=k.grade*2+Math.floor(k.lv/2)+2;v.own.splice(v.own.indexOf(id),1);delete v.kits[id]}:null]],rarity[k.grade])
 }
 info('请在「车辆改装」购买或卸下装备。基础装备不可分解。')
 }
 if(n===2){
 const price=h.level?1600:800
 row('私人车库 Lv.'+(h.level+1),['增加维修升降机，维修费减半','扩建装备架，每车多一个装备槽','升降机和装备架已安装'][h.level],[[h.level===2?'满级':'扩建 '+price+' 币',h.level<2&&state.coins>=price?()=>{h.level++;state.coins-=price}:null]])
 row('车库灯带','免费切换灯光颜色',['琥珀','冰蓝','珊瑚','紫晶'].map((a,j)=>[a,h.theme!==j?()=>h.theme=j:null]))
 row('车漆 · '+specs[i].name,state.day<7?'第 7 天解锁':'点击颜色并关闭面板查看车身',['原厂','熔岩红','海湾蓝','松绿'].map((a,j)=>[a,state.day>=7?()=>v.paint=[null,0xc72926,0x2861ce,0x028457][j]:null]))
 row('极光 GT','第 30 天解锁，使用第三车位，与 GLE 分别保存进度。',[[h.reserve?h.active?'换回 GLE':'换上极光':'购买 4800 币',h.reserve||state.day>=30&&state.coins>=4800?swapSpecial:null]])
 }
 if(n===3){
 info('今日 · '+objective()[0]+'（准时完成 +150 金币）\n本周 · 完成路遇任务 '+s.weekly+' / 35　'+(s.weekPaid?'奖励已发放':'奖励 700 金币、10 零件'))
 for(let [name,desc,target,count] of badges)row(name,desc,[[s.unlocked.includes(name)?'✓ 已领取':Math.min(count(s),target)+' / '+target]],s.unlocked.includes(name)?'#ffcf43':'white')
 }
 if(n===4){
 info('当前能源费 '+costRate()+' 金币 / 公里　·　每日准时送达工资 180 金币\n最近 14 笔收支，包含结算和购买记录。')
 for(const a of s.ledger)row('第 '+a.day+' 天 · '+a.car,a.expense||('通勤 '+a.income+'　工资 '+a.salary+'　奖励 '+a.bonus+'　能源 −'+a.fuel),[[(a.net>=0?'+':'')+a.net]],a.net>=0?'#7de3c2':'#ff906d')
 }
 if(!modal.open)modal.showModal()
}
