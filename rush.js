'use strict'
// Scores, timers and pursuit actors belong to this trip. Only equipment and records persist.
const tuning=[
 ['冷却机匣','降低机枪热量，提高射速'],['高爆弹仓','扩大火炮冲击范围，缩短装填'],['聚能透镜','加快激光蓄力，提升贯穿伤害'],['制导芯片','每级增加一个导弹锁定目标']
]
const rushRanks=['D','C','B','A','S','SS','SSS']
function rankIndex(p){return [250,650,1300,2200,3600,5500].filter(n=>p.run.points>=n).length}
function scoreRun(p,label,points,energy=0){
 const r=p.run
 r.chain=p.t<r.until?r.chain+1:1
 r.until=p.t+6;r.best=Math.max(r.best,r.chain)
 const gain=Math.round(points*Math.min(3,1+.25*(r.chain-1))*(p.meters-r.clean>=200?2:1))
 r.points+=gain;r.toast=label+'  +'+gain;r.flash=p.t+2.1
 p.charge=Math.min(100,p.charge+energy)
}
function runResult(p){
 const r=p.run,rank=rankIndex(p)
 if(!r.result){
 const bonus=rank*40,parts=Math.floor(rank/2)
 p.coins+=bonus;p.parts+=parts
 state.highRun=Math.max(state.highRun||0,r.points)
 r.result=rushRanks[rank]+'  ·  '+r.points+' 分　最高 '+r.best+' 连击　评级奖励 '+bonus+' 金币 / '+parts+' 零件\n'
 }
 return r.result
}
function slowTime(p,duration){
 p.run.slow=Math.max(p.run.slow,duration)
}
function quip(p,event){
 const r=p.run
 if(p.roam||p.stage===2&&!p.night||p.night&&!p.family||p.t<r.chat||p.t<p.speech)return
 if(!p.night&&family20(p,event))return
 const child=p.night?p.child:p.stage===0
 const text={
 brake:['爸爸，我的铅笔滚到座位下面了！','你驾照到底怎么考的？'],
 drift:['爸爸再甩一次！','咖啡差点全洒了！'],
 fire:['这车能参加机器人比赛了！','你什么时候给车装的这个？'],
 jam:['第一节是数学，可以慢点。','前面好像能绕过去。'],
 jump:['起飞啦！','下次起飞前叫我系紧安全带！'],
 pass:['哇！刚才差一点点！','给后视镜留点位置！'],
 hit:['这车比我年纪还大吧？','这车还没还完贷款呢！']
 }[event]
 say((child?'孩子　':'老婆　')+text[child?0:1],2.3);r.chat=p.t+7
}
function setupRun(p){
 const root=p.battle.root
 const r=p.run={points:0,chain:0,best:0,until:0,flash:0,chat:0,clean:0,slow:0,heat:0,rockets:[],cd:{},mods:current().arsenal||[0,0,0,0],nextRamp:0,nextWave:230,phase:0,hp:p.hp}
 r.ramp=group(root);r.ramp.visible=false
 const deck=box(r.ramp,0x25384c,0,.53,0,4,.18,6.1)
 deck.rotation.x=-.17
 for(const s of [-1,1]){
 box(r.ramp,yellow,s*1.91,.65,0,.16,.13,6.1).rotation.x=-.17
 for(let j=-1;j<=1;j++){
 const stripe=box(r.ramp,cyan,s*.72,.75+j*.23,j*1.36,1.76,.06,.28)
 stripe.rotation.order='XYZ';stripe.rotation.x=-.17;stripe.rotation.y=s*.52
 }
 }
 r.saws=group(root);r.saws.visible=false
 for(const s of [-1,1]){
 const wheel=group(r.saws,s*.64,0,0)
 cyl(wheel,chrome,0,0,0,.55,.095)
 for(let j=0;j<6;j++)box(wheel,trim,0,0,0,.19,.08,1.31).rotation.y=j*PI/6
 cyl(wheel,yellow,0,.061,0,.2,.09)
 }
}
function rampTick(p){
 const r=p.run,g=r.ramp
 if(!g.visible&&p.meters>=r.nextRamp){
 const {dx,dz}=roadFrame(p.a)
 const ahead=p.x*dx+p.z*dz
 const u=Math.ceil((ahead-35)/200)*200+87
 const cross=near(-dz*p.x+dx*p.z)+8
 const x=u*dx-dz*cross,z=u*dz+dx*cross
 if(Math.max(Math.abs(x),Math.abs(z))<1010){
 g.position.set(x,.035,z);g.rotation.y=Math.atan2(dx,dz);g.visible=true
 r.rampDir={dx,dz}
 }
 }
 if(g.visible){
 const {dx,dz}=r.rampDir,x=p.x-g.position.x,z=p.z-g.position.z
 const forward=x*dx+z*dz,aligned=Math.sin(p.a)*dx-Math.cos(p.a)*dz>.83
 if(Math.hypot(x,z)>260||forward>9||Math.abs(x*dz-z*dx)>38){g.visible=false;r.nextRamp=p.meters+45}
 else if(aligned&&Math.abs(x*dz-z*dx)<2.25&&Math.abs(forward)<2.8&&p.v>10&&p.y<.6){
 highlight25(p,4);p.jump=p.t;r.launch=p.meters;g.visible=false;r.nextRamp=p.meters+165
 tone(670);quip(p,'jump')
 }
 }
 if(r.launch!=null&&p.t-p.jump>=1.6){
 const length=Math.round(p.meters-r.launch);r.launch=null
 p.bump=p.t;p.kick=.36
 if(length>10)scoreRun(p,'飞跃 '+length+' m',300,35)
 }
}
function drivingMoves(p,dt){
 const r=p.run
 if(p.hp<r.hp-.001){r.damaged=true;r.clean=p.meters;r.until=0;r.lastPass=null;r.chain=0}
 r.hp=p.hp
 if(keys.s&&p.v>13)quip(p,'brake')
 if(p.slideMeters>4)quip(p,'drift')
 if(p.boost>p.t&&p.v>8&&p.t>=(r.flame||0)){
 r.flame=p.t+.06
 for(const s of [-1,1]){
 const obj=box(city,cyan,p.x-Math.sin(p.a)*2.55+s*.62*Math.cos(p.a),p.ground+p.y+.32,p.z+Math.cos(p.a)*2.55+s*.62*Math.sin(p.a),.09,.07,.85)
 obj.rotation.y=-p.a;fx.push({obj,t:0,duration:.15})
 }
 }
 if(keys.w&&p.v<2&&p.t>=r.chat&&actors.filter(o=>o.id<5&&dist(o,p)<17).length>=2)quip(p,'jam')
 if(p.v<11||p.y>.65||p.hit>p.t)return
 for(const o of p.real?p.real.cars:actors){
 if(o.person||p.real&&Math.abs(o.obj.position.y-p.ground)>2)continue
 if(o.id>=5||o.slide||o.fly||o.scored||dist(o,p)>14)continue
 const x=o.x-p.x,z=o.z-p.z,front=x*Math.sin(p.a)-z*Math.cos(p.a),side=x*Math.cos(p.a)+z*Math.sin(p.a)
 const parallel=Math.cos(o.a-p.a)
 if(front>1&&Math.abs(parallel)>.89){o.passStart=p.t;o.passHP=p.hp;o.passHeading=p.a}
 if(!(o.passStart>=p.t-1.4)||front>0||front< -2.6)continue
 o.scored=true
 const gap=Math.abs(side)-specs[state.car].w-(o.half>2.3?1.22:.98)
 if(Math.abs(angle(p.a-o.passHeading))>.45||p.hp<o.passHP||gap<=0||gap>4||touching(o,p,dist(o,p)))continue
 if(gap<1.25){
 const twin=r.lastPass&&p.t-r.lastPass.t<.38&&side*r.lastPass.side<0
 scoreRun(p,twin?'极限穿插':'极限擦车',twin?400:100,twin?50:22)
 if(twin){slowTime(p,.55);quip(p,'pass')}
 r.lastPass=twin?null:{t:p.t,side}
 }else if(parallel>.9)scoreRun(p,'高速超车',150,16)
 }
}

