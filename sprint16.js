'use strict'
// Touch steering shares the analogue input path with gamepads.
const wheel16=$('wheel16'),trigger16=$('trigger16')
let wheelPointer=null, wheelAxis=0, wheelStart=0, gunPointer=null
function centerWheel(){
 wheelPointer=null;wheelAxis=0;wheel16.firstElementChild.style.transform=''
}
wheel16.onpointerdown=e=>{
 if(wheelPointer!==null||modal.open)return
 wheelStart=e.clientX;wheelPointer=e.pointerId
 wheel16.setPointerCapture(e.pointerId)
}
wheel16.onpointermove=e=>{
 if(e.pointerId!==wheelPointer)return
 const axis=clamp((e.clientX-wheelStart)/(wheel16.clientWidth*.49),-1,1)
 wheelAxis=axis*(.48+.52*Math.abs(axis))
 wheel16.firstElementChild.style.transform='rotate('+axis*115+'deg)'
}
wheel16.onlostpointercapture=wheel16.onpointercancel=wheel16.onpointerup=e=>{
 if(e.pointerId===wheelPointer)centerWheel()
}
function stop16(){
 centerWheel();gunPointer=null;trigger16.classList.remove('pressed');releaseFire()
}
window.addEventListener('blur',stop16)
new MutationObserver(stop16).observe(modal,{attributes:true,attributeFilter:['open']})
trigger16.onpointerdown=e=>{
 if(!trip||trip.real&&!trip.real.battle35||modal.open)return
 gunPointer=e.pointerId;trigger16.setPointerCapture(gunPointer)
 trigger16.classList.add('pressed')
 trip.assistShot=true;fireInput.tap=fireInput.held=true
}
trigger16.onlostpointercapture=trigger16.onpointerup=trigger16.onpointercancel=e=>{
 if(e.pointerId!==gunPointer)return
 gunPointer=null;trigger16.classList.remove('pressed');fireInput.held=false
}
// Only assist dedicated weapon buttons. Touching the scene still aims freely.
function lock16(p,targets){
 let best=Infinity,mark=null
 const v=new V()
 for(const {o,h} of targets){
 if(o.block||o.id===5||o.hp<=0)continue
 v.set(o.x,h*.53+(o.base||0),o.z).project(camera)
 if(Math.abs(v.z)>1||Math.abs(v.x)>.84||Math.abs(v.y)>.82)continue
 const score=dist(o,p)+42*Math.abs(v.x)+17*Math.abs(v.y)-(o.id>=6||o.raider?110:0)-(o===p.locked?8:0)
 if(score<best){best=score;mark=o;fireInput.aim.set(v.x,v.y)}
 }
 p.locked=mark
 if(!mark)fireInput.aim.set(0,0)
}
const quality16=$('quality16')
let mode16=0,budget16=1,elapsed16=0,frames16=0
try{mode16=Number(localStorage.getItem('qinhuaiQuality'))||0}catch{}
function tune16(){
 budget16=mode16?mode16-1:budget16
 renderer.setPixelRatio(Math.min(devicePixelRatio,[.85,1.25,2][budget16]))
 quality16.textContent=['自动','流畅','均衡','高清'][mode16]
 quality16.title='画质 · '+quality16.textContent+'（点击切换）'
}
quality16.onclick=()=>{
 mode16=(mode16+1)%4;frames16=elapsed16=0;tune16()
 try{localStorage.setItem('qinhuaiQuality',mode16)}catch{}
}
tune16()
function adapt16(dt){
 if(mode16||modal.open||document.hidden||dt<=0)return
 elapsed16+=dt;frames16++
 if(elapsed16<2.5)return
 const fps=frames16/elapsed16
 frames16=elapsed16=0
 if(fps<26&&budget16>0){budget16--;tune16()}
 else if(fps>53&&budget16<2){budget16++;tune16()}
}
// Explosions propagate in delayed waves. A wreck can only be queued once.
function chain16(p){
 const q=p.fuses
 if(!q?.length||q[0].at>p.t)return
 const {o,depth}=q.shift()
 if(!actors.includes(o)||dist(o,p)>130)return
 const at=new V(o.x,1,o.z)
 blast(o.x,1,o.z,0xff692b,2.2)
 playEffect('blast',.76,o)
 shockwave(p,at,8)
 if(depth>=4)return
 for(const target of actors){
 if(target.fly||target.wreck||target.id===8)continue
 const d=dist(o,target)
 if(d>8)continue
 target.chainDepth=depth+1
 strike(p,target,Math.ceil(185*(1-d/8)),at)
 target.chainDepth=0
 if(target.wreck)scoreRun(p,'连爆 ×'+(depth+2),120*(depth+1),6)
 }
}


