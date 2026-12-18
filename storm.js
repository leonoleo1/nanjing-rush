'use strict'
const fleet25=[
 ['金陵 GT','尾翼跑车',0xffb42b,750,1.24,1.29,2.21],
 ['玄武巡防','防撞装甲',0x425960,1100,.98,1.82,2.36],
 ['秦淮急救','随行维修',0xeff5ff,1450,1.05,1.92,2.49],
 ['龙蟠电驱','氮气回充',0x148cb5,1800,1.19,1.41,2.33],
 ['赤龙消防','灭火重卡',0xaf2024,2250,.94,2.03,2.65]
].map(([name,info,color,price,driveScale,h,l],i)=>({
 ...arcadeSpecs[0],name,info,color,price,driveScale,h,l,badge:'NJ '+(i+1),plate:'苏A·V250'+i,
 belt:h>1.7?1.16:.88,w:h>1.7?1.1:1.01,front:1.12,back:-l+.18,top:.49,end:h>1.7?-l+.33:-1.14,
 wheel:h>1.7?.42:.34,axle:l*.63,stats:[[5,5,2],[3,4,5],[4,4,4],[5,4,3],[3,3,5]][i]
}))
const models25=[]
function book25(){return state.storm??={slot:-1,cars:{},child:0,wife:0,stock:0,base:0,rescued:0}}
function install25(i){
 const s=specs[0]=fleet25[i]
 if(!models25[i]){
 const g=models25[i]=vehicle(0)
 for(const sign of [-1,1]){
 if(i===0){
 box(g,trim,.68*sign,1.14,-2,.07,.53,.21)
 box(g,trim,0,1.39,-2,2.16,.09,.37)
 }else if(i===1){
 box(g,trim,sign*.99,.75,0,.24,.64,3.25,.06)
 for(let j=-2;j<=2;j++)box(g,chrome,sign*1.12,.77,j*.53,.06,.29,.08).rotation.x=.4
 box(g,trim,0,.76,2.43,2.2,.42,.31)
 }else if(i===3){
 box(g,cyan,sign*1.01,.38,0,.05,.068,3.5)
 box(g,cyan,0,.72,-2.36,1.78,.055,.043)
 }else{
 box(g,sign>0?red:cyan,sign*.42,s.h+.13,0,.76,.2,.25,.05)
 if(i===2){
 box(g,red,sign*1.09,.78,0,.05,.12,4)
 box(g,red,sign*1.1,.78,0,.06,.64,.12)
 }else{
 box(g,chrome,sign*.44,s.h+.3,-.41,.08,.09,3.52)
 for(let j=0;j<10;j++)box(g,chrome,0,s.h+.31,1.2-j*.35,.89,.06,.06)
 }
 }
 }
 }
 const model=models25[i]
 if(display[0]!==model){roofScene.remove(display[0]);display[0]=model;roofScene.add(model);model.position.x=-spacing;model.rotation.y=-.67}
}
function switch25(i){
 const b=book25()
 if(b.slot===i)return
 if(i>=0&&!b.cars[i]){
 const price=fleet25[i].price
 if(state.coins<price)return
 state.coins-=price;b.cars[i]=makeVehicle()
 }
 if(b.slot<0)b.original=state.vehicles[0]
 else b.cars[b.slot]=state.vehicles[0]
 state.vehicles[0]=i<0?b.original:b.cars[i]
 if(i<0)delete b.original
 else delete b.cars[i]
 b.slot=i;select(0)
}
const combos25=['机枪 + 激光 · 电磁连射','火炮 + 引力 · 黑洞炸弹','脉冲 + 导弹 · 冰封追踪','电锯 + 氮气 · 超级粉碎','暴雨 + 机枪 · 连锁闪电','火炮 + 龙卷风 · 烈焰风暴','护盾 + 撞击 · 无敌冲锋']
function hub25(){
 const b=book25()
 modal.className='arena20'
 modal.innerHTML='<div class="shophead"><h2>末日基地 · Lv.'+b.base+'</h2><button class="secondary">返回大厅</button></div><p>金币 '+state.coins+'　物资 '+b.stock+'　累计救援 '+b.rescued+' 人</p><div class="modes20"></div><h3>组合技 · 前一技能释放后 5 秒内衔接</h3><p>'+combos25.join('　 /　 ')+'</p>'
 modal.querySelector('button').onclick=()=>{modal.close();menu20()}
 const panel=modal.querySelector('.modes20')
 function card(name,hint,label,fn,locked=false){
 const el=document.createElement('button')
 el.innerHTML='<b>'+name+'</b><em>'+label+'</em><small>'+hint+'</small>'
 el.disabled=locked
 el.onclick=()=>{const y=modal.scrollTop;fn();save();money();hub25();modal.scrollTop=y}
 panel.append(el)
 }
 const cost=3+b.base*3
 card('升级基地','每级额外 20 燃油，救援多得 1 物资',b.base===3?'已满级':cost+' 物资',()=>{b.stock-=cost;b.base++},b.base===3||b.stock<cost)
 for(const [key,name,list] of [['child','孩子 · 无人机',['侦察延长 8 秒','额外锁定两枚导弹','击毁获得氮气']],['wife','老婆 · 后勤',['支援多修 15 耐久','护盾延长 4 秒','每局一次紧急回溯']]]){
 const n=b[key],price=250*(n+1)
 card(name+' '+n+'/3',list[n]||'全部技能已启用',n===3?'已满级':price+' 金币',()=>{state.coins-=price;b[key]++},n===3||state.coins<price)
 }
 card('恢复一号车位','保留所有车辆和独立改装',b.slot<0?'原车在库':'换回',()=>switch25(-1),b.slot<0)
 fleet25.forEach((s,i)=>{
 const active=b.slot===i,owned=active||b.cars[i]
 card(s.name,s.info+' · 购入后停入一号位',active?'已上阵':owned?'换上':s.price+' 金币',()=>switch25(i),active||!owned&&state.coins<s.price)
 })
}
function boot25(p){
 const b=book25()
 p.storm={day:state.day,car:specs[state.car].name,van:state.car===0?b.slot:-1,fuel:100+20*b.base,rescue:0,danger:0,next:6,peak:0,kills:0,frames:[],sample:0,at:0,combo:new Set(),history:[],disaster:0}
 if(p.arena.mode==='rescue'){
 p.event=Infinity;p.run.nextWave=Infinity
 rescue25(p)
 }
}
function rescue25(p){
 const s=p.storm
 const sites=[[0,0,'东水关'],[-400,0,'夫子庙'],[-400,400,'中华门'],[-800,-200,'朝天宫']]
 p.goal=sites[s.rescue%4]
 marker.position.set(p.goal[0],0,p.goal[1])
 if(roadSign)marker.remove(roadSign)
 roadSign=decal(marker,p.goal[2]+' · 救援','#fff','#0878ad',0,7,0,13,3)
 say('赶往'+p.goal[2]+'救援，进入光圈补充燃油',3)
}
function combo25(p,i){
 const s=p.storm
 if(s.last===i&&s.until>p.t)return
 s.combo.add(i);s.last=i;s.until=p.t+2
 scoreRun(p,combos25[i].split(' · ')[1],110,5)
}
function stormHit25(p,target,point,cannon){
 const s=p.storm
 if(cannon){
 if(s.gravity>p.t){vortex20(p,point);combo25(p,1)}
 if(s.hazard?.kind===0&&dist(point,s.hazard)<16){s.hazard.fire=true;combo25(p,5)}
 }else if(target){
 if(s.laser>p.t){strike(p,target,18,point);combo25(p,0)}
 if(p.wet>.35&&!(s.arc>p.t)){
 s.arc=p.t+.42
 for(const o of actors.filter(o=>o!==target&&!o.fly&&!o.wreck&&o.id!==8&&dist(o,target)<19).slice(0,3)){
 const line=rod(city,cyan,point.toArray(),[o.x,1,o.z],.08)
 fx.push({obj:line,t:0,duration:.2});strike(p,o,35);combo25(p,4)
 }
 }
 }
}