// Encounters share the normal damage, collision and incoming attack systems.
function wavePosition(p,offset,lane){
 let {dx,dz}=roadFrame(p.a)
 const cross=near(-dz*p.x+dx*p.z),u=p.x*dx+p.z*dz
 if(Math.abs(u+offset)>994)offset=-offset
 return [dx*(u+offset)-dz*(cross+lane),dz*(u+offset)+dx*(cross+lane)]
}
function armorBoss(o){
 const armor=group(o.obj),charcoal=metallic(0x343244,.75,.35)
 const lava=solid(0xff5624)
 for(const s of [-1,1]){
 const plate=group(armor,s*1.29,2.69,.46)
 box(plate,charcoal,0,0,0,.96,1.06,2.36,.18)
 for(let j=0;j<3;j++){
 box(plate,lava,0,.44-j*.28,1.19,.69,.072,.06)
 box(plate,trim,s*.44,.33-j*.34,0,.23,.18,1.91,.045)
 }
 const horn=mesh(armor,cached(geos,'boss-horn',()=>new T.ConeGeometry(.29,1.71,7)),charcoal,s*1.04,4.53,.14)
 horn.rotation.z=-s*.52
 box(armor,charcoal,s*.58,3.9,1.07,1.08,.31,.33,.08).rotation.z=s*.24
 box(armor,yellow,s*.52,3.68,1.14,.63,.125,.16).rotation.z=s*.24
 for(let k=0;k<3;k++)box(armor,0xe7ddc6,s*(.12+k*.23),3.04,1.17,.12,.23,.12,.04)
 box(armor,charcoal,s*.55,.68,0,.82,.92,1.14,.11)
 }
 box(armor,charcoal,0,1.95,.8,2.12,1.65,.28,.16)
 ring(armor,lava,0,2,1,.57,.082)
 o.core=mesh(armor,cached(geos,'boss-core',()=>new T.IcosahedronGeometry(.41,1)),yellow,0,2,1.02)
 o.rage=group(armor);o.rage.visible=false
 for(let i=0;i<10;i++){
 const a=i*PI/5
 box(o.rage,red,Math.sin(a)*.79,2+Math.cos(a)*.79,1.04,.085,.28,.06).rotation.z=-a
 }
}
function summon(p){
 const r=p.run
 if(r.phase===2&&r.boss&&!r.boss.fly&&actors.includes(r.boss)){
 say(r.boss.guard+' · '+beasts20[r.boss.variant][2],2);return
 }
 if(r.phase>=2&&p.t<r.repeat)return
 if(!r.phase||r.phase>=2){
 for(let i=0;i<3;i++){
 const o=spawn(...wavePosition(p,38+i*14,[3,-3,8][i]),4,p.a+PI)
 o.raider=true;o.half=2.2;o.attack=p.t+2.6+i*.7;o.maxHP=o.hp=125
 const skin=o.obj.children.find(q=>q.material?.vertexColors)
 o.skin=skin;skin.geometry=skin.geometry.clone()
 const c=skin.geometry.attributes.color
 for(let n=0;n<c.count;n++)c.setXYZ(n,.022,.032,.05)
 box(o.obj,red,0,1.9,0,1.22,.14,.32)
 for(let j of [-1,1])box(o.obj,yellow,j*.61,.85,2.21,.44,.12,.09)
 }
 r.phase=1;r.nextWave=p.meters+330;r.bossAt=p.t+32
 say('黑甲车队拦截！Q 锁定导弹 · E 电磁脉冲',3)
 }else{
 const o=spawn(...wavePosition(p,p.arena.mode==="boss"?33:53,0),6,p.a+PI)
 o.boss=true;o.guard='赤焰巨兽';o.hp=o.maxHP=920;o.giant=2.5;o.born=p.t;o.attack=p.t+2.7
 o.aura=ring(o.obj,red,0,.2,0,2.45,.09,'y')
 armorBoss(o)
 const index=p.arena.mode==='boss'?p.arena.kills:p.stage===0&&remaining(p)<160?5:p.stage===1&&remaining(p)<160?6:(state.day-1+p.arena.kills)%7
 decorate20(o,index)
 r.boss=o;r.phase=2;r.nextWave=Infinity;r.repeat=Infinity
 say(o.guard+' · '+beasts20[index][2]+'，避开红圈！',3)
 }
}
function chaseRaider(p,o,dt){
 const d=dist(p,o)
 const goal=Math.atan2(p.x-o.x,o.z-p.z)
 o.a=angle(o.a+clamp(angle(goal-o.a),-dt*2.6,dt*2.6))
 o.speed+=((d>17?Math.min(26,9+d*.28):3)-o.speed)*Math.min(1,dt*3)
 const x=o.x+Math.sin(o.a)*o.speed*dt,z=o.z-Math.cos(o.a)*o.speed*dt
 if(Math.abs(x-near(x))<12||Math.abs(z-near(z))<12){o.x=x;o.z=z}
 else if(Math.abs(o.x-near(o.x))<12)o.z-=Math.cos(o.a)*o.speed*dt
 else o.x+=Math.sin(o.a)*o.speed*dt
 o.obj.rotation.y=PI-o.a
}
function warningShot(p,o,x,z,delay=0){
 const b=p.battle
 const mark=ring(b.root,red,x,.16,z,4.4,.14,'y')
 const orb=mesh(b.root,cached(geos,'orb',()=>new T.IcosahedronGeometry(.52,1)),solid(0xff5a27))
 b.warnings.push({x,z,mark,orb,source:o,t:p.t+delay})
}
function killBonus(p,o){
 award20(p,o)
 if(!o.rewarded&&p.storm){
 const s=p.storm
 s.kills++;highlight25(p,o.boss?6:o.block?4:3)
 s.danger=Math.min(119,s.danger+(o.block?26:o.id<5?12:4))
 if(book25().child>=3)p.charge=Math.min(100,p.charge+9)
 }
 if(o.block||o.rewarded)return
 o.rewarded=true
 const r=p.run
 scoreRun(p,o.boss?'巨兽击破':o.raider?'拦截解除':o.id<5?'车辆击毁':'清障',o.boss?1600:o.raider?350:o.id<5?80:130,8)
 if(o.boss){p.coins+=450;p.parts+=6;r.repeat=p.t+30;r.cd.h=r.repeat;o.aura.visible=false
 for(const s of [-1,1])blast(o.x+2*s,4,o.z,0xff8822,2.5)
 playEffect('blast',.86,o);slowTime(p,1.35)}
 else if(o.raider){p.coins+=45;slowTime(p,.36)}
 if(r.salvo!=null)r.salvo++
}
function detachPart(p,o,local,force){
 const side=Math.sign(local.x)||1,end=Math.sign(local.z)||1
 const tire=local.y<.69&&Math.abs(local.z)>.8
 const part=tire?'tire':local.y>1.17?'glass':Math.abs(local.z)>1.76?'bumper':'door'
 o.broken??=new Set()
 function lose(type){
 if(o.broken.has(type))return
 o.broken.add(type)
 const g=group(city,...o.obj.localToWorld(local.clone()).toArray())
 const col=o.raider?0x172333:[0xf4b832,0x467cab,0xf3f4f0,0xe3563d,0x82bfa6][o.id]
 if(type==='glass'){
 for(let j=0;j<9;j++){
 const shard=box(city,0x91dffa,...g.position.toArray(),.09,.14,.03)
 fx.push({obj:shard,t:0,duration:.6,fragment:new V(rand(9)-4.5,rand(5),rand(9)-4.5)})
 }
 }else if(type==='tire'){
 cyl(g,rubber,0,0,0,.37,.23,'x')
 cyl(g,chrome,0,0,0,.22,.25,'x')
 if(o.cruise)o.cruise*=.38
 o.speed*=.5
 }else if(type==='door'){
 box(g,col,0,0,0,.09,.64,1.12)
 box(g,0x2b4351,0,.5,0,.065,.44,1.08)
 }else box(g,trim,0,0,0,1.86,.26,.21,.07)
 g.rotation.y=o.obj.rotation.y
 fx.push({obj:g,t:0,duration:1,fragment:new V(side*4,5+force*2,end*3)})
 // Sink the matching vertices of the private traffic mesh into the damaged shell.
 const {position:v,color:c}=o.skin.geometry.attributes
 for(let j=0;j<v.count;j++){
 const x=v.getX(j),y=v.getY(j),z=v.getZ(j)
 if(type==='tire'&&side*x>.72&&end*z>.83&&y<.79){v.setX(j,x*.55);v.setY(j,y*.6)}
 if(type==='glass'&&y>1.13&&y<1.74)c.setXYZ(j,.009,.013,.017)
 if(type==='door'&&x*side>.85&&Math.abs(z)<1.08){v.setX(j,x*.78);c.setXYZ(j,.02,.024,.03)}
 if(type==='bumper'&&end*z>1.95&&y<1.1)v.setZ(j,z*.78)
 }
 }
 if(force>.36||o.hp<o.maxHP*.65||tire)lose(part)
 if(!o.hp){lose('door');lose('glass');lose('bumper');lose('tire')}
}
function shockwave(p,end,radius){
 const wave=mesh(city,cached(geos,'shock',()=>new T.TorusGeometry(1,.024,6,48)),solid(0xffaf56),end.x,.33,end.z)
 wave.rotation.x=PI/2;fx.push({obj:wave,t:0,duration:.42,radius})
 for(const o of actors){
 if(o.id>=5||o.fly)continue
 const d=Math.hypot(o.x-end.x,o.z-end.z)
 if(d>radius)continue
 const a=Math.atan2(o.x-end.x,end.z-o.z)
 if(!o.slide){shove(o,a,Math.sign(Math.sin(a)),15-d);o.recontact=p.t+.5}
 const speed=(radius-d)*(o.kind==='bus'?.55:1.45)
 o.slide.vx+=Math.sin(a)*speed;o.slide.vz-=Math.cos(a)*speed
 o.rollPower=speed;o.rollStart=p.t
 }
}

