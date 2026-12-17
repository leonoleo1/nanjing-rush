'use strict'
const T=THREE, V=T.Vector3, PI=Math.PI, tau=2*PI
const $=s=>document.getElementById(s)
$('view').addEventListener('webglcontextcreationerror',()=>{
 const m=$('modal')
 m.innerHTML='<h2>浏览器无法启动 3D 画面</h2><p>请在支持 WebGL 的浏览器中开启硬件加速，重启浏览器后再试。</p><a class="gold" href="classic/index.html">打开原版像素游戏</a>'
 if(!m.open)m.showModal()
})
const renderer=new T.WebGLRenderer({antialias:true,canvas:$('view'),alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const camera=new T.PerspectiveCamera(34,1,.1,650)
const mats=new Map(),geos=new Map()
function cached(map,k,make){if(!map.has(k))map.set(k,make());return map.get(k)}
function mat(color){return color.isMaterial?color:cached(mats,color,()=>new T.MeshLambertMaterial({color}))}
function solid(color){return cached(mats,'l'+color,()=>new T.MeshBasicMaterial({color}))}
function canvasTex(w,h,paint){
 const a=document.createElement('canvas');a.width=w;a.height=h;paint(a.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
const skyImage=canvasTex(256,256,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h)
 for(let [p,k] of [[0,'#ffffff'],[.36,'#bfe2ff'],[.49,'#e3f7ff'],[.5,'#3c536d'],[.56,'#223448'],[1,'#8490a2']])g.addColorStop(p,k)
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<10;i++){
 let y=81+i%4*10
 c.fillStyle=['#4e657d','#7388a4','#344253'][i%3];c.fillRect(i*27,y,26,153-y)
 for(let j=y+4;j<147;j+=6){
 c.fillStyle='#b3dcff60';c.fillRect(i*27+2,j,22,2)
 }
 }
}).image
const env=new T.CubeTexture([skyImage,skyImage,canvasTex(256,256,c=>{
 const g=c.createLinearGradient(0,0,200,256)
 g.addColorStop(0,'#2163ad');g.addColorStop(.5,'#93c3ec');g.addColorStop(1,'#e3f4ff')
 c.fillStyle=g;c.fillRect(0,0,256,256)
 }).image,canvasTex(256,256,c=>{c.fillStyle='#222733';c.fillRect(0,0,256,256)}).image,skyImage,skyImage]);env.colorSpace=T.SRGBColorSpace;env.needsUpdate=true
function paint(color,refl=.24){return cached(mats,color+'p'+refl,()=>new T.MeshPhongMaterial({color,envMap:env,reflectivity:refl,combine:T.MixOperation,shininess:55,specular:0x484848}))}
function put(parent,obj,x=0,y=0,z=0){parent.add(obj);obj.position.set(x,y,z);return obj}
function group(p,...xyz){return put(p,new T.Group(),...xyz)}
function mesh(p,geo,k,...xyz){let o=put(p,new T.Mesh(geo,mat(k)),...xyz);o.receiveShadow=o.castShadow=true;return o}
const cube=new T.BoxGeometry()
function box(p,k,x,y,z,w,h,d,rad=0){
 const geo=rad?cached(geos,[w,h,d,rad].join(),()=>new T.RoundedBoxGeometry(w,h,d,2,rad)):cube
 let o=mesh(p,geo,k,x,y,z);if(!rad)o.scale.set(w,h,d);return o
}
function cyl(p,k,x,y,z,r,h,axis='y',n=24){
 let o=mesh(p,cached(geos,'c'+n,()=>new T.CylinderGeometry(1,1,1,n)),k,x,y,z)
 o.scale.set(r,h,r);if(axis==='x')o.rotation.z=PI/2;if(axis==='z')o.rotation.x=PI/2;return o
}
function ring(p,k,x,y,z,r,s,axis='z'){
 let o=mesh(p,cached(geos,'r'+r+','+s,()=>new T.TorusGeometry(r,s,8,40)),k,x,y,z)
 if(axis==='x')o.rotation.y=PI/2;if(axis==='y')o.rotation.x=PI/2;return o
}
function rod(p,k,a,b,w){
 let vec=new V(...b).sub(new V(...a)),mid=new V(...a).addScaledVector(vec,.5)
 let o=cyl(p,k,...mid,w,vec.length(),'y',8)
 o.quaternion.setFromUnitVectors(new V(0,1,0),vec.normalize());return o
}
function decal(p,str,color,bg,x,y,z,w,h,flat=false){
 let m=cached(mats,[str,color,bg].join(),()=>new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvasTex(512,128,(c)=>{
 if(bg){c.fillStyle=bg;c.fillRect(0,0,512,128)}
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.font='900 94px Arial,Microsoft YaHei';c.fillText(str,256,69,480)
 })}))
 let o=mesh(p,cached(geos,'plane',()=>new T.PlaneGeometry()),m,x,y,z);o.scale.set(w,h,1)
 if(flat)o.rotation.x=-PI/2;o.castShadow=o.receiveShadow=false;return o
}
const shadowMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvasTex(128,128,c=>{
 let g=c.createRadialGradient(64,64,10,64,64,64);g.addColorStop(0,'#111629ef');g.addColorStop(.67,'#142033ac');g.addColorStop(1,'#15213900');c.fillStyle=g;c.fillRect(0,0,128,128)
})})
function shadow(p,w,d){let o=mesh(p,cached(geos,"shadow"+w+","+d,()=>new T.PlaneGeometry(w,d)),shadowMat,0,.026,0);o.rotation.x=-PI/2;o.castShadow=false}
const rubber=0x101420,trim=0x1d2430,chrome=paint(0xd6e4ee,.38),glass=paint(0x0a1526,.31),led=solid(0xf4ffff),red=solid(0xff2436),cyan=solid(0x32f6ff),yellow=0xffb818
// Rounded rectangular body sections: height, half-width, front, rear, corner radius
function shell(p,k,sections){
 const pts=[],idx=[],N=24
 for(let [y,w,f,b,r] of sections){
 for(let j=0;j<4;j++)for(let i=0;i<6;i++){
 let a=PI/2*(j+i/5)
 pts.push((j===0||j===3?w-r:r-w)+Math.cos(a)*r,y,(j<2?f-r:b+r)+Math.sin(a)*r)
 }}
 for(let j=0;j<sections.length-1;j++)for(let i=0;i<N;i++){
 let a=j*N+i,b=j*N+(i+1)%N;idx.push(a,a+N,b,b,a+N,b+N)}
 let u=N*(sections.length-1)
 if(k!==tinted)for(let i=1;i<N-1;i++)idx.push(u,u+i+1,u+i,0,i,i+1)
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals();return mesh(p,g,k)
}
const specs=[
 {name:'雪铁龙 C5',info:'2010 · 2.3L · 铁银灰',color:0x929da9,w:.97,l:2.39,h:1.47,belt:1.0,wheel:.355,axle:1.46,front:1.16,back:-1.82,top:.36,end:-1.18,stats:[4,4,3]},
 {name:'MINI Cooper',info:'2022 · 四门艺术家版 · 胡椒白',color:0xfff1d7,w:.91,l:2.02,h:1.47,belt:.98,wheel:.345,axle:1.34,front:1.03,back:-1.89,top:.69,end:-1.72,stats:[5,5,2]},
 {name:'奔驰 GLE 350',info:'2025 · 时尚版 · 黑色',color:0x12161e,w:1.045,l:2.46,h:1.83,belt:1.17,wheel:.435,axle:1.55,front:1.2,back:-2.32,top:.55,end:-1.94,stats:[3,3,5]}
]
function vehicle(i){
 if(!specs[i].badge&&!specs[i].electric)return familyBody(i)
 let p=new T.Group(),{w,l,h,belt:B,wheel:R,axle:A,front:F,back:D,top:U,end:E,color}=specs[i]
 let mini=i===1,suv=i===2,k=metallic(color,mini?.27:.61),roof=mini?metallic(0x11131b):k
 let H=h-.09, W=w-.18
 shadow(p,w*3.3,l*2.5)
 box(p,rubber,0,.28,0,w*1.89,.24,l*1.93,.11)
 shell(p,k,[[.24,w-.09,l-.09,-l+.07,.31],[.35,w,l,-l,.27],[B-.19,w,l,-l,.3],[B-.06,w-.035,l-.14,-l+.08,.34],[B,w-.08,F+.1,D-.04,.15]])
 cabin(p,i,specs[i])
 shell(p,tinted,[[B-.005,w-.066,F,D,.13],[B+.03,w-.075,F-.025,D+.024,.125],[H-.034,W+.014,U+.041,E-.037,.151],[H,W,U,E,.18]])
 shell(p,roof,[[H-.015,W+.015,U+.04,E-.045,.2],[h-.02,W-.045,U-.06,E+.025,.23],[h,W-.14,U-.23,E+.17,.23]])
 if(!mini)box(p,glass,0,h+.002,(U+E)/2,W*1.38,.012,(U-E)*.64,.006)
 for(let sign of [-1,1]){
 let side=(y,z)=>[sign*(w-.06-(y-B)*.12/(H-B)),y,z]
 rod(p,k,side(B,F-.09),side(H,U-.09),.046)
 rod(p,roof,side(B,D+.08),side(H,E+.08),.068)
 for(let z of [-.2,D+.455])rod(p,trim,side(B,z),side(H,z+.06),.045)
 rod(p,chrome,side(B,D+.08),side(B,F-.09),.018)
 for(let z of [-.2,D+.55]){
 rod(p,trim,[sign*(w+.002),.37,z],[sign*(w+.002),B-.18,z],.005)
 box(p,chrome,sign*w,B-.15,z+.21,.055,.046,.24,.02)
 }
 if(suv&&!specs[i].electric)rod(p,chrome,[sign*.71,h+.045,E+.08],[sign*.71,h+.045,U-.22],.03)
 box(p,trim,sign*w,.323,0,.05,.085,2.29)
 box(p,chrome,sign*(w+.03),.366,0,.028,.024,2.13)
 box(p,trim,sign*w,B+.015,F-.27,.27,.07,.12,.025)
 box(p,mini?rubber:k,sign*(w+.15),B+.077,F-.25,.25,.145,.19,.062)
 box(p,led,sign*(w+.2),B+.06,F-.15,.12,.018,.012)
 for(let z of [A,-A]){
 let x=sign*(w-.065)
 cyl(p,rubber,x,R,z,R+.038,.192,'x',36)
 ring(p,mini||suv?trim:k,x+sign*.065,R,z,R+.025,.038,'x')
 cyl(p,0x15171c,x,R,z,R,.27,'x',40)
 let xx=x+sign*.139
 fancyWheel(p,sign,R,xx,R,z,i)
 }
 // Rear lamps, bumper, mirrors of the trim
 box(p,chrome,sign*.68,B-.274,-l+.004,.425,.018,.024)
 box(p,red,sign*.67,.319,-l+.015,.279,.027,.026)
 box(p,trim,sign*.695,B-.16,-l+.006,.456,.195,.065,.03)
 box(p,red,sign*.695,B-.145,-l-.031,.39,.109,.028,.01)
 box(p,led,sign*.695,B-.158,-l-.047,.23,.016,.009)
 cyl(p,chrome,sign*.71,.225,-l+.062,.071,.165,'z')
 cyl(p,rubber,sign*.71,.225,-l-.024,.052,.01,'z')
 }
 box(p,trim,0,.275,-l+.038,w*1.8,.112,.13,.052)
 box(p,chrome,0,.327,-l-.017,w*1.63,.019,.019)
 if(suv||mini)box(p,roof,0,h-.067,E-.056,1.49,.062,.207,.029)
 decal(p,specs[i].badge||['C I T R O Ë N','M I N I',specs[i].electric?'GT':'GLE 350'][i],'white',null,i===2?-.32:0,B-.123,-l-.012,i===2?.292:.53,.1).rotation.y=PI
 for(let dir of [1,-1]){
 let y=dir===1?.411:.523
 box(p,trim,0,y,dir*l,.56,.164,.048,.02)
 decal(p,specs[i].plate||(specs[i].electric?'苏A·GT030':njPlates[i]),'white','#1659bb',0,y,dir*(l+.038),.51,.135).rotation.y=dir===1?0:PI
 }
 box(p,trim,0,.289,l-.028,w*1.76,.088,.106,.04)
 if(specs[i].badge)customTrim(p,i,specs[i])
 else if(mini){
 box(p,chrome,0,.61,l-.015,.99,.389,.105,.05)
 box(p,rubber,0,.61,l+.022,.94,.345,.052,.025)
 for(let j=0;j<4;j++)box(p,0x454954,0,.53+j*.065,l+.05,.85,.016,.009)
 box(p,chrome,0,.876,l-.063,.285,.035,.05)
 cyl(p,trim,0,.876,l-.029,.063,.021,'z')
 for(let s of [-1,1]){
 let a=group(p,.647*s,.785,l-.062);a.rotation.x=-.34;a.rotation.y=.22*s
 cyl(a,chrome,0,0,0,.199,.128,'z',36);cyl(a,trim,0,0,.066,.172,.025,'z')
 ring(a,led,0,0,.085,.142,.019);cyl(a,glass,0,0,.086,.097,.021,'z')
 box(a,led,0,0,.105,.173,.033,.01)
 cyl(p,trim,.638*s,.43,l-.025,.094,.102,'z');cyl(p,led,.638*s,.43,l+.028,.064,.01,'z')
 }
 }else{
 box(p,rubber,0,.449,l-.013,1.57,.175,.067,.03)
 for(let s of [-1,1]){
 let a=group(p,s*(suv?.754:.678),B-.205,l-.018)
 a.rotation.y=s*.217;a.rotation.x=-.176
 box(a,trim,0,0,0,.518,.19,.103,.044)
 box(a,glass,0,0,.048,.46,.148,.055,.024)
 box(a,led,0,.034,.08,.429,.033,.012)
 for(let j of [-1,1])box(a,led,j*.1,-.02,.08,.104,.044,.015)
 box(p,chrome,s*.685,.41,l+.025,.233,.037,.028)
 }
 if(specs[i].electric){
 box(p,trim,0,.8,l,1.45,.221,.119,.05)
 box(p,cyan,0,.83,l+.071,1.38,.032,.024)
 for(let side of [-1,1]){
 box(p,cyan,.16*side,.736,l+.071,.29,.028,.025).rotation.z=side*.45
 box(p,trim,.815*side,.53,l-.065,.27,.29,.085,.042)
 }
 }else if(suv){
 box(p,chrome,0,.8,l-.029,1.104,.516,.12,.056)
 box(p,rubber,0,.8,l+.008,1.058,.475,.09,.044)
 for(let j=0;j<4;j++)for(let a=-6;a<=6;a++)box(p,0x788795,a*.073,.674+j*.083,l+.057,.019,.017,.014)
 for(let j of [-1,1])box(p,chrome,0,.8+j*.032,l+.076,1.03,.028,.02)
 cyl(p,rubber,0,.8,l+.105,.201,.038,'z')
 ring(p,chrome,0,.8,l+.136,.173,.016)
 for(let j=0;j<3;j++)rod(p,chrome,[0,.8,l+.155],[.166*Math.sin(j*tau/3),.8+.166*Math.cos(j*tau/3),l+.15],.016)
 }else{
 box(p,rubber,0,.757,l,.991,.174,.041,.02)
 for(let y of [.721,.789])for(let s of [-1,1]){
 rod(p,chrome,[0,y+.07,l+.042],[s*.141,y,l+.042],.019)
 rod(p,chrome,[s*.141,y,l+.042],[s*.549,y,l+.042],.019)
 }
 }
 }
 for(let a of p.children)if(a.material===k)a.userData.body=true
 detailCar(p,specs[i],i)
 return p
}