function disaster25(p){
 const s=p.storm,kind=s.disaster++%4,[x,z]=wavePosition(p,40,2)
 const root=group(p.battle.root,x,0,z)
 const d=s.hazard={kind,x,z,root,start:p.t,pieces:[],...roadFrame(p.a)}
 say(['龙卷风过境 · 炮击风眼点燃旋风','陨石雨 · 躲开橙圈','地震 · 留意路面裂缝','机械舰队 · 躲避空袭'][kind],3)
 if(kind===0){
 const cone=mesh(root,cached(geos,'twister25',()=>new T.CylinderGeometry(6.65,.55,17,13,5,true)),cached(mats,'twister25',()=>new T.MeshLambertMaterial({color:0x587287,transparent:true,opacity:.68,side:T.DoubleSide,depthWrite:false})),0,8.5,0)
 d.cone=cone
 for(let j=0;j<16;j++){
 const m=ring(root,j%3?0x727d88:0xb4cddd,0,j*1.12,0,1+j*.37,.27,'y')
 m.rotation.x+=.09;d.pieces.push(m)
 }
 }else if(kind===1){
 for(let j=0;j<8;j++){
 const [u,v]=wavePosition(p,12+j*11,rand(16)-8)
 const mark=ring(root,solid(0xff7b28),u-x,.11,v-z,5,.14,'y')
 const rock=mesh(root,cached(geos,'meteor25',()=>new T.IcosahedronGeometry(1.46,0)),solid(0xff6e25),u-x,38,v-z)
 d.pieces.push({mark,rock,x:u,z:v,when:p.t+2+j*.76})
 }
 }else if(kind===3){
 const ship=group(root,0,13,0)
 box(ship,0x293f55,0,0,0,11,2,7,.4)
 for(const side of [-1,1])box(ship,cyan,side*4,-.9,0,1.5,.3,5)
 for(let j=0;j<3;j++)pursue25(p,4)
 }else{
 root.rotation.y=-p.a
 for(let j=0;j<32;j++){
 const m=box(root,j%3?0x211f20:0x673624,Math.sin(j*.9)*2,.09,30-j*2,2.6,.1,3.5)
 m.rotation.y=Math.sin(j)*.79;d.pieces.push(m)
 }
 }
}
function weather25(p,dt){
 const s=p.storm,d=s.hazard
 if(!d)return
 const t=p.t-d.start
 if(t>10){p.battle.root.remove(d.root);s.hazard=null;return}
 if(!d.kind){
 d.x-=d.dx*dt*6;d.z-=d.dz*dt*6
 d.cone.rotation.z=.095*Math.sin(t*3);d.root.position.set(d.x,0,d.z);d.root.rotation.y=t*6
 d.pieces.forEach((m,i)=>{m.position.x=Math.sin(i*.55+t)*1.3;if(d.fire)m.material=solid(i%2?0xff6427:0xffbf36)})
 if(dist(p,d)<13){
 p.sway+=Math.sin(t*5)*dt*17
 if(dist(p,d)<5&&t>1&&p.t-p.jump>2){p.jump=p.t;if(s.van!==4)impact(9,.72)}
 }
 for(const o of actors)if(o.id!==8&&!o.fly&&!o.wreck&&!o.boss&&dist(o,d)<8){
 if(d.fire)strike(p,o,130)
 if(!o.fly&&!o.wreck&&o.id<5){o.slide=null;toss(o,1)}
 }
 }else if(d.kind===1){
 for(const m of d.pieces){
 if(!m.mark.visible)continue
 const left=m.when-p.t
 m.rock.position.y=Math.max(0,left*19)
 if(left>0)continue
 m.mark.visible=m.rock.visible=false;blast(m.x,1,m.z,0xff5e1b,2.5);playEffect('blast',.7,m)
 if(dist(m,p)<5)impact(20,.9,{dx:m.x-p.x,dz:m.z-p.z})
 for(const o of actors)if(o.id!==8&&dist(m,o)<6)strike(p,o,90)
 }
 }else if(d.kind===3){
 d.root.position.y=Math.sin(t*2)*1.8
 if(t>2&&!(d.fired>p.t)){d.fired=p.t+1.5;const q=actors.find(o=>o.pursuer&&!o.fly&&!o.wreck);if(q)warningShot(p,q,p.x,p.z)}
 }else{
 p.roll+=.004*Math.sin(33*t)
 const u=(p.x-d.x)*d.dx+(p.z-d.z)*d.dz,v=(p.z-d.z)*d.dx-(p.x-d.x)*d.dz
 if(Math.abs(u)<32&&Math.abs(v)<3&&p.y<.5){p.sway+=dt*6;impact(8,.5)}
 }
}
function pursue25(p,level){
 if(level===5&&(!p.run.boss||p.run.boss.fly)){
 p.run.phase=1;summon(p)
 if(p.run.boss){p.run.boss.guard='天网 · 机械统领';p.run.boss.variant=2}
 return
 }
 const air=level===1||level>=4
 for(let j=0;j<(level>=4?3:1);j++){
 const o=spawn(...wavePosition(p,32+j*7,3-j*5),air?7:4,p.a+PI)
 o.raider=true;o.pursuer=true;o.attack=p.t+2;o.hp=o.maxHP=air?68:level===2?120:240
 if(air){
 o.drone=true
 const g=o.obj;g.children.forEach(m=>m.visible=false)
 box(g,trim,0,3.2,0,1.3,.57,1.1,.16)
 box(g,red,0,3.2,.56,.72,.14,.09)
 for(const side of [-1,1]){
 ring(g,chrome,side,3.32,0,.61,.07,'y')
 box(g,cyan,side,3.32,0,1.1,.07,.12)
 }
 }else{
 box(o.obj,red,0,1.88,0,1.18,.18,.4)
 if(level===3)for(const sign of [-1,1])box(o.obj,trim,sign,1,0,.28,.68,3.9)
 }
 }
}
function damage25(p){
 const s=p.storm,c=specs[state.car]
 if(!s.panels){
 const panels=s.panels=group(avatar)
 const paint=metallic(current().paint??c.color)
 const door=s.door=group(panels,c.w,.68,.84)
 box(door,paint,0,0,-.58,.08,.62,1.16,.03)
 box(door,tinted,0,.49,-.58,.055,.46,1.07)
 const hood=s.hood=group(panels,0,c.belt,c.front)
 box(hood,paint,0,0,(c.l-c.front)/2,c.w*1.64,.065,c.l-c.front)
 s.bumper=box(panels,trim,0,.27,-c.l-.13,c.w*1.88,.23,.19)
 }
 s.door.visible=p.hp<79;s.hood.visible=p.hp<56;s.bumper.visible=p.hp<67&&!s.lost
 s.door.rotation.y=-(.25+Math.min(.99,Math.abs(p.v)*.028)+.23*Math.sin(p.t*5))
 s.hood.rotation.x=-.42-.08*Math.sin(13*p.t)
 s.bumper.rotation.z=.21+.06*Math.sin(15*p.t)
 if(p.hp<34&&!s.lost){
 s.lost=true
 const piece=box(city,trim,p.x,1,p.z,c.w*1.88,.23,.19)
 fx.push({obj:piece,t:0,duration:2,fragment:new V(-Math.sin(p.a)*4,3,Math.cos(p.a)*4)})
 }
 if((p.flat||s.bumper.visible)&&Math.abs(p.v)>6&&p.t>s.at){
 s.at=p.t+.09
 const q=box(city,solid(0xffba32),p.x-Math.sin(p.a)*2,.19,p.z+Math.cos(p.a)*2,.05,.04,.3)
 fx.push({obj:q,t:0,duration:.4,fragment:new V(rand(4)-2,2,rand(4)-2)})
 }
}
function tick25(p,dt){
 const s=p.storm,id=p.arena.mode
 s.peak=Math.max(s.peak,Math.round(Math.abs(p.v)*3.6))
 damage25(p)
 s.history.push([p.t,p.x,p.z,p.hp,p.a])
 while(s.history.length>1&&s.history[1][0]<p.t-3)s.history.shift()
 if(!p.racing&&p.hp<=0&&!s.rewind&&book25().wife>=3){
 const [,x,z,hp,a]=s.history[0]
 Object.assign(p,{x,z,hp:Math.max(15,hp),a,travel:a,v:0,shield:p.t+4})
 s.rewind=true;say('老婆　回到三秒前，快走！',3)
 }
 if(s.rollAt!=null&&p.t-s.rollAt>1.32)s.rollAt=null
 if(s.van===2&&p.hp>0&&Math.abs(p.v)>3)p.hp=Math.min(100,p.hp+.31*dt)
 if(s.van===3)p.charge=Math.min(100,p.charge+dt*3)
 if(id==='rescue'){
 s.fuel=Math.max(0,s.fuel-dt*(.18+.055*Math.abs(p.v)))
 if(s.fuel<=0){p.hp=0;s.empty=true}
 }
 if(p.racing||id==='boss')return
 if(p.t>=s.next){
 s.next=p.t+(id==='rescue'?17:37)
 disaster25(p)
 }
 weather25(p,dt)
 s.danger=Math.max(0,s.danger-dt*(Math.abs(p.v)<.3?4:.46))
 const level=Math.min(5,Math.floor(s.danger/20))
 if(level>(s.level||0)||level&&p.t>=(s.reinforce||0)){
 pursue25(p,level);s.reinforce=p.t+24
 }
 s.level=level
 if(!level)for(const o of actors)if(o.pursuer&&!o.fly&&!o.wreck)toss(o,1,false)
}