// Use the real road graph for junction geometry. Timings are simulated.
function njLights16(p){
 const r=p.real
 r.lamps??=[]
 let count=0
 for(const e of r.pool.all){
 if(e.level||e.fast||e.len<11)continue
 for(const sign of e.one?[1]:[1,-1]){
 const n=sign>0?e.b:e.a
 if(n.adj.length<3||dist(n,p)>135||!n.adj.some(a=>a.width>=5.6&&!a.fast))continue
 const dx=e.dx*sign,dz=e.dz*sign
 let g=r.lamps[count]
 if(!g){
 g=group(r.scene)
 cyl(g,0x555f66,0,2.6,0,.087,5.2)
 box(g,0x192333,1.9,5.2,0,4,.14,.16)
 box(g,0x12202a,3.25,4.71,0,2,.82,.35)
 g.lenses=[0,1,2].map(i=>cyl(g,solid(0x303944),2.65+i*.6,4.71,0,.225,.4,'z'))
 box(g,0xffffff,e.width,.04,0,e.width*2,.015,.28)
 r.lamps.push(g)
 }
 g.visible=true;g.node=n;g.dx=dx;g.dz=dz
 g.position.set(n.x-8*dx-dz*e.width,n.height,n.z-8*dz+dx*e.width)
 g.rotation.y=Math.atan2(dx,dz)
 g.children[6].scale.x=e.width;g.children[6].position.x=e.width/2
 count++
 }
 }
 for(let i=count;i<r.lamps.length;i++)r.lamps[i].visible=false
}
function njPhase16(n,dx,dz,t){
 const phase=(t+n.id*7+(Math.abs(dx)>Math.abs(dz)?12:0))%24
 return phase<9?2:phase<11?1:0
}
function follow16(p,o,dt){
 const e=o.e,dir=o.dir,n=dir>0?e.b:e.a
 const dx=e.dx*dir,dz=e.dz*dir
 let desired=o.cruise
 const stop=e.len-o.u-o.half-8
 if(stop>=-.4&&stop<28&&p.real.lamps.some(g=>g.visible&&g.node===n&&g.dx===dx&&g.dz===dz)){
 const light=njPhase16(n,dx,dz,p.t)
 if(!light||light===1&&stop>o.speed*.8)desired=Math.min(desired,Math.sqrt(10*Math.max(0,stop-.25)))
 }
 function check(q){
 const x=q.x-o.x,z=q.z-o.z,d=x*dx+z*dz
 if(d<=0||d>32||Math.abs(x*dz-z*dx)>1.92)return
 if(Math.abs((q===p?p.ground:q.obj.position.y)-o.obj.position.y)>2)return
 const gap=d-o.half-(q.half||2.3)
 const speed=q===p?p.v:q.speed
 desired=Math.min(desired,Math.max(0,speed*Math.cos(o.a-q.a)+(gap-2-o.speed*.62)*.88))
 }
 check(p)
 for(const q of p.real.cars)if(q!==o&&!q.person)check(q)
 o.speed+=clamp(desired-o.speed,-7*dt,2.7*dt)
}

