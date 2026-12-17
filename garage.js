'use strict'
const room=group(roofScene),shutters=[],addons=[],themes=[0xffb316,0x2bdeff,0xff6559,0xb797ff]
let leaving=null
function buildGarage(){
 const wall=group(room)
 for(let i=-2;i<=2;i++){
 const x=spacing*i
 const door=group(room,x,0,-3.64)
 box(door,0x35465d,0,2,0,4.57,4,.12)
 for(let j=0;j<23;j++){
 box(door,0x1b2739,0,.16*j+.09,.08,4.5,.025,.055)
 box(door,0x536580,0,.16*j+.115,.08,4.5,.015,.051)
 }
 box(door,0x152436,0,1.93,.098,4,.398,.07)
 for(let j=-2;j<=2;j++)box(door,0x8eacbd,j*.77,1.93,.134,.69,.27,.02)
 batch(door)
 if(Math.abs(i)<=1){
 shutters.push(door)
 decal(door,'B 0'+(i+2),'#eef6fb',null,0,1.4,.134,2.6,.69)
 }
 for(let s of [-1,1]){
 box(wall,0x152031,x+s*2.28,2,-3.42,.21,4,.54)
 box(wall,0x424e5e,x+s*2.28,1,-3.11,.18,2,.2)
 }
 box(wall,0x263246,x,3.2,-3.34,4.6,1.23,.67)
 box(room,led,x,2.55,-2.94,3.38,.065,.073)
 box(wall,0x101d2a,x,2.46,-3.13,3.95,.06,.31)
 }
 for(let i=-2;i<2;i++){
 const x=spacing*(i+.5)
 box(wall,0x243146,x,1.4,-3,.82,2.77,.39)
 for(let j=0;j<6;j++){
 box(wall,0xc44029,x,.14+j*.16,-2.75,.79,.15,.39)
 box(wall,0xbac5d2,x,.18+j*.16,-2.54,.57,.025,.021)
 }
 box(wall,0x161d2d,x,1.1,-2.71,.93,.099,.57)
 for(let j=-2;j<3;j++){
 let xx=x+j*.141
 box(wall,0xb7c6cd,xx,1.64,-2.76,.04,.42-j*.053,.05)
 cyl(wall,0xaebaca,xx,1.86-j*.026,-2.76,.056,.06,'z')
 box(wall,0xe96527,xx,1.48+j*.026,-2.74,.068,.21,.06)
 }
 box(room,led,x,2.12,-2.756,.72,.034,.072)
 box(wall,0x152333,x,2.96,0,.32,.17,6)
 }
 for(let y of [2.78,2.96])box(wall,0x811e19,0,y,-2.88,22,.09,.1)
 box(wall,0x1f293d,0,3.51,-3,34,1.04,.67)
 batch(wall)
 let lift=group(room),shelf=group(room)
 for(let i=-1;i<=1;i++)for(let s of [-1,1]){
 box(lift,0x284d7b,i*spacing+s*1.95,1.18,-2.52,.16,2.36,.27)
 box(lift,0xe6b13e,i*spacing+s*1.95,.51,-2.32,.21,.88,.14)
 for(let j=0;j<3;j++)box(shelf,0x5a739a,i*spacing+s*1.49,1.27+j*.31,-3.28,.69,.07,.44)
 for(let j=-1;j<=1;j++)cyl(shelf,0xf28143,i*spacing+s*1.49+j*.15,1.44,-3.23,.061,.25)
 }
 batch(lift);batch(shelf);addons.push(lift,shelf)
 const band=group(room)
 for(let x of [-7.05,-2.35,2.35,7.05]){
 for(let s of [-1,1])box(band,yellow,x+.425*s,1.1,-2.74,.04,2.16,.06)
 }
 box(band,yellow,0,2.32,-3,24,.054,.09)
 const stripe=batch(band)
 stripe.material.vertexColors=false;stripe.material.needsUpdate=true;room.userData.stripe=stripe
}
buildGarage()
const portrait=canvasTex(360,220,c=>{
 c.fillStyle='#e1edff';c.fillRect(0,0,360,220)
 c.fillStyle='#429e98';c.fillRect(8,8,344,204)
 for(const [x,y,k] of [[92,86,'#163578'],[267,83,'#bb5156'],[183,129,'#ffb523']]){
 c.fillStyle=k;c.beginPath();c.arc(x,y+98,68,0,tau);c.fill()
 c.fillStyle='#322538';c.beginPath();c.arc(x,y-6,53,0,tau);c.fill()
 c.fillStyle='#ffc69c';c.beginPath();c.arc(x,y+5,44,0,tau);c.fill()
 c.fillStyle='#261e2b';c.fillRect(x-20,y,6,9);c.fillRect(x+15,y,6,9);c.fillRect(x-9,y+23,18,4)
 }
})
const familyFrame=mesh(room,new T.PlaneGeometry(1.14,.7),new T.MeshBasicMaterial({map:portrait}),-2.35,1.71,-2.51)
familyFrame.castShadow=false
const baseSUV=specs[2],baseModel=display[2]
let specialModel
const comet={...arcadeSpecs[2],electric:true,top:.29,end:-1.34,back:-2.04,name:'极光 GT',info:'限量版 · 双电机 · 极光蓝',color:0x0ea6d7,h:1.58,belt:1.04,stats:[5,4,5]}
function refreshGarage(){
 refreshFleet()
 const hidden=state.home.active
 if(hidden&&!specialModel){
 specs[2]=comet
 specialModel=vehicle(2)
 box(specialModel,trim,0,1.19,-2.24,2.21,.078,.55,.03)
 for(let s of [-1,1])box(specialModel,chrome,s*.73,1.07,-2.25,.06,.31,.15)
 }
 specs[2]=hidden?comet:baseSUV
 const target=hidden?specialModel:baseModel
 if(display[2]!==target){
 roofScene.remove(display[2]);display[2]=target;roofScene.add(target)
 target.position.x=spacing;target.rotation.y=-.67
 }
 addons.forEach((a,i)=>a.visible=state.home.level>i)
 room.userData.stripe.material.color.setHex(themes[state.home.theme])
 display.forEach((o,i)=>{
 const v=state.vehicles[i],s=specs[i]
 o.traverse(part=>{if(part.userData.body)part.material=metallic(v.paint??s.color,i===1?.27:.61)})
 })
}
function evolutionKit(g,i,v,s){
 const t=tier(v),accent=solid([0x65f5ff,0xff6a38,0xffc125][i])
 if(!t)return
 for(let sign of [-1,1]){
 box(g,accent,sign*(s.w+.03),.3,0,.083,.056,2.03)
 if(t>=2){
 box(g,trim,sign*.62,s.belt+.095,-s.l+.02,.08,.24,.16)
 box(g,metallic(0x1d3044),sign*.504,s.belt+.224,-s.l+.021,1.01,.085,.42,.03)
 }
 if(t>=3){
 if(i===0)for(let z of [-1.5,1.5])ring(g,accent,sign*.82,.137,z,.47,.057,'y')
 if(i===1)cyl(g,accent,sign*.59,.4,-s.l,.142,.25,'z')
 if(i===2)box(g,metallic(0x4e565b),sign*1.106,.66,0,.22,.56,2.19,.07)
 }
 if(t>=4){
 box(g,metallic(0x293747),sign*(s.w+.163),s.belt+.13,-1.28,.49,.242,1.67,.09)
 box(g,accent,sign*(s.w+.17),s.belt+.14,-2.11,.36,.128,.052)
 }
 }
}
function depart(route,accept){
 if(inspectMode)toggleInspect()
 leaving={t:0,route,accept};document.body.classList.add('leaving');tone(350)
}
function animateDoor(dt){
 const f=leaving,i=state.car,o=display[i]
 f.t+=dt
 const t=f.t
 shutters[i].position.y=Math.min(t*4.6,4.2)
 o.rotation.y=-.67*(1-Math.min(1,t*1.5))
 o.position.z=-Math.pow(Math.max(0,t-.45),2)*6
 dirty=true;showroom(dt)
 if(t<1.48)return
 o.position.z=0;o.rotation.y=-.67;shutters[i].position.y=0
 leaving=null;document.body.classList.remove('leaving')
 initTrip(f.route,f.accept)
}
