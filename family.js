'use strict'
// Half-width, half-length and axle stations in metres. +Z faces forward.
const familySpecs=[
 {w:.93,l:2.4025,h:1.458,wheel:.339,axle:1.4075,belt:1.005,front:1.19,top:.31,end:-.89,back:-1.91,color:0x90959b},
 {w:.8635,l:1.9965,h:1.464,wheel:.311,axle:1.2835,belt:.958,front:1.025,top:.62,end:-1.568,back:-1.873,color:0xf4edda},
 {w:1.009,l:2.4635,h:1.797,wheel:.39,axle:1.4975,belt:1.164,front:1.29,top:.54,end:-1.546,back:-2.272,color:0x090a0e}
]
const arcadeSpecs=specs.map(s=>({...s}))
familySpecs.forEach((s,i)=>Object.assign(specs[i],s))
function panel(p,m,n,r,point,reverse=false){
 const pos=[],uv=[],idx=[]
 for(let j=0;j<=r;j++)for(let i=0;i<=n;i++){
 const a=i/n,b=j/r,[x,y,z,u=a,v=b]=point(a,b)
 pos.push(x,y,z);uv.push(u,v)
 if(i<n&&j<r){
 const k=j*(n+1)+i,l=k+n+1
 idx.push(...(reverse?[k,l,k+1,k+1,l,l+1]:[k,k+1,l,k+1,l+1,l]))
 }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 return mesh(p,g,m)
}
function coachLine(p,k,pts,r){
 const path=new T.CatmullRomCurve3(pts.map(a=>new V(...a)))
 return mesh(p,new T.TubeGeometry(path,Math.max(8,pts.length*2),r,7,false),k)
}
// A single indexed wheel face keeps the split spokes cheap to animate.
function roadWheel(p,sign,R,x,z,i){
 const f=group(p,x,R,z);f.name=z>0?'frontAxle':'rearAxle'
 const hub=group(f);hub.name='hub'
 const rim=R*[.665,.69,.685][i]
 const metal=metallic(i===1?0x88929c:0xc6cbd1,.82,.19)
 const dark=metallic(0x272a30,.64,.29)
 const tire=cached(mats,'rubberSide',()=>new T.MeshStandardMaterial({color:0x161719,roughness:.64}))
 const width=[.225,.205,.275][i]
 const profile=[[rim-.006,.005],[rim+.007,.009],[rim+.011,.005],[rim+.028,.009],[R-.036,.002],[R-.01,-.018],[R,-.037],[R,-width+.03],[R-.015,-width],[rim,-width]]
 const geo=cached(geos,'tyre'+i,()=>new T.LatheGeometry(profile.reverse().map(([r,a])=>new T.Vector2(r,a)),64))
 mesh(f,geo,tire).rotation.z=-sign*PI/2
 cyl(f,0x101117,-sign*.052,0,0,rim,.075,'x',56)
 cyl(hub,metallic(0x393e44,.72,.46),-sign*.016,0,0,rim*.84,.012,'x',48)
 box(f,i===2?0x933a27:0x34383e,0,.025,-rim*.68,.024,rim*.72,rim*.26,.014)
 ring(hub,metal,sign*.011,0,0,rim,.008,'x')
 ring(hub,dark,sign*.007,0,0,rim*.93,.009,'x')
 ring(hub,0x25262a,sign*.008,0,0,R*.85,.002,'x')
 const geometry=cached(geos,'forged'+i,()=>{
 const pts=[],idx=[],colors=[]
 const add=(v,tint)=>{pts.push(...v);colors.push(tint,tint,tint)}
 const n=i===1?8:5
 for(let j=0;j<n;j++)for(const side of (i===1?[0]:[-1,1])){
 const start=pts.length/3
 const sections=[[.21,.016,.023],[.4,.025,.022],[.77,.03,.016],[.99,.013,.013]]
 for(let [r,depth,b] of sections){
 const angle=tau*j/n+side*(.065+r*r*(i===2?.168:.123))+(i===1?.23*r:0)
 if(i===1)b*=1.42
 for(let [a,t,c] of [[-.015,-b,.11],[depth-.004,-b,.3],[depth,-b+.004,.98],[depth,b-.005,.9],[depth-.005,b,.41],[-.015,b,.08]]){
 add([a,rim*r*Math.cos(angle)-t*Math.sin(angle),rim*r*Math.sin(angle)+t*Math.cos(angle)],c)
 }
 }
 for(let k=0;k<3;k++)for(let m=0;m<5;m++){
 const a=start+k*6+m
 idx.push(a,a+6,a+1,a+6,a+7,a+1)
 }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
 })
 mesh(hub,geometry,cached(mats,'machine'+i,()=>new T.MeshStandardMaterial({color:i===1?0x646d77:0xe2e4e6,metalness:.75,roughness:.24,vertexColors:true,envMap:panorama,envMapIntensity:1.55,side:T.DoubleSide}))).scale.x=sign
 cyl(hub,metal,sign*.013,0,0,.065,.023,'x')
 for(let n=0;n<5;n++)cyl(hub,dark,sign*.027,.048*Math.cos(n*tau/5),.048*Math.sin(n*tau/5),.008,.011,'x',6)
 cyl(hub,trim,sign*.026,0,0,.033,.012,'x')
 ring(hub,metal,sign*.032,0,0,.032,.002,'x')
 const logo=group(hub,sign*.033,0,0);logo.rotation.y=sign*PI/2
 if(i===2)for(let j=0;j<3;j++)rod(logo,metal,[0,0,0],[.029*Math.sin(j*tau/3),.029*Math.cos(j*tau/3),0],.003)
 else if(i===1)decal(logo,'MINI','#fff',null,0,0,.001,.05,.019)
 else for(const a of [-1,1])for(const y of [-.012,.003])rod(logo,metal,[0,y+.01,0],[a*.02,y,0],.003)
}
function familyBody(i){
 const s=specs[i],{w,l,h,belt:B,wheel:R,front:F,back:D,top:U,end:E,axle:A}=s
 const p=new T.Group(),mini=i===1,suv=i===2
 const k=metallic(s.color,mini?.27:.61),black=metallic(0x08090c,.76,.3),roof=mini?cached(mats,'pianoRoof',()=>new T.MeshStandardMaterial({color:0x070a0e,roughness:.24,metalness:.68,envMap:panorama,envMapIntensity:.58})):k
 const bright=metallic(0xdfe5eb,.83,.16),base=suv?.255:.176
 const mix=(a,b,t)=>a+(b-a)*t,seq=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n))
 const frontDrop=[.16,.115,.118][i],rearRise=[.019,-.014,-.012][i]
 const cap=(u,d)=>d*(l-(d>0?[.44,.36,.39][i]:[.34,.25,.32][i])*
 (.34*u*u+.39*u**8+.27*(1-Math.sqrt(Math.max(0,1-u**8)))))
 const shoulder=z=>B-frontDrop*Math.max(0,(z-F)/(l-F))**1.62+rearRise*Math.max(0,(-z-1)/(l-1))-.027*z/l+.026*Math.exp(-((z+A)**2)/.25)
 const crown=u=>.034-.064*u**4-.044*u**14
 const hood=(u,z)=>shoulder(z)+crown(u)+(mini?.072:0)*Math.exp(-((Math.abs(u)-.69)**2)/.038-((z-l+.19)**2)/.072)+.017*Math.exp(-((Math.abs(u)-.66)**2)/.007)*Math.max(0,Math.min(1,z-.4))
 const edge=(u,d)=>hood(u,cap(u,d)-d*.046)
 const skirt=t=>1-.078*(1-t)**5-.054*t**7+.018*Math.exp(-((t-.76)**2)/.009)-.028*Math.sin(PI*t)**2
 const endPoint=(u,d,t)=>[w*u*skirt(t),mix(base,edge(u,d),t),cap(u,d)-d*(.081*(1-t)**5+.046*t**5)]
 const arch=R+.046,offset=[-.015,-.046,.065][i]
 const wheelZ=[offset-A,offset+A]
 function low(z){
 const dist=Math.min(...wheelZ.map(a=>Math.abs(z-a)))
 if(dist>arch+.035)return base
 if(dist>arch)return mix(R,base,(dist-arch)/.035)
 return R+Math.sqrt(Math.max(0,arch**2-dist**2))
 }
 function flank(z,t,sign){
 const cut=low(z),top=hood(1,z)
 const y=mix(cut,top,t),v=(y-base)/(top-base)
 return [sign*w*skirt(v),y,z]
 }
 shadow(p,w*3.45,l*2.52)
 box(p,rubber,0,base+.055,0,1.62*w,.115,2*l-.47,.05)
 panel(p,k,80,72,(a,b)=>{
 const u=Math.sin(PI*(a-.5)),z=mix(cap(u,-1)+.046,cap(u,1)-.046,b)
 return [w*u*skirt(1),hood(u,z)-.136*Math.max(0,Math.min(1,(F-z-.12)*4,(z-D-.1)*4,(.91-Math.abs(u))*12)),z]
 },true)
 for(const d of [-1,1]){
 const stamp=new T.MeshStandardMaterial({map:fascia(i,d),transparent:false,alphaTest:.18,roughness:.27,metalness:.23,envMap:panorama,envMapIntensity:.75})
 for(const overlay of [false,true]){
 const face=panel(p,overlay?stamp:k,80,25,(a,t)=>{
 const u=Math.sin(PI*(a-.5)),[x,y,z]=endPoint(u,d,t)
 return [x,y,z+(overlay?.003*d:0),(1+d*u)/2,y/1.25]
 },d<0)
 if(overlay){face.userData.lens=true;face.castShadow=false;face.name=d>0?'headLenses':'tailLenses'}
 }
 }
 for(const sign of [-1,1]){
 const z0=cap(1,-1),z1=cap(1,1)
 panel(p,k,216,22,(a,t)=>flank(mix(z0,z1,a)+(.081*(1-t)**5+.046*t**5)*(1-2*a),t,sign),sign>0)
 // Sculpted arch lip and dark liner behind each tyre.
 for(const z of wheelZ){
 const arc=(t,r)=>[sign*(w-.014+.017*Math.sin(t*PI)),R+r*Math.sin(t*PI),z+r*Math.cos(t*PI)]
 panel(p,rubber,44,2,(t,b)=>{const v=arc(t,arch);v[0]-=sign*b*.38;return v},sign>0)
 coachLine(p,i?rubber:k,[[sign*(w-.045),base,z+arch+.032],...seq(32,t=>arc(t,arch+.003)),[sign*(w-.045),base,z-arch-.032]],mini?.041:suv?.033:.013)
 const contact=mesh(p,cached(geos,'tyreContact',()=>new T.PlaneGeometry(.6,.82)),shadowMat,sign*(w-.153),.017,z)
 contact.rotation.x=-PI/2;contact.castShadow=false
 roadWheel(p,sign,R,sign*(w-.039),z,i)
 }
 const sillLength=(A-arch)*2-.025
 box(p,mini?rubber:k,sign*(w-.055),base+.021,offset,.089,.085,sillLength,.032)
 if(!mini)box(p,trim,sign*(w-.053),base-.018,offset,.07,.026,sillLength,.011)
 const sideAt=(z,t,extra=0)=>[sign*(w*skirt(t)+extra),mix(base,hood(1,z),t),z]
 for(const t of [.16,.76])coachLine(p,t<.5?(suv?bright:trim):k,seq(12,u=>sideAt(mix(-A+.44,A-.44,u),t,.003)),t<.5?.014:.008)
 for(const z of [F-.25,-.13,mini?-1.06:-1.23]){
 const start=Math.max(.04,(low(z)-base)/(hood(1,z)-base)+.01)
 coachLine(p,0x272c34,seq(10,t=>sideAt(z+.035*Math.sin(t*PI),mix(start,.99,t),.004)),.004)
 if(z<0)box(p,mini?bright:k,...sideAt(z+.19,.82,.016),.047,.043,.207,.019)
 }
 if(suv){
 box(p,trim,sign*w,.249,0,.163,.064,2.2,.028)
 box(p,bright,sign*(w+.075),.251,0,.023,.034,2.13,.01)
 }
 const mirror=group(p,sign*(w+.065),B+.046,F-.305)
 box(mirror,trim,-sign*.105,-.038,0,.23,.057,.114,.027)
 box(mirror,mini?black:k,0,0,0,.243,.137,.179,.062)
 box(mirror,bright,0,0,-.087,.198,.105,.02,.01)
 box(mirror,led,sign*.036,-.018,.086,.127,.013,.014)
 }
 // Curved side glass, windscreen, rear screen and a crowned roof.
 const W=w-(mini?.133:suv?.201:.198),H=h-.068
 function glassPoint(u,t,d){
 const round=(mini?.06:.108)*Math.sin(PI*t)
 const center=d>0?mix(F,U,t)+round:mix(D,E,t)-round
 const x=mix(w-.089,W,t)+.018*Math.sin(t*PI)
 const z=center-d*(.108*u*u+.041*u**8)*(1-.4*t)
 return [u*x,mix(hood(u,z)-.012,H,t)+.024*(1-u*u)*t,z]
 }
 const side=(d,t,a)=>{
 const f=glassPoint(d,t,1),b=glassPoint(d,t,-1)
 return f.map((n,j)=>mix(n,b[j],a)+(j===1?(.036*t-(mini?.008:.037)*(1-t))*Math.sin(PI*a):0))
 }
 cabin(p,i,s)
 for(const d of [-1,1]){
 panel(p,tinted,30,10,(a,t)=>glassPoint(a*2-1,t,d),d<0)
 panel(p,tinted,24,12,(a,t)=>side(d,t,a),d<0)
 for(const [lo,hi,m] of [[0,.029,mini?black:k],[.395,.447,black],[.733,.758,black],[mini?.93:suv?.818:.784,1,mini?black:k]]){
 panel(p,m,6,12,(a,t)=>{
 const v=side(d,t,mix(lo-(hi===1?t*(mini?.018:.052):0),hi,a));v[0]+=d*.007;return v
 },d<0)
 }
 for(const q of [-1,1])coachLine(p,mini?black:k,seq(10,t=>glassPoint(d,t,q)),q>0?.032:.044)
 for(const t of [0,1])coachLine(p,mini&&t?black:bright,seq(12,a=>side(d,t,a)),t?.017:.014)
 if(suv)coachLine(p,bright,[[.69*d,h-.018,E],[.69*d,h+.036,E+.28],[.69*d,h+.046,-.6],[.69*d,h+.027,U-.23],[.69*d,h-.024,U]],.025)
 coachLine(p,k,seq(12,t=>{const z=mix(F,l-.19,t),u=d*(.62+.087*t);return [u*w*skirt(1),hood(u,z),z]}),.009)
 }
 panel(p,roof,32,18,(a,b)=>{
 const u=a*2-1,z=mix(glassPoint(u,1,-1)[2]-.042,glassPoint(u,1,1)[2]+.042,b)
 return [u*(W+.038),h-.049*u**4-.041*(2*b-1)**4,z]
 },true)
 for(const d of [-1,1]){
 const capMaterial=mini?black:k
 panel(p,capMaterial,30,4,(a,t)=>{
 const u=a*2-1,[x,y,z]=glassPoint(u,1,d)
 return [x+u*.038*t,mix(y-.008,h-.049*u**4-.041,t),z+d*.042*t]
 },d<0)
 panel(p,capMaterial,30,5,(a,t)=>{
 const v=side(d,1,a)
 return [v[0]+d*.038*t,mix(v[1]-.009,h-.049-.041*(2*a-1)**4,t),v[2]+.042*(1-2*a)*t]
 },d<0)
 }
 if(i){
 box(p,black,0,H+.004,E-.065,W*2+.089,.058,.231,.026)
 box(p,0x890719,0,H-.005,E-.18,.48,.023,.012,.005)
 coachLine(p,trim,seq(12,t=>{const [x,y,z]=glassPoint(t*.78-.11,.126+t*.031,-1);return [x,y,z-.018]}),.014)
 }
 for(const sign of [-1,1]){
 const strip=seq(24,a=>{const v=side(sign,0,a);v[0]+=sign*.013;v[1]+=.009;return v})
 coachLine(p,bright,strip,mini?.009:.012)
 if(suv)coachLine(p,bright,seq(13,t=>{const v=side(sign,t,.814-.048*t);v[0]+=sign*.014;return v}),.012)
 }
 if(i!==1){
 const fin=group(p,0,h-.006,E+.12)
 panel(fin,k,24,7,(a,b)=>[.043*Math.cos(tau*a)*(1-b),.082*b,.113*Math.sin(tau*a)*(1-b)-.045*b],true)
 }
 if(!mini)panel(p,black,26,14,(a,b)=>{
 const u=(2*a-1)*.74,t=(b-.5)*(suv?.76:.58),z=(U+E)/2+t*(U-E)
 return [u*(W+.038),h+.003-.049*u**4-.041*(2*t)**4,z]
 },true)
 familyJewelry(p,i,s,bright,endPoint)
 for(const part of p.children)if(part.material===k)part.userData.body=true
 return p
}