function activateSkill(key){
 if(!trip||trip.real||trip.racing||modal.open)return
 const p=trip,r=p.run
 if(key==='c'){fireInput.shell=true;return}
 if(key==='h'){if(!['boss','survive'].includes(p.arena?.mode))summon(p);return}
 if(p.t<r.cd[key])return
 const nearby=actors.filter(o=>o.id!==8&&!o.fly&&!o.wreck&&dist(p,o)<54)
 if(key==='t'){slowTime(p,2.4);r.cd.t=p.t+12}
 if(key==='e'){
 p.storm.ice=p.t+5;p.storm.danger=Math.max(0,p.storm.danger-25)
 pulse(0x48eaff,54);r.cd.e=p.t+14
 for(const o of nearby)o.ice=p.t+(o.boss?1.5:5)
 playEffect('laser',.35);say('电磁脉冲 · 近处目标瘫痪',1.5)
 }
 if(key==='g'){
 p.storm.gravity=p.t+5
 const {dx,dz}=roadFrame(p.a),x=p.x+dx*22,z=p.z+dz*22
 r.cd.g=p.t+11
 const v=mesh(city,cached(geos,'vortex',()=>new T.TorusGeometry(1,.032,6,48)),solid(0xc593ff),x,1,z)
 v.rotation.x=PI/2;fx.push({obj:v,t:0,radius:14,duration:.52})
 for(const o of nearby)if(o.id<5){
 o.slide={vx:(x-o.x)*1.75,vz:(z-o.z)*1.75,age:0,chain:2,spin:2}
 o.speed=0;o.recontact=p.t+.5
 }
 playEffect('laser',.45);say('引力炮 · 车群聚拢',1.6)
 }
 if(key==='f'){r.saw=p.t+5;r.cd.f=p.t+13;tone(370);say('电锯保险杠 · 5 秒',1.5)}
 if(key==='q'){
 const targets=actors.filter(o=>!o.wreck&&!o.fly&&o.id!==8&&dist(o,p)<118)
 const weight=o=>dist(o,p)-(o.raider||o.guard?120:0)
 targets.sort((a,b)=>weight(a)-weight(b))
 if(!targets.length){say('射程内暂无目标',1.2);return}
 r.cd.q=p.t+7
 targets.slice(0,3+r.mods[3]+(book25().child>=2?2:0)).forEach((o,i)=>{
 const obj=group(p.battle.root,p.x,p.y+2,p.z)
 cyl(obj,chrome,0,0,0,.15,1.3,'z')
 cyl(obj,red,0,0,.61,.16,.21,'z')
 box(obj,yellow,0,0,-1,.1,.1,.98)
 r.rockets.push({o,obj,cold:p.storm.ice>p.t,age:0,offset:i-1})
 })
 playEffect('burst',.45)
 }
}
function runTick(p,dt){
 const r=p.run
 rampTick(p);drivingMoves(p,dt)
 if((!r.phase&&p.meters>=r.nextWave)||(r.phase===1&&(p.meters>=r.nextWave||p.t>=r.bossAt)))summon(p)
 const boss=r.boss
 if(boss&&!boss.fly){
 boss.core.rotation.y+=dt*3
 boss.core.scale.setScalar(1+.15*Math.sin(p.t*9))
 if(boss.hp<=460&&!boss.rage.visible){
 boss.rage.visible=true;say('巨兽狂暴！多重攻击，冲出红圈',2)
 }
 }
 if(boss&&!boss.fly&&dist(p,boss)>158){
 boss.fly=.01;boss.heading=p.a;boss.side=1;r.repeat=p.t+12;r.cd.h=r.repeat
 if(p.arena.mode==='boss')p.arena.due=p.t+2
 say(p.arena.mode==='boss'?'巨兽即将重新追上你！':'已甩开巨兽 · 12 秒后可按 H 再战',2)
 }
 const b=p.battle
 r.heat=Math.max(0,r.heat-dt*(r.overheat?42:fireInput.held?5:29))
 if(r.overheat&&r.heat<=15)r.overheat=false
 r.saws.visible=p.t<r.saw
 if(r.saws.visible){
 r.saws.position.set(p.x+Math.sin(p.a)*2.6,p.y+.63,p.z-Math.cos(p.a)*2.6)
 r.saws.rotation.y=-p.a
 for(const wheel of r.saws.children)wheel.rotation.y+=dt*31
 for(const o of actors)if(o.id!==8&&!o.fly&&!o.wreck&&dist(o,r.saws.position)<3&&!(o.sawn>p.t)){
 o.sawn=p.t+.2;strike(p,o,55);playEffect('scrape',.32,o)
 }
 }
 for(let i=r.rockets.length-1;i>=0;i--){
 const m=r.rockets[i],{obj,o}=m
 m.age+=dt
 const target=new V(o.x,o.boss?4:1.2,o.z)
 const delta=target.clone().sub(obj.position),d=delta.length()
 if(o.fly||o.wreck||!actors.includes(o)||m.age>4||d<2.1){
 b.root.remove(obj);r.rockets.splice(i,1)
 if(!o.fly&&!o.wreck&&actors.includes(o)&&d<2.1){
 if(m.cold){o.ice=p.t+4;combo25(p,2)}
 strike(p,o,m.cold?182:132,target);blast(...target.toArray(),0xff6d27,1.35);playEffect('blast',.47,o)
 }
 continue
 }
 if(m.age<.27){delta.y+=d*1.4;delta.x+=d*m.offset*.45}
 obj.lookAt(obj.position.clone().add(delta))
 obj.position.addScaledVector(delta.normalize(),Math.min(d,dt*62))
 }
}
function beamCharge(p){return clamp((p.t-p.run.charging)/[1.25,1,.78][p.run.mods[2]],0,1)}
function beginBeam(){
 if(!trip||trip.real||trip.racing||modal.open||trip.run.cd.l>trip.t||trip.run.charging!=null)return
 trip.run.charging=trip.t;tone(520)
}
function endBeam(){
 if(!trip||trip.run.charging==null)return
 if(!modal.open)trip.run.beam=beamCharge(trip)
 trip.run.charging=null
}
function beamShot(p,ray,targets){
 const r=p.run
 if(r.beam==null)return
 p.storm.laser=p.t+5
 const power=r.beam;r.beam=null;r.cd.l=p.t+2.8
 const start=p.battle.gun.localToWorld(new V(0,0,1))
 let length=ray.direction.y<0?Math.min(145,-ray.origin.y/ray.direction.y):145
 const hits=[]
 for(const {o,h,dx,dz} of targets){
 const box=new T.Box3(new V(o.x-dx,0,o.z-dz),new V(o.x+dx,h,o.z+dz))
 const v=ray.intersectBox(box,new V())
 if(!v)continue
 const d=v.distanceTo(ray.origin)
 hits.push({d,v,o})
 }
 for(const {d,v,o} of hits.sort((a,b)=>a.d-b.d)){
 if(d>length)break
 strike(p,o,Math.round((p.arena.powers.laser?155:35)+power*(180+r.mods[2]*25)),v)
 if(o.id<5&&o.skin){
 const spot=o.obj.worldToLocal(v.clone())
 spot.x=clamp(spot.x,-1,1);spot.y=clamp(spot.y,.35,1.55)
 spot.z=clamp(spot.z,-(o.half||2.2),o.half||2.2)
 if(!o.cut)o.cut=box(o.obj,solid(0xffcc42),0,0,0,.14,.14,.14)
 o.cut.position.copy(spot);o.cut.rotation.z=-.52
 o.hot=p.t+1.7+power
 }
 blast(v.x,v.y,v.z,0x64ffff,.42)
 if(o.block||power<.32){length=d;break}
 }
 const end=ray.at(length,new V())
 const beam=rod(city,solid(0x53faff),start.toArray(),end.toArray(),.05+power*.14)
 fx.push({obj:beam,t:0,duration:.21})
 playEffect('laser',.85)
}
function fireFeedback(p,cannon,muzzle,end){
 const r=p.run
 if(cannon){
 r.salvo=0;p.kick=.8;p.bump=p.t
 const dir=end.clone().sub(muzzle).normalize()
 p.v-=1.75*(dir.x*Math.sin(p.a)-dir.z*Math.cos(p.a))
 p.sway-=1.5*(dir.x*Math.cos(p.a)+dir.z*Math.sin(p.a))
 quip(p,'fire')
 }else{
 r.heat=Math.min(100,r.heat+[7.2,6.3,5.4][r.mods[0]]*(p.arena.powers.rapid?.5:1))
 if(r.heat>=100)r.overheat=true
 const shell=cyl(city,0xe8ac45,...muzzle.toArray(),.035,.14)
 fx.push({obj:shell,t:0,duration:.72,fragment:new V(3*Math.cos(p.a),2,3*Math.sin(p.a))})
 }
}
canvas.addEventListener('pointerdown',e=>{if(e.button===1&&trip){e.preventDefault();beginBeam()}})
window.addEventListener('pointerup',e=>{if(e.button===1)endBeam()})
canvas.addEventListener('auxclick',e=>{if(trip)e.preventDefault()})


