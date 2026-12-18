'use strict'
const sight=document.createElement('canvas')
sight.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
$('hud').prepend(sight)
const fireInput={aim:new T.Vector2(0,0),held:false,tap:false,shell:false}
function releaseFire(){if(trip?.run){trip.run.charging=null;trip.run.beam=null}fireInput.held=fireInput.tap=fireInput.shell=false}
function pointGun(e){
 const b=canvas.getBoundingClientRect()
 fireInput.aim.set(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height)
}
canvas.addEventListener('pointermove',e=>{if(trip&&!modal.open&&e.pointerType!=='touch')pointGun(e)})
canvas.addEventListener('pointerdown',e=>{
 if(!trip||modal.open||e.pointerType==='touch')return
 pointGun(e)
 if(e.button===0)fireInput.held=fireInput.tap=true
 if(e.button===2)fireInput.shell=true
})
canvas.addEventListener('contextmenu',e=>{if(trip)e.preventDefault()})
window.addEventListener('pointerup',e=>{if(e.button===0&&e.pointerType!=='touch')fireInput.held=false})
for(const event of ['pointerleave','pointercancel'])canvas.addEventListener(event,e=>{if(e.pointerType!=='touch')releaseFire()})
window.addEventListener('blur',releaseFire)
new MutationObserver(releaseFire).observe(modal,{attributes:true,attributeFilter:['open']})
function startCombat(p){
 releaseFire();fireInput.aim.set(0,0);canvas.style.cursor='none'
 const root=group(city),gun=group(root)
 box(gun,trim,0,0,0,.41,.22,.53,.055)
 for(const side of [-1,1]){
 cyl(gun,rubber,side*.13,0,.53,.059,.9,'z')
 cyl(gun,chrome,side*.13,0,.94,.077,.16,'z')
 }
 p.battle={root,gun,blocks:new Map(),warnings:[],next:0,reload:0,hit:0,guards:false}
}
function stopCombat(p){
 releaseFire();canvas.style.cursor=''
 city.remove(p.battle.root)
 sight.getContext('2d').clearRect(0,0,sight.width,sight.height)
}
function health(o){
 if(o.maxHP)return
 o.maxHP=o.hp=o.guard?(o.id===6?240:150):[90,90,90,90,90,50,170,70][o.id]+(o.kind==='bus'?90:o.kind==='van'?40:0)
}
function strike(p,o,amount,point){
 health(o)
 if(o.hp<=0||o.fly)return
 o.hp=Math.max(0,o.hp-amount);o.flashUntil=p.t+.12
 if(!o.hp)killBonus(p,o)
 if(o.id<5){damageTraffic(p,o,amount,point);return}
 if(o.hp)return
 if(o.block){
 break30(p,o)
 if(o.prop)return
 const wreck=box(p.battle.root,0x27262e,o.x,o.height/2,o.z,o.width+.45,o.height+.2,o.depth+.45)
 wreck.castShadow=false
 return
 }
 if(o.boss)say(p.arena.mode?o.guard+' 击破 · 恢复 15 耐久':'巨兽击破！+450 金币 · +6 零件',3)
 else if(o.guard){o.aura.visible=false;p.parts+=2;say(o.guard+' 已解除变身　+2 零件',2)}
 toss(o,Math.sign(o.x-p.x))
}
function ramMonster(p,o,side){
 if(p.t<(o.ramUntil||0))return
 o.ramUntil=p.t+.65
 strike(p,o,p.push>p.t||p.big>p.t?300:Math.max(12,Math.abs(p.v)*9))
 if(!o.fly){o.x+=side*5*Math.cos(p.a);o.z+=side*5*Math.sin(p.a)}
}
function schoolWave(p){
 p.battle.guards=true
 const [x,z]=stops[0]
 for(const sign of [-1,1]){
 const o=spawn(x+sign*6,z-sign*6,sign===1?6:7,0)
 o.guard=sign===1?'保安 · 铁甲兽':'老师 · 符文兽'
 o.born=p.t;o.attack=p.t+(sign===1?3.8:2.6)
 o.obj.scale.setScalar(.34)
 o.aura=ring(o.obj,solid(sign===1?0xffad32:0x6cffe0),0,.2,0,2.4,.095,'y')
 if(sign===1){
 box(o.obj,0x1a2943,0,4.61,0,2.35,.42,2.25,.19)
 box(o.obj,0x192436,0,4.44,1.16,2.24,.16,.91)
 box(o.obj,yellow,0,4.66,1.15,.48,.38,.08)
 box(o.obj,0x354c6e,0,1.87,.89,1.94,1.99,.42,.15)
 }else{
 for(const s of [-1,1])ring(o.obj,solid(0x74ffdf),s*.55,3.45,1.14,.39,.065)
 box(o.obj,cyan,0,3.45,1.14,.38,.076,.07)
 box(o.obj,0x692582,-1.45,2.15,1.1,.96,1.35,.21,.06)
 }
 }
 say('校门警报！保安和老师正在变身，避开红圈或撞击怪物。',4)
}
function blast(x,y,z,color,size){
 const obj=mesh(city,cached(geos,'burst',()=>new T.IcosahedronGeometry(1,1)),solid(color),x,y,z)
 obj.scale.setScalar(size);fx.push({obj,t:0,duration:.11})
 for(let i=0;i<6;i++){
 const a=i*tau/6,v=box(city,solid(color),x+Math.sin(a)*size,y+size*.7,z+Math.cos(a)*size,.074,size*1.8,.074)
 v.rotation.z=a;v.rotation.x=a*.6;fx.push({obj:v,t:0,duration:.2})
 }
}
function monsterTick(p,dt){
 const b=p.battle
 if(!b.guards&&Math.hypot(p.x-stops[0][0],p.z-stops[0][1])<104)schoolWave(p)
 for(const o of actors){
 if(o.fly||o.wreck||o.slide||(!o.raider&&(o.id<6||o.id>7)))continue
 const d=dist(o,p)
 if(o.guard){
 const phase=clamp((p.t-o.born)/1.6,0,1)
 const size=.34+((o.boss?2.4:o.id===6?1.65:1.12)-.34)*phase*phase*(3-2*phase)
 o.aura.visible=phase<1
 o.aura.position.y=phase*5
 o.obj.scale.setScalar(size)
 o.obj.lookAt(p.x,0,p.z)
 if(d<90&&d>16&&o.ice<=p.t){
 o.x+=(p.x-o.x)*dt*4/d;o.z+=(p.z-o.z)*dt*4/d
 }
 }
 const reach=o.raider?47:o.guard?82:32
 if(o.ice>p.t||d>reach)continue
 o.attack??=p.t+1.3
 if(p.t<o.attack)continue
 const rage=o.boss&&o.hp<=o.maxHP/2
 o.attack=p.t+(rage?2.15:o.id===6?3.9:o.raider?4.6:3.1)
 const lead=o.guard ? .8 : .45
 const x=p.x+Math.sin(p.a)*p.v*lead,z=p.z-Math.cos(p.a)*p.v*lead
 if(o.boss){attack20(p,o,x,z,rage);continue}
 warningShot(p,o,x,z)
 if(rage)for(const s of [-1,1])warningShot(p,o,x+6*s*Math.cos(p.a),z+6*s*Math.sin(p.a),.28)
 }
 for(let i=b.warnings.length-1;i>=0;i--){
 const w=b.warnings[i],o=w.source,t=Math.max(0,(p.t-w.t)/1.22)
 w.orb.position.set(o.x+(w.x-o.x)*t,3*(1-t)+7*Math.sin(PI*t),o.z+(w.z-o.z)*t)
 w.mark.scale.setScalar(1+.06*Math.sin(22*t))
 if(t<1&&!o.fly&&!o.wreck)continue
 b.root.remove(w.mark,w.orb);b.warnings.splice(i,1)
 if(o.fly||o.wreck)continue
 blast(w.x,1,w.z,0xff5525,1.5)
 if(dist(p,w)<4.5&&p.y<1.8&&p.t>=Math.max(p.shield,p.hit)){
 p.hits++;p.hp-=Math.max(3,(o.id===6?12:8)-p.mods[2]);p.hit=p.t+.7;p.bump=p.t;p.kick=1
 if(o.boss)curse20(p,o);else say('遭到怪物攻击！驶离红圈',1.6);roadSound(true,true)
 }
 }
}
function combatTargets(p){
 const list=[]
 for(const o of actors){
 if(o.wreck||o.id===8||o.fly||dist(p,o)>145)continue
 health(o)
 const monster=o.id>5
 const h=monster?4.72*o.obj.scale.y:o.kind==='bus'||o.kind==='van'?3.3:o.id===5?1.4:1.8
 const half=monster?1.54*o.obj.scale.x:o.half||1.6
 const width=monster?half:1.15
 const horizontal=Math.abs(Math.sin(o.a))>.7
 list.push({o,h,dx:horizontal?half:width,dz:horizontal?width:half})
 }
 for(const tile of city.children){
 if(tile.name!=='tile'||!tile.visible)continue
 const area=tile.getObjectByName('neighborhood')
 if(!area?.visible)continue
 for(const a of area.userData.buildings){
 const c=Math.round(Math.cos(a.angle)),s=Math.round(Math.sin(a.angle))
 const x=tile.position.x+c*a.x+s*64,z=tile.position.z+c*64-s*a.x
 if(Math.hypot(x-p.x,z-p.z)>150)continue
 const key=x+','+z,blocks=p.battle.blocks
 if(!blocks.has(key))blocks.set(key,{x,z,block:true,height:a.h,width:c?a.w:32,depth:c?32:a.w,hp:360,maxHP:360})
 const o=blocks.get(key)
 if(o.hp<=0)continue
 list.push({o,h:a.h,dx:o.width/2,dz:o.depth/2})
 }
 }
 propTargets30(p,list)
 return list
}

