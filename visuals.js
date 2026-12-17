'use strict'
// Procedural materials stay local so file:// works without a texture server.
function noiseTexture(deck){
 const map=canvasTex(768,768,(c,w,h)=>{
 let data=c.createImageData(w,h)
 for(let i=0;i<w*h;i++){
 let n=(Math.random()+Math.random()-1)*(deck?19:47)+(deck?165:83)
 data.data.set([n-4,n,n+6,255],4*i)
 }
 c.putImageData(data,0,0)
 for(let i=0;i<440;i++){
 const x=Math.random()*w,y=Math.random()*w,r=4+Math.random()*90
 let g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,i%3?'#0b12200b':'#fffffa12');g.addColorStop(1,'#7a838300')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 if(!deck)for(let i=0;i<6;i++){
 let x=Math.random()*w,y=Math.random()*h
 c.beginPath();c.moveTo(x,y)
 for(let j=0;j<28;j++)c.lineTo(x+=Math.random()*12-4,y+=Math.random()*10-3)
 c.strokeStyle='#1f26345e';c.stroke()
 }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(deck?5:19,deck?1.31:19)
 return map
}
const streetSurface=new T.MeshPhongMaterial({map:noiseTexture(false),shininess:17,specular:0x1b2126})
const deckSurface=new T.MeshPhongMaterial({map:noiseTexture(true),shininess:24,specular:0x474848})
const tireShadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvasTex(128,32,c=>{
 let g=c.createLinearGradient(0,0,128,0)
 for(let [pos,alpha] of [[0,0],[.1,.2],[.24,.09],[.27,.15],[.45,.01],[.51,.13],[.59,.04],[.72,.16],[.8,.12],[.95,.28],[1,0]])g.addColorStop(pos,'rgba(14,22,32,'+alpha+')')
 c.fillStyle=g;c.fillRect(0,0,128,32)
})})
const streetMap=canvasTex(1024,1024,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#7697ac');g.addColorStop(.6,'#355271');g.addColorStop(1,'#1c3648');c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let row=0;row<12;row++)for(let i=0;i<12;i++){
 let x=i*85.33,y=row*85.33
 c.fillStyle=Math.random()<.12?'#ffd49992':Math.random()<.3?'#9fe3ff33':'#14213330'
 c.fillRect(x,y,85,85)
 c.fillStyle='#162837';c.fillRect(x,y,4,86);c.fillRect(x,y,86,6)
 c.fillStyle='#bcd4df80';c.fillRect(x+4,y+5,2,80);c.fillRect(x+5,y+6,80,2)
 c.fillStyle='#d3e1d34c';c.fillRect(x+6,y+8,80,Math.random()*40)
 c.fillStyle='#a8ccdc47';c.fillRect(x+5,y+58,81,2)
 }
})
streetMap.wrapT=T.RepeatWrapping
function addFacades(parent,panels){
 const pos=[],uv=[],indices=[]
 for(let {x,h,w,angle} of panels){
 const first=pos.length/3
 for(let [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
 let a=x+(u-.5)*(w-1.2),b=80.08
 pos.push(a*Math.cos(angle)+b*Math.sin(angle),4.55+(h-5.15)*v,b*Math.cos(angle)-a*Math.sin(angle))
 uv.push(u,v*Math.round((h-5)/3.35)/12)
 }
 indices.push(first,first+1,first+2,first,first+2,first+3)
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
 mesh(parent,g,cached(mats,'facade',()=>new T.MeshPhongMaterial({map:streetMap,shininess:36,specular:0x7897ba}))).castShadow=false
}
function streetDetails(row,j){
 for(let z of [91,97]){
 let strip=mesh(row,cached(geos,'tirestrip',()=>new T.PlaneGeometry(5.8,170)),tireShadow,0,-.014,z)
 strip.rotation.order='YXZ';strip.rotation.set(-PI/2,PI/2,0);strip.castShadow=false
 }
 for(let x of [-76,76])for(let z of [91,97]){
 box(row,0xe4e6e2,x,.003,z,3.5,.02,.31)
 for(let s of [-1,1])box(row,0xe4e6e2,x-.98,.004,z+s*.4,1.9,.021,.29).rotation.y=-s*.47
 }
 // Direction signs, curbs, hedges and lanterns.
 cyl(row,0x4d5764,-53,3.9,86.35,.17,7.8)
 box(row,0x495768,-53,7.6,92,.22,.23,12)
 let words=northSouth
 for(let q=0;q<2;q++){
 let z=91+5.4*q
 box(row,0xe4eef1,-53,6.5,z,.23,2.54,5.29)
 box(row,0x106b99,-53,6.5,z,.27,2.39,5.13)
 for(let s of [-1,1]){
 let label=decal(row,(q?'↑ ':'↱ ')+words[(j+q)%5],'white',null,-53+s*.15,6.59,z,4.8,1.51)
 label.userData.sign=[Math.round(row.rotation.y/(PI/2)),q,-s];label.rotation.y=s*PI/2
 }
 }
 for(let s of [-1,1])for(let x=4;x<=80;x+=4){
 box(row,x%8?0x969797:0xdbd8c9,x*s,.14,87.8,3.98,.27,.37)
 if(x%16===8)box(row,0x487552,s*x,.5,85,9,.81,1.88)
 }
 for(let x of [-65,-13,39]){
 for(let y of [4.46,5.48]){
 let o=mesh(row,cached(geos,'lantern',()=>new T.SphereGeometry(.42,10,7)),0xdc291c,x-.68,y,87)
 o.scale.y=.86
 cyl(row,0xf6a51b,x-.68,y,87,.165,.82)
 }
 }
}
function skyGradient(w){
 return cached(mats,'skygradient'+w,()=>canvasTex(512,512,(c,width,height)=>{
 let gradient=c.createLinearGradient(0,0,0,height*.63)
 gradient.addColorStop(0,['#297dcd','#30455f','#7a94ae','#364551','#c66f5f','#427880','#a6b2be'][w])
 gradient.addColorStop(1,['#d2ecfc','#90a4ba','#e2f0fc','#a3b7c5','#ffd4ae','#d3e8de','#dae1e6'][w])
 c.fillStyle=gradient;c.fillRect(0,0,width,height)
 for(let j=0;j<95;j++){
 let x=Math.random()*width,y=Math.random()*height*.62,r=12+Math.random()*67
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'#ffffff29');g.addColorStop(1,'#ffffff00')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 }))
}
const tailGlow=new T.SpriteMaterial({map:canvasTex(64,64,c=>{
 let g=c.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'#ff4326dc');g.addColorStop(.35,'#ff170c70');g.addColorStop(1,'#ff120000');c.fillStyle=g;c.fillRect(0,0,64,64)
}),blending:T.AdditiveBlending,depthWrite:false,transparent:true})
function prepareDriver(p){
 let s=specs[state.car]
 p.wheels=[];p.front=[]
 for(const name of ['headLenses','tailLenses']){
 const lens=avatar.getObjectByName(name)
 if(!lens)continue
 const mat=lens.material
 if(!mat.emissiveMap){
 const source=mat.map.image
 mat.emissiveMap=canvasTex(1000,625,c=>{
 c.drawImage(source,0,0,1000,625)
 const frame=c.getImageData(0,0,1000,625),data=frame.data
 for(let j=0;j<data.length;j+=4){
 const x=(j/4)%1000,y=Math.floor(j/4000)
 const active=name==='tailLenses'?data[j]>data[j+1]*1.8:data[j+2]>138&&Math.abs(x-500)>240
 if(!active||y>332)data[j]=data[j+1]=data[j+2]=0
 }
 c.putImageData(frame,0,0)
 })
 mat.emissive.setHex(0xffffff)
 mat.needsUpdate=true
 }
 if(name==='tailLenses')p.rearLights=mat
 else p.headLights=mat
 }
 avatar.traverse(o=>{if(o.name==='hub')p.wheels.push(o);if(o.name==='frontAxle')p.front.push(o)})
 p.stoplights=group(avatar)
 for(let i of [-1,1]){
 let lamp=put(p.stoplights,new T.Sprite(tailGlow),i*.7,s.belt-.145,-s.l-.082)
 lamp.scale.set(1.42,.73,1)
 }
 box(p.stoplights,red,0,s.h-.083,s.end-.063,.58,.032,.052)
}
function updateDriver(p,dt){
 for(let f of p.front)f.rotation.y=-p.turn*.37
 for(let hub of p.wheels)hub.rotation.x+=p.v*dt/specs[state.car].wheel
 p.stoplights.visible=!!(keys.s||keys[' '])
 if(p.rearLights)p.rearLights.emissiveIntensity=p.stoplights.visible ? 1.35 : p.night ? .84 : 0
 if(p.headLights)p.headLights.emissiveIntensity=(p.night||p.wet>.25||p.weather===2)?(p.hp<60?.35:1):0
 p.run.zoom=(p.run.zoom||0)+((p.boost>p.t?5:p.run.slow>0?-3:0)-(p.run.zoom||0))*(1-Math.exp(-dt*6))
 const fov=p.run.zoom+(narrow?76:[56,71,67,52][p.view])+Math.min(8,Math.abs(p.v)*.27)
 if(Math.abs(camera.fov-fov)>.02){
 camera.fov+=(fov-camera.fov)*Math.min(1,dt*5);camera.updateProjectionMatrix()
 }
}

// Rain uses camera-relative drops; wrapping each streak separately prevents visible jumps.
let streaks
function makeRain(){
 let positions=new Float32Array(1100*6)
 for(let i=0;i<positions.length;i+=6){
 positions[i]=positions[i+3]=Math.random()*51-25.5
 positions[i+1]=Math.random()*18
 positions[i+2]=positions[i+5]=Math.random()*58-29
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage))
 streaks=put(city,new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xccedff,transparent:true,opacity:.42,depthWrite:false})))
 streaks.frustumCulled=false
}
function weatherFX(p,dt){
 if(!streaks)makeRain()
 streaks.visible=!p.real?.inGarage&&(p.weather===1||p.weather===3)
 if(!streaks.visible)return
 const pos=streaks.geometry.attributes.position,a=pos.array
 let wind=p.weather===3?12:2
 for(let i=0;i<a.length;i+=6){
 a[i+1]=(a[i+1]+18-dt*24)%18
 a[i]=((a[i]+26+wind*dt)%52)-26
 a[i+3]=a[i]-wind*.026;a[i+4]=a[i+1]+.624
 }
 pos.needsUpdate=true
 streaks.position.set(p.x,p.ground,p.z)
 const flash=p.t%19
 cityLight.intensity=flash>12&&flash<12.37?2.5+1.3*Math.cos(flash*53):1.23
}