// Artwork is projected over the curved nose and tail rather than flat billboards.
function fascia(i,d){
 return canvasTex(2000,1250,c=>{
 c.scale(2,2)
 function shape(path,color,line,width=4){
 const a=new Path2D(path)
 if(color){c.fillStyle=color;c.fill(a)}
 if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(a)}
 }
 const stroke=(p,k,r)=>shape(p,null,k,r)
 function rect(x,y,w,h,k,r=0){
 c.fillStyle=k;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
 }
 function oval(x,y,rx,ry,k,l,r=4){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=k;c.fill()
 if(l){c.strokeStyle=l;c.lineWidth=r;c.stroke()}
 }
 function both(fn){c.save();fn();c.translate(1000,0);c.scale(-1,1);fn();c.restore()}
 function gradient(y,h,...colors){
 const g=c.createLinearGradient(0,y,0,y+h)
 colors.forEach((k,j)=>g.addColorStop(j/(colors.length-1),k));return g
 }
 const silver='#d4dee6',dark='#0a101a',white='#ecfcff',ruby='#890317',hot='#ff2336'
 const lens=y=>gradient(y,96,'#28303e','#cad9e2','#3b4559','#181c24')
 function projector(x,y,r){
 oval(x,y,r,r,dark,silver,3);oval(x,y,r*.73,r*.73,'#516079','#b0bacb',2)
 oval(x,y,r*.46,r*.46,'#d9f8ff');oval(x-3,y-4,r*.29,r*.26,white)
 }
 function slats(x,y,w,n,step){
 for(let j=0;j<n;j++)rect(x,y+j*step,w,3,'#424956',1)
 }
 function wing(y){
 both(()=>{for(let a=0;a<4;a++)rect(418+8*a,y-13+a*8,72-8*a,4,silver)})
 oval(500,y,26,23,dark,silver,4)
 c.fillStyle='white';c.font='bold 12px Arial';c.textAlign='center';c.fillText('MINI',500,y+4)
 }
 if(d>0){
 if(i===0){
 rect(227,245,546,67,dark,11);slats(242,254,516,5,11)
 shape('M147 377 Q500 353 853 377 L784 480 Q500 507 216 480Z',dark,'#56616a',6)
 slats(218,394,564,6,15)
 both(()=>{
 shape('M18 172 Q77 193 256 248 L253 310 Q104 316 21 276Z',lens(207),dark,5)
 projector(189,267,29);projector(115,246,32)
 stroke('M27 239 Q78 307 225 298',white,5)
 shape('M45 385L158 400L183 471L58 456Z',dark,silver,4)
 projector(110,431,22)
 })
 }else if(i===1){
 shape('M335 232 Q500 211 665 232 Q769 284 795 381 L723 478 Q500 496 277 478 L205 381 Q231 284 335 232Z',dark,'#242b32',13)
 slats(312,250,376,6,12);slats(285,407,430,5,14)
 c.save();c.globalCompositeOperation='destination-out';rect(226,324,548,74,'#fff',27);c.restore()
 wing(207)
 both(()=>{
 shape('M39 348 Q99 329 158 373 L178 467 L72 461Z',dark)
 stroke('M81 366 L125 388 L142 450',silver,6)
 })
 }else{
 shape('M214 135 Q500 108 786 135 L771 278 Q730 333 500 336 Q270 333 229 278Z',dark,silver,7)
 for(let j=0;j<9;j++)for(let a=0;a<27;a++){
 const x=248+a*19+(j%2?9:0),y=150+j*19
 if(y>292&&Math.abs(x-500)>164)continue
 shape('M'+x+' '+y+'l-4 6 4-2 4 2Z',silver)
 }
 rect(225,215,550,18,silver,6);rect(227,222,546,6,'#697581')
 rect(262,385,476,81,dark,19);slats(285,392,430,5,15)
 both(()=>{
 shape('M17 114 Q116 116 224 144 L217 231 L44 214Z',lens(117),dark,5)
 projector(82,165,30);projector(163,174,28)
 stroke('M35 136 L180 153 Q201 158 202 180',white,10)
 stroke('M42 158 L53 199 L111 204 M124 174 L129 206 L194 211',white,8)
 shape('M38 332 L220 354 L248 460 L44 454Z',dark,'#555d68',5)
 for(let n=0;n<3;n++)rect(71,361+n*28,131,8,'#78818b',4)
 })
 stroke('M76 467 Q500 505 924 467',silver,11)
 }
 }else{
 if(i===0){
 both(()=>{
 shape('M11 132 L157 148 L267 197 Q229 277 147 269 L29 239Z',gradient(138,133,'#ff4544','#960319','#d91324','#56041c'),ruby,6)
 shape('M40 177 L169 193 L218 219 L68 213Z',silver)
 stroke('M21 160 Q150 170 248 206 M34 227 Q131 258 223 241',hot,10)
 stroke('M165 143 L148 269 L200 353','#343d45',3)
 rect(74,408,125,15,ruby,6)
 })
 stroke('M222 354 Q500 374 778 354',silver,8)
 }else if(i===1){
 wing(199)
 rect(294,245,412,32,dark,15);rect(304,248,392,9,silver,4)
 both(()=>{
 rect(60,154,163,175,silver,51);rect(67,160,149,163,dark,47)
 rect(76,169,131,144,ruby,39)
 stroke('M83 188 L190 295 M85 293 L195 185','#ff6663',11)
 stroke('M142 173 V309 M78 239 H204',dark,29)
 stroke('M142 173 V309 M78 239 H204',hot,18)
 rect(87,256,105,9,'#f8ddce',4)
 rect(90,425,127,18,ruby,8)
 })
 }else{
 both(()=>{
 shape('M11 105 Q137 114 360 160 L331 205 L59 201 Q24 193 11 105Z',gradient(110,100,'#e12837','#7f0110','#da0b18','#4e0617'),ruby,6)
 stroke('M41 127 L157 145 L145 181 L64 176Z M178 150 L318 170 L300 186 L168 183Z',hot,10)
 stroke('M49 153 L142 164 M184 170 L285 179',silver,5)
 stroke('M164 113 L154 208 L216 336',dark,4)
 rect(62,359,152,18,ruby,8)
 })
 rect(175,330,650,8,silver,4)
 }
 rect(32,467,936,60,dark,30)
 }
 })
}
const brightLens=metallic(0x6b86a0,.77,.095)
function familyJewelry(p,i,s,chrome,point){
 const {l,w,belt}=s
 // Follow the same curved panel used by the lens artwork (coordinates in its UV atlas).
 function ribbon(d,coords,r,m){
 for(const side of [-1,1]){
 const nodes=coords.map(([a,b])=>{
 const u=side*(1-a/500),y=1.25-b/500
 const base=point(u,d,0)[1],top=point(u,d,1)[1]
 const [x,,z]=point(u,d,Math.min(1,Math.max(0,(y-base)/(top-base))))
 return [x,y,z+d*.008]
 })
 coachLine(p,m,nodes,r)
 }
 }
 const smoke=metallic(0x202225,.53,.26),ruby=metallic(0xb10a15,.37,.17)
 if(i===0){
 ribbon(1,[[26,244],[63,274],[119,290],[170,296],[225,298]],.005,led)
 ribbon(1,[[158,379],[285,368],[500,364]],.008,smoke)
 ribbon(1,[[59,456],[114,465],[183,471]],.005,chrome)
 ribbon(-1,[[29,231],[92,253],[160,266],[220,248],[257,207]],.008,ruby)
 ribbon(-1,[[222,354],[355,362],[500,364]],.009,chrome)
 }else if(i===1){
 ribbon(1,[[210,378],[238,316],[283,264],[335,232],[430,222],[500,222]],.012,smoke)
 ribbon(1,[[211,385],[277,478],[380,487],[500,487]],.013,smoke)
 ribbon(-1,[[60,205],[69,172],[106,154],[170,154],[207,166],[222,201],[222,280],[210,316],[175,328],[108,328],[70,311],[60,275],[60,205]],.008,smoke)
 }else{
 ribbon(1,[[215,140],[219,202],[231,273],[274,302],[389,331],[500,336]],.011,chrome)
 ribbon(1,[[217,136],[306,126],[500,121]],.011,chrome)
 ribbon(1,[[232,220],[339,221],[409,221]],.011,chrome)
 ribbon(1,[[45,143],[110,150],[180,157],[200,179]],.007,led)
 ribbon(1,[[76,467],[220,481],[500,486]],.014,chrome)
 ribbon(-1,[[29,118],[124,127],[189,143],[345,165]],.006,ruby)
 ribbon(-1,[[175,330],[306,330],[500,330]],.009,chrome)
 }
 for(const d of [-1,1]){
 const m=i===1?rubber:smoke
 if(i!==2)ribbon(d,[[48,498],[120,511],[252,521],[500,524]],i===1?.023:.012,m)
 }
 const bar=(d,coords,r,m=chrome)=>coachLine(p,m,coords.map(([x,y])=>{
 const u=x/w
 const top=point(u,d,1)[1],base=point(u,d,0)[1]
 return [x,y,point(u,d,(y-base)/(top-base))[2]+d*.014]
 }),r)
 for(const d of [1,-1]){
 const y=d>0?[.555,.526,.54][i]:[.649,.567,.745][i]
 const z=point(0,d,(y-.2)/(belt-.2))[2]
 box(p,trim,0,y,z,.507,.151,.056,.017)
 decal(p,njPlates[i],'white','#134dba',0,y,z+d*.032,.454,.123).rotation.y=d===1?0:PI
 if(i===2){
 const r=d>0?.17:.071,Y=d>0?.802:1.005,Z=point(0,d,d>0?.62:.83)[2]+.026*d
 cyl(p,rubber,0,Y,Z,r,.028,'z')
 ring(p,chrome,0,Y,Z+d*.016,r,r*.063)
 for(let j=0;j<3;j++)rod(p,chrome,[0,Y,Z+.026*d],[r*Math.sin(j*tau/3),Y+r*Math.cos(j*tau/3),Z+.026*d],r*.071)
 }
 }
 if(i===0){
 for(let a of [-1,1])for(let y of [.658,.727]){
 bar(1,[[0,y+.074],[a*.135,y],[a*.283,y-.003],[a*.48,y+.003]],.017)
 bar(-1,[[0,y+.161],[a*.107,y+.115]],.015)
 }
 }else if(i===1){
 for(const sign of [-1,1]){
 const lamp=group(p,sign*.576,.739,l-.096)
 lamp.rotation.order='YXZ';lamp.rotation.y=sign*.39;lamp.rotation.x=-.34
 const bezel=cyl(lamp,metallic(s.color,.27),0,0,-.047,.204,.162,'z',48)
 bezel.userData.body=true
 cyl(lamp,chrome,0,0,.036,.191,.04,'z',48)
 cyl(lamp,trim,0,0,.057,.179,.035,'z',48)
 ring(lamp,led,0,0,.079,.144,.014)
 cyl(lamp,brightLens,0,0,.079,.104,.025,'z')
 cyl(lamp,rubber,0,0,.095,.088,.014,'z')
 cyl(lamp,brightLens,0,0,.105,.062,.01,'z')
 cyl(lamp,led,0,0,.113,.031,.006,'z')
 box(lamp,chrome,0,-.066,.111,.207,.012,.008)
 }
 }else{
 for(const sign of [-1,1]){
 box(p,chrome,sign*.661,.314,-l+.146,.316,.105,.171,.041)
 box(p,rubber,sign*.661,.314,-l+.057,.268,.069,.023,.02)
 }
 }
 if(i){
 bar(-1,[[-.76,.328],[-.43,.327],[0,.324],[.43,.327],[.76,.328]],.012)
 }
 const names=[['东风雪铁龙','C5  2.3'],['','COOPER'],['GLE 350','4MATIC']][i]
 for(const [j,label] of names.entries())if(label){
 const x=j?-.491:.491,y=[.664,.555,.782][i]
 const a=decal(p,label,'#eff4ff',null,x,y,point(x/w,-1,.55)[2]-.012,.296,.066)
 a.rotation.y=PI-x*.32
 }
 if(i!==2)for(let j=0;j<(i?1:2);j++){
 const x=.616-j*.126
 cyl(p,chrome,x,.231,-l+.128,.055,.222,'z')
 cyl(p,rubber,x,.231,-l+.014,.046,.012,'z')
 }
}