function combatFrame(p){
 camera.updateMatrixWorld()
 const b=p.battle,aim=fireInput.aim,raycaster=new T.Raycaster()
 const targets=combatTargets(p)
 if(settings30.aim&&(gunPointer!==null||p.assistShot||p.assistBeam))lock16(p,targets)
 const automatic=fire30(p,targets)
 p.assistShot=false
 if(p.run.charging==null)p.assistBeam=false
 raycaster.setFromCamera(aim,camera)
 const ray=raycaster.ray
 const c=sight.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight
 if(sight.width!==w||sight.height!==h){sight.width=w;sight.height=h}
 c.clearRect(0,0,w,h);c.textAlign='center';c.font='bold 12px sans-serif'
 let nearest=145,hit=null
 if(ray.direction.y<0)nearest=Math.min(nearest,-ray.origin.y/ray.direction.y)
 const box3=new T.Box3(),v=new V()
 for(const target of targets){
 const {o,h,dx,dz}=target
 box3.min.set(o.x-dx,0,o.z-dz);box3.max.set(o.x+dx,h,o.z+dz)
 if(ray.intersectBox(box3,v)){
 const d=v.distanceTo(ray.origin)
 if(d<nearest){nearest=d;hit=o}
 }
 }
 const end=ray.at(nearest,new V())
 b.gun.position.set(p.x,avatar.position.y+specs[state.car].h*avatar.scale.y+.23,p.z)
 b.gun.lookAt(end)
 beamShot(p,ray,targets)
 const cannon=fireInput.shell&&p.t>=b.reload
 const shoot=(fireInput.held||fireInput.tap||automatic)&&p.t>=b.next
 fireInput.shell=false
 if(cannon||shoot){
 if(cannon)b.reload=p.t+2-.25*p.run.mods[1]
 else{b.next=p.t+(.095-.008*p.run.mods[0])/(p.arena.powers.rapid?1.8:1);fireInput.tap=false}
 const muzzle=b.gun.localToWorld(new V(0,0,1))
 fireFeedback(p,cannon,muzzle,end)
 blast(muzzle.x,muzzle.y,muzzle.z,0xffb943,cannon ? .38 : .11)
 const tracer=rod(city,solid(cannon?0xff8821:0xffef88),muzzle.toArray(),end.toArray(),cannon?.128:.035)
 fx.push({obj:tracer,t:0,duration:cannon?.15:.065})
 blast(end.x,end.y,end.z,cannon?0xff9b34:0xffdf77,cannon?1.7:.18)
 if(hit){strike(p,hit,cannon?145:current().visual30===1?22:15,end);if(hit.hp>0)playEffect('hit',.28,hit);b.hit=p.t+.11}
 if(!cannon)stormHit25(p,hit,end,false)
 if(cannon){
 debris30(p,end.x,end.y,end.z,0xf8a143,8)
 const radius=10+p.run.mods[1]*2
 for(const {o,h,dx,dz} of targets){
 if(o===hit)continue
 const d=Math.hypot(Math.max(0,Math.abs(end.x-o.x)-dx),Math.max(0,Math.abs(end.z-o.z)-dz),Math.max(0,end.y-h))
 if(d<radius)strike(p,o,Math.round(150*(1-d/radius)))
 }
 shockwave(p,end,radius)
 stormHit25(p,hit,end,true)
 if(p.arena.powers.gravity)vortex20(p,end)
 if(p.run.salvo>=3){scoreRun(p,'一炮三杀',500,35);slowTime(p,.85)}
 p.run.salvo=null
 playEffect('cannon',.8)
 }else playEffect('burst',.35)
 }
 const occupied=[]
 targets.sort((a,b)=>Number(b.o===hit)-Number(a.o===hit)||Number(!!b.o.guard)-Number(!!a.o.guard)||dist(a.o,p)-dist(b.o,p))
 for(const {o,h:height,dx,dz} of targets){
 if(o.boss||o.fly||o.wreck||dist(o,p)>110&&o!==hit)continue
 const active=o===hit
 const tx=o.block?clamp(p.x,o.x-dx+2,o.x+dx-2):o.x
 const tz=o.block?clamp(p.z,o.z-dz+2,o.z+dz-2):o.z
 v.set(tx,o.block?Math.min(height,6):height+.45,tz)
 if(active&&o.block)v.copy(end)
 v.project(camera)
 if(Math.abs(v.z)>1||Math.abs(v.x)>1||Math.abs(v.y)>1)continue
 const x=(1+v.x)*w/2,y=(1-v.y)*h/2-(active?23:0)
 if(!active&&o.block&&((x<180&&y<214)||(x>w-210&&y<190)))continue
 if(y<12||occupied.some(([a,b])=>Math.abs(a-x)<56&&Math.abs(b-y)<19))continue
 occupied.push([x,y])
 const size=active||o.guard?76:o.block?42:34
 c.globalAlpha=active||o.guard||o.hp<o.maxHP?1:.76
 c.fillStyle='#08111dee';c.fillRect(x-size/2-2,y-3,size+4,8)
 c.fillStyle=o.flashUntil>p.t?'white':o.block?'#e9b659':o.id>=6?'#ff536b':'#54e3c1'
 c.fillRect(x-size/2,y-1,size*o.hp/o.maxHP,4)
 if(active||o.guard||o.raider){
 const title=(o.drone?'侦察无人机':o.raider?'黑甲车':o.guard|| (o.block?'建筑':o.id>=6?'怪物':'车辆'))+' '+o.hp+'/'+o.maxHP
 c.strokeStyle='#091323';c.lineWidth=3;c.strokeText(title,x,y-7);c.fillStyle='white';c.fillText(title,x,y-7)
 }
 }
 c.globalAlpha=1
 const x=(1+aim.x)*w/2,y=(1-aim.y)*h/2
 c.save();c.translate(x,y)
 c.strokeStyle=hit&&p.locked===hit?'#42ffdf':hit?'#ffb341':'white';c.lineWidth=2;c.shadowColor='#06111f';c.shadowBlur=3
 c.beginPath();c.arc(0,0,10,0,tau);c.stroke()
 if(p.t<b.hit)c.rotate(PI/4)
 for(let i=0;i<4;i++){c.rotate(PI/2);c.beginPath();c.moveTo(6,0);c.lineTo(16,0);c.stroke()}
 c.restore()
 drawRush(p,c,w,h,x,y)
}