let lastClip25
function record25(p){
 const s=p.storm
 if(!s||s.sample>p.driveTime)return
 s.sample=p.driveTime+(budget16?.1:.14)
 const frame=s.frames.length>=42?s.frames.shift():document.createElement('canvas')
 const scale=Math.min(1,(budget16?560:380)/Math.max(canvas.width,canvas.height))
 const width=Math.round(canvas.width*scale),height=Math.round(canvas.height*scale)
 if(frame.width!==width||frame.height!==height){frame.width=width;frame.height=height}
 frame.getContext('2d').drawImage(canvas,0,0,frame.width,frame.height)
 s.frames.push(s.shot||frame);s.shot=null
 if(s.frames.length>6&&s.highlightAt&&p.driveTime>=s.highlightAt){
 s.clip=s.frames;s.frames=[];s.highlightAt=0
 }
}
function highlight25(p,weight){
 const s=p.storm
 if(!s||weight<(s.weight||0)||s.highlightAt&&weight===s.weight)return
 s.weight=weight;s.highlightAt=p.driveTime+.9
}
function report25(p,coins){
 const s=p.storm
 if(!s||s.reported)return
 s.reported=true
 lastClip25=s.clip||s.frames
 const title=p.arena.kills?'秦淮巨兽克星':p.driftTotal>60?'弯道艺术家':s.rescue?'古城救援先锋':p.hits===0?'平安护航员':'早高峰突围者'
 book25().report={title,day:s.day,car:s.car,street:currentStreet(p),speed:s.peak,meters:Math.floor(p.meters),kills:s.kills,drift:Math.floor(p.driftTotal),joy:Math.round(p.joy),coins,combo:s.combo.size,hits:p.hits,mode:modes20.find(m=>m[0]===p.arena.mode)?.[1]||(p.night?'夜归接送':p.roam?'城市漫游':'日常接送')}
 save()
 const actions=modal.querySelector('.actions')
 if(actions)actions.append(newsButton25())
}
function newsButton25(){
 const btn=document.createElement('button')
 btn.className='secondary';btn.textContent='日报与回放';btn.onclick=news25
 return btn
}
function news25(){
 const r=book25().report
 if(!r)return
 const dialog=document.createElement('dialog')
 dialog.className='news25'
 dialog.innerHTML='<canvas width="840" height="670"></canvas><div><button>保存日报</button><button>慢动作回放</button><button>返回</button></div>'
 document.body.append(dialog)
 const paper=dialog.firstChild,c=paper.getContext('2d')
 c.fillStyle='#fff6db';c.fillRect(0,0,840,670)
 function line(str,y,size,color='#11273c'){
 c.fillStyle=color;c.font='bold '+size+'px sans-serif';c.fillText(str,46,y,740)
 }
 line('南 京 早 高 峰 日 报',88,54)
 line('第 '+r.day+' 天    /    '+r.mode+'    /    秦淮区',139,26)
 c.fillRect(46,164,746,5)
 line(r.title+'，今日出没于'+r.street,236,37,'#ab361b')
 line('一辆'+r.car+'穿行 '+r.meters+' 米，最高时速 '+r.speed+' km/h。',303,28)
 line('驾驶员表示：“只是想让全家准时到达。”',356,26)
 line('漂移 '+r.drift+' 米      碰撞 '+r.hits+' 次      击破 '+r.kills+' 个目标',453,29)
 line('组合技 '+r.combo+' 种      家庭心情 '+r.joy+'      金币 '+r.coins,514,29)
 line('早高峰大作战     /     南京末日狂飙     V25',615,24,'#ab361b')
 const [download,play,close]=dialog.querySelectorAll('button')
 download.onclick=()=>{const link=document.createElement('a');link.download='秦淮日报-'+r.day+'.png';link.href=paper.toDataURL();link.click()}
 play.hidden=!lastClip25?.length
 const video=document.createElement('canvas')
 video.hidden=true;video.width=960;video.height=540;dialog.prepend(video)
 const ctx=video.getContext('2d')
 let raf
 play.onclick=()=>{
 cancelAnimationFrame(raf)
 video.hidden=!video.hidden;paper.hidden=!video.hidden
 play.textContent=video.hidden?'慢动作回放':'查看日报'
 if(video.hidden)return
 const start=performance.now()
 function draw(now){
 const f=(now-start)/220%lastClip25.length,i=Math.floor(f)
 ctx.fillStyle='#060b15';ctx.fillRect(0,0,960,540)
 const frame=lastClip25[i],scale=Math.min(960/frame.width,460/frame.height)
 const w=frame.width*scale,h=frame.height*scale
 ctx.drawImage(frame,(960-w)/2,(540-h)/2,w,h)
 ctx.fillStyle='#ffc84d';ctx.font='bold 21px sans-serif'
 ctx.fillText('秦淮回放     /     慢动作',24,28);ctx.fillRect(0,534,960*f/lastClip25.length,6)
 raf=requestAnimationFrame(draw)
 }
 raf=requestAnimationFrame(draw)
 }
 close.onclick=()=>dialog.close()
 dialog.onclose=()=>{cancelAnimationFrame(raf);dialog.remove()}
 dialog.showModal()
}
function hud25(p){
 const s=p.storm
 if(!s)return
 const title=$('dest').querySelector('b')
 if(p.arena.mode==='rescue')title.textContent='油 '+Math.ceil(s.fuel)+' · 救援 '+s.rescue+'/4'
 if(s.level&&title)title.textContent+=' '+ '★'.repeat(s.level)
 if(s.level&&s.level!==s.alert){
 s.alert=s.level
 say('追捕 '+s.level+' 级 · '+['','侦察无人机','高速拦截','重装车','空中编队','机械统领'][s.level]+' · E 脉冲降星',2)
 }
 if(!s.level)s.alert=0
}