const arsenal=document.createElement('div')
arsenal.id='arsenal'
$('hud').append(arsenal)
const skillNames={q:'导弹',e:'脉冲',f:'电锯',g:'引力',t:'慢放',h:'挑战',l:'激光',c:'火炮'}
for(const [key,name] of Object.entries(skillNames)){
 const btn=document.createElement('button')
 btn.innerHTML='<b>'+key.toUpperCase()+'</b><span>'+name+'</span>'
 btn.title=key==='l'?'按住蓄力，松开发射':name
 btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);if(trip&&e.pointerType==='touch'){
 if(key==='c')trip.assistShot=true
 if(key==='l')trip.assistBeam=true
 }
 if(key==='l')beginBeam();else activateSkill(key)}
 if(key==='l'){btn.onpointerup=endBeam;btn.onpointercancel=releaseFire}
 arsenal.append(btn)
}
canvas.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch'||!trip||modal.open)return
 if(trip.real)return
 canvas.setPointerCapture(e.pointerId);pointGun(e)
 trip.aimFinger=e.pointerId;trip.locked=null
 fireInput.tap=fireInput.held=true
})
canvas.addEventListener('pointermove',e=>{if(trip?.aimFinger===e.pointerId&&fireInput.held)pointGun(e)})
canvas.addEventListener('lostpointercapture',e=>{
 if(trip?.aimFinger!==e.pointerId)return
 trip.aimFinger=null
 if(gunPointer===null)fireInput.held=false
})
function drawRush(p,c,w,h,x,y){
 const r=p.run,b=p.battle,small=w<=760||h<560
 const rank=rushRanks[rankIndex(p)]
 c.save()
 const width=small?112:166,left=w*.97-width,top=small?(h<500?114:131):h*.04+182
 function card(x,y,width,height){
 c.fillStyle='#091729e8';c.beginPath();c.roundRect(x,y,width,height,8);c.fill()
 }
 card(left,top,width,small?42:58)
 c.fillStyle='#ffcd40';c.font='italic 900 '+(small?18:24)+'px Arial';c.textAlign='left'
 c.fillText(rank,left+8,top+(small?19:27))
 c.font='bold '+(small?12:17)+'px Arial';c.textAlign='right';c.fillStyle='white'
 c.fillText(r.points.toLocaleString(),left+width-9,top+(small?18:26))
 c.fillStyle='#72ede0';c.font='bold '+(small?10:12)+'px sans-serif'
 c.fillText((r.slow>0?'慢动作':p.meters-r.clean>=200?'无伤 ×2':'驾驶评分')+'  ·  '+(r.until>p.t?r.chain:0)+' 连击',left+width-8,top+(small?33:45))
 c.fillRect(left+6,top+(small?38:52),(width-12)*clamp((r.until-p.t)/6,0,1),2)
 c.textAlign='center'
 if(p.t<r.flash){
 c.textAlign='right';c.font='bold '+(small?12:16)+'px sans-serif'
 c.strokeStyle='#101829';c.lineWidth=4;c.strokeText(r.toast,w*.97,top+(small?58:80))
 c.fillStyle='#ffdc62';c.fillText(r.toast,w*.97,top+(small?58:80))
 }
 c.textAlign='center'
 if(r.ramp.visible){
 const d=dist(p,r.ramp.position)
 const v=r.ramp.position.clone().add(new V(0,2.4,0)).project(camera)
 if(d<86&&d>10&&Math.abs(v.z)<1&&Math.abs(v.x)<.87&&Math.abs(v.y)<.85){
 const u=w*(1+v.x)*.5,t=h*(1-v.y)*.5
 card(u-46,t-12,92,21)
 c.fillStyle=p.v>10?'#6bfff3':'#ffdc62'
 c.font='bold 11px sans-serif';c.fillText('飞跃  '+Math.ceil(d)+' m',u,t+3)
 }
 }
 if(r.slow>0){
 c.strokeStyle='#67e7ff8c';c.lineWidth=6;c.strokeRect(0,0,w,h)
 }
 for(const m of r.rockets){
 const v=new V(m.o.x,m.o.boss?4:1.2,m.o.z).project(camera)
 if(Math.abs(v.z)>1)continue
 const u=w*(1+v.x)*.5,t=h*(1-v.y)*.5
 c.strokeStyle='#ffaf52';c.lineWidth=2
 c.strokeRect(u-15,t-15,30,30)
 }
 if(r.boss?.hp>0&&!r.boss.fly){
 const boss=r.boss,bw=Math.min(295,w*.56),by=w<650?174:8
 card((w-bw)/2,by,bw,31)
 c.fillStyle='#ffddbc';c.font='bold 12px sans-serif'
 c.fillText((boss.hp<=460?'狂暴 · ':'')+boss.guard+'  '+boss.hp+' / 920',w/2,by+15)
 c.fillStyle='#fa4f42';c.fillRect((w-bw)/2+6,by+21,(bw-12)*boss.hp/920,5)
 }
 const ready=b.reload<=p.t
 if(r.heat||r.charging!=null){
 c.lineWidth=3;c.strokeStyle=r.charging!=null?'#58f4ff':r.heat>75?'#ff583f':'#fdd563'
 c.beginPath();c.arc(x,y,21,-PI/2,-PI/2+tau*(r.charging!=null?beamCharge(p):r.heat/100));c.stroke()
 }
 if(r.overheat||!ready||r.charging!=null){
 const label=r.charging!=null?'蓄力 '+Math.floor(beamCharge(p)*100)+'%':r.overheat?'机枪过热':'装填 '+(b.reload-p.t).toFixed(1)+'s'
 card(x-42,y+26,84,22);c.fillStyle='#fff';c.fillText(label,x,y+41)
 }
 let n=0
 for(const key in skillNames){
 const btn=arsenal.children[n++],left=(key==='c'?b.reload:r.cd[key]||0)-p.t
 const label=key==='h'&&r.phase===1?'巨兽':skillNames[key]
 const text=left>0&&!small?Math.ceil(left)+'s':label
 const tag=small?(left>0?Math.ceil(left)+'s':''):key.toUpperCase()
 if(btn.firstChild.textContent!==tag)btn.firstChild.textContent=tag
 if(btn.lastChild.textContent!==text)btn.lastChild.textContent=text
 btn.classList.toggle('cool',left>0)
 }
 c.restore()
}
