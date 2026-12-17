'use strict'
// A panoramic lighting rig for clearcoat highlights and directional reflections.
const panorama=canvasTex(2048,1024,(c,w,h)=>{
 let sky=c.createLinearGradient(0,0,0,h)
 for(let [p,v] of [[0,'#416eb1'],[.35,'#98cffa'],[.485,'#fffbeb'],[.5,'#5d6780'],[.53,'#172434'],[.68,'#96989a'],[1,'#34373b']])sky.addColorStop(p,v)
 c.fillStyle=sky;c.fillRect(0,0,w,h)
 // Long soft boxes, dark flags and a neutral horizon for curved panel reflections.
 const fill=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)}
 fill(0,386,w,153,'#1a212b')
 for(let i=0;i<10;i++){
 const x=i*211
 fill(x,398,184,113,i%2?'#526070':'#364454')
 fill(x,402,176,64,'#8796a6')
 for(let j=0;j<4;j++)fill(x+j*46,398,4,127,'#242935')
 }
 fill(0,497,w,9,'#a7a499')
 fill(0,528,w,24,'#10151c')
 for(let x of [38,535,1150,1670]){
 const y=x%2?214:315
 fill(x-12,y-16,370,112,'#2b3441')
 fill(x,y,338,52,'#fffefa')
 fill(x,y+61,338,9,'#eef7ff')
 fill(x+31,422,171,33,'#f1f5ff')
 }
})
panorama.mapping=T.EquirectangularReflectionMapping
const metallic=(color,metalness=.63,roughness=.23)=>cached(mats,'finish'+color+metalness+roughness,()=>new T.MeshPhysicalMaterial({
 color,metalness,roughness,clearcoat:1,clearcoatRoughness:.063,envMap:panorama,envMapIntensity:1.46
}))
const tinted=new T.MeshPhysicalMaterial({envMap:panorama,envMapIntensity:.9,color:0x12212d,roughness:.07,metalness:.2,transparent:true,opacity:.79,depthWrite:false})
function cabin(p,i,s){
 const {belt:b,h,w,top,front,back,end}=s,leather=mat(i===1?0x684836:0x293342)
 box(p,0x101720,0,b-.064,(back+front)*.5,w*1.54,.042,front-back-.36,.02)
 for(let x of [-.39,.39]){
 for(let z of [-.85,.04]){
 box(p,leather,x,b+.086,z,.54,.27,.21,.075).rotation.x=-.15
 box(p,0x20242b,x,b+.257,z-.023,.254,.155,.156,.048)
 }
 rod(p,rubber,[x-.33,b+.02,front-.036],[x+.26,b+.041,front-.079],.012)
 rod(p,chrome,[x-.31,b+.022,back+.028],[x+.31,b+.022,back+.028],.01)
 }
 box(p,trim,0,h-.14,top-.05,.288,.072,.06,.028)
 ring(p,rubber,.403,b+.09,.54,.164,.026).rotation.x=-.34
 box(p,trim,0,b+.002,front-.32,1.28,.061,.233,.037)
 for(let j=1;j<8;j++){
 const r=j/9
 const z=back+(end-back)*r-.006
 rod(p,0x5c6271,[-.65,b+(h-.09-b)*r,z],[.65,b+(h-.09-b)*r,z],.0023)
 }
}
function fancyWheel(p,sign,R,x,y,z,i){
 let f=group(p,x,y,z)
 f.name=z>0?'frontAxle':'rearAxle'
 let hub=group(f);hub.name='hub'
 const alloy=metallic(i===1?0x676d76:0xd5dde5,.8,.2)
 cyl(hub,0x10141a,0,0,0,R*.725,.016,'x',40)
 cyl(hub,0x646b72,sign*.015,0,0,R*.576,.017,'x',40)
 box(f,i===2?0xcd3932:0x232b37,sign*.03,.03,-R*.425,.042,R*.52,R*.213,.02)
 for(let r of [.73,.83,.91])ring(hub,r===.73?alloy:0x25282f,sign*.012,0,0,R*r,.006,'x')
 const n=[5,8,5][i]
 for(let j=0;j<n;j++){
 let a=tau*j/n
 for(let k of (i===1?[0]:[-1,1])){
 let aa=a+.103*k
 box(hub,alloy,sign*.057,R*.422*Math.cos(aa),R*.422*Math.sin(aa),.042,.57*R,i===1?.065:i===2?.052:.042,.009).rotation.x=aa+.12*sign+.105*k
 }
 cyl(hub,0x15191f,sign*.085,.048*Math.cos(a),.048*Math.sin(a),.009,.014,'x',7)
 }
 cyl(hub,alloy,sign*.072,0,0,R*.185,.029,'x')
 cyl(hub,trim,sign*.09,0,0,R*.1,.017,'x')
}
function detailCar(p,s,i){
 const {belt:b,l,w,front,back,h}=s
 for(let sign of [-1,1]){
 let x=w*sign
 // shoulder crease, side sill, rear reflectors and flowing LED signatures
 rod(p,metallic(s.color),[x,b-.214,-l+.45],[x,b-.208,l-.47],.009)
 rod(p,trim,[x,.409,-.94],[x,.409,.96],.009)
 box(p,0x161a21,sign*.682,b-.15,-l-.031,.465,.15,.042,.017)
 for(let j of [-1,1])box(p,red,.69*sign,b-.145+j*.038,-l-.06,.398,.018,.013)
 box(p,red,.884*sign,b-.145,-l-.061,.019,.09,.014)
 box(p,red,.86*sign,b-.166,-l+.04,.23,.091,.051,.02).rotation.y=sign*-.68
 if(i===2)box(p,chrome,x,.245,0,.174,.051,2.24,.024)
 if(i!==1){
 const lamp=group(p,sign*(i===2?.76:.68),b-.195,l+.064)
 lamp.rotation.y=sign*.215
 for(let q of [-.053,.103]){
 cyl(lamp,trim,q,0,0,.055,.019,'z')
 ring(lamp,chrome,q,0,.012,.042,.007)
 cyl(lamp,led,q,0,.014,.029,.007,'z')
 }
 }
 }
 if(i===2&&!s.electric){
 ring(p,chrome,0,b-.14,-l-.04,.078,.007)
 for(let j=0;j<3;j++)rod(p,chrome,[0,b-.14,-l-.05],[.075*Math.sin(j*tau/3),b-.14+.075*Math.cos(j*tau/3),-l-.05],.007)
 }
}