const movieCam25=new T.PerspectiveCamera(54,16/9,.15,450)
function movie25(p){
 const s=p.storm
 if(!s?.highlightAt||!budget16||s.sample>p.driveTime)return
 const span=1-clamp((s.highlightAt-p.driveTime)/.9,0,1)
 const angle=p.a+.28+span*.88
 const x=Math.sin(angle),z=-Math.cos(angle)
 const width=Math.min(460,canvas.clientWidth,canvas.clientHeight*16/9),height=width*9/16
 const ratio=renderer.getPixelRatio(),visible=avatar.visible,guide=way.visible
 const shot=document.createElement('canvas')
 shot.width=480;shot.height=270
 movieCam25.position.set(p.x-11*x,p.ground+4+span*5,p.z-11*z)
 movieCam25.lookAt(p.x+4*Math.sin(p.a),p.ground+1+p.y,p.z-4*Math.cos(p.a))
 try{
 avatar.visible=true;way.visible=false
 renderer.setViewport(0,0,width,height);renderer.setScissor(0,0,width,height);renderer.setScissorTest(true)
 renderer.shadowMap.autoUpdate=false
 renderer.render(city,movieCam25)
 shot.getContext('2d').drawImage(canvas,0,canvas.height-height*ratio,width*ratio,height*ratio,0,0,480,270)
 s.shot=shot
 }finally{
 renderer.setScissorTest(false);renderer.setViewport(0,0,canvas.clientWidth,canvas.clientHeight)
 renderer.shadowMap.autoUpdate=true;avatar.visible=visible;way.visible=guide
 }
}
function glass25(c,w,h,p){
 if(!p.storm||p.hp>=72)return
 const x=w*.76,y=h*.32,size=Math.min(w,h)*(.11+(72-p.hp)*.003)
 c.save();c.translate(x,y);c.strokeStyle='#effaffbb';c.lineWidth=1
 for(let i=0;i<12;i++){
 c.rotate(PI/6);c.beginPath();c.moveTo(0,0)
 for(let j=1;j<=6;j++){
 const r=size*j/6
 c.lineTo(r,Math.sin(i*11+j*3)*r*.14)
 if(j===3||j===5){c.lineTo(r*.87,r*.49);c.moveTo(r,0)}
 }
 c.stroke()
 }
 c.restore()
}

