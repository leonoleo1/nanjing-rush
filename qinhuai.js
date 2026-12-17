'use strict'
// Compressed game coordinates. Each intersection is 200 game metres apart.
const residences=[[0,600,'武定新村'],[200,800,'乔虹苑'],[600,200,'四方新村'],[1000,0,'银龙花园']]
const juniorSchools=[
 [-800,400,'文枢初中','南京市文枢初级中学','钓鱼台19号'],
 [-400,200,'中华中学初中部','南京市中华中学初中部','中华路369号'],
 [600,-200,'南师附中行知分校','南京师范大学附属中学行知分校','光华路73号'],
 [400,-400,'郑和外国语学校','南京郑和外国语学校','富丽山庄40幢']
]
const njPlates=['苏A·GAME1','苏A·GAME2','苏A·GAME3']
// West to east and north to south. Gaps are playable, unnamed local links.
const northSouth=['凤台路','钓鱼台','中山南路','中华路','太平南路','龙蟠中路','大明路','苜蓿园大街','海福巷','友谊河路','双麒路']
function roadBetween([x,z],[a,b]){
 const u=(x+a)/2,v=(z+b)/2
 if(x===a){
 if(x===-800)return v<0?'莫愁路':v<200?'仙鹤街':v<400?'钓鱼台':'支路'
 if(x===-600&&v<= -800)return '中山路'
 if(x===-400)return v< -200?'洪武路':v<400?'中华路':'雨花路'
 if(x===-200)return v< -200?'太平南路':v<200?'平江府路':'支路'
 if(x===0)return v<100?'龙蟠中路':'龙蟠南路'
 if(x===200)return v< -200?'御道街':v<200?'支路':'大明路'
 if(x>=400&&(v>400||v< -600&&x>400))return '支路'
 return northSouth[x/200+5]||'支路'
 }
 switch(z){
 case -800:return u< -600?'汉中路':'中山东路'
 case -600:return u< -600?'石鼓路':u< -200?'淮海路':u<0?'常府街':'支路'
 case -400:return u< -600?'建邺路':u<0?'白下路':u<400?'瑞金路':'支路'
 case -200:return u< -600?'升州路':u<0?'建康路':u<200?'大光路':'光华路'
 case 0:return u< -400?'支路':u< -200?'瞻园路':u<0?'长乐路':'支路'
 case 200:return u< -400?'集庆路':u<0?'长乐路':'支路'
 case 400:return u>=0&&u<200?'秦虹路':'支路'
 case 600:return u<200?'应天大街':'支路'
 case 800:return u>=0&&u<200?'宏光路':'支路'
 default:return '支路'
 }
}
const mainStreet=name=>/中山|龙蟠|应天|光华路|苜蓿园|中华路|建康路|大光路|白下路|瑞金路|集庆路|长乐路|大明路/.test(name)
function streetList(from,path){
 const all=[from,...path]
 return path.map((q,i)=>roadBetween(all[i],q)).filter((s,i,l)=>s!==l[i-1]).join(' → ')
}
// Dijkstra with incoming heading in the state to price turns. Penalise reused edges.
function districtPath(from,to,mode=0,used=new Map()){
 const queue=[{pt:from.slice(0,2),dir:-1,cost:0,path:[]}],seen=new Set()
 while(queue.length){
 queue.sort((a,b)=>b.cost-a.cost)
 const {pt,dir,cost,path}=queue.pop(),[x,z]=pt,key=[x,z,dir].join()
 if(seen.has(key))continue
 seen.add(key)
 if(x===to[0]&&z===to[1]){
 const points=[from,...path]
 for(let i=1;i<points.length;i++){
 const k=[...points[i-1].slice(0,2),...points[i]].join()
 used.set(k,(used.get(k)||0)+1)
 }
 return path.slice(0,-1).filter(([a,b],i)=>{
 const prev=points[i],next=points[i+2]
 return prev[0]!==next[0]&&prev[1]!==next[1]||roadBetween(prev,[a,b])!==roadBetween([a,b],next)
 })
 }
 for(const [d,[dx,dz]] of [[0,-200],[-200,0],[200,0],[0,200]].entries()){
 const next=[x+dx,z+dz]
 if(next.some(n=>Math.abs(n)>1000)||path.some(p=>p[0]===next[0]&&p[1]===next[1])||next[0]===from[0]&&next[1]===from[1])continue
 const road=roadBetween(pt,next),reuse=used.get([...pt,...next].join())||0
 const weight=road==='支路'?(mode===2?1.25:2.3):mainStreet(road)?(mode===2?1.35:1):(mode===1?1.65:1.1)
 queue.push({pt:next,dir:d,cost:cost+weight+(dir!==-1&&d!==dir?[.85,.45,.12][mode]:0)+reuse*2.7,path:[...path,next]})
 }
 }
 throw Error('无法连接接送地点')
}
function alignDeparture(p,from){
 const [x,z]=from,[a,b]=p.path[0]
 p.a=p.travel=Math.atan2(a-x,z-b)
 p.x=x+3*Math.cos(p.a);p.z=z+3*Math.sin(p.a)
}
let gateRoot
function setDistrict(){
 const [a,b]=state.district
 const home=residences[a],school=juniorSchools[b]
 eveningHome.splice(0,3,...home)
 stops[0]=school.slice(0,3)
 for(const stage of [0,1]){
 const used=new Map()
 routes.forEach((r,i)=>r.path[stage]=districtPath(startPoint(stage),stops[stage],i,used))
 }
 $('district').textContent='南京 · 秦淮　'+home[2]+' → '+school[2]+'　⌄'
 if(city){
 const shopMesh=gateRoot.getObjectByName('shopFronts')
 if(shopMesh){shopMesh.geometry.dispose();shopMesh.material.dispose()}
 city.remove(gateRoot);landmarks()
 }
}
function chooseDistrictHome(){
 if(trip||leaving)return
 let [a,b]=state.district
 modal.className='planner districtPicker'
 modal.innerHTML='<div class="shophead"><h2>南京 · 秦淮区</h2><button class="close" aria-label="关闭">×</button></div><p>选择早晚接送地点。路网按游戏比例改编，距离为游戏里程。</p><div class="placeGrid"><section><h3>出发小区</h3></section><section><h3>就读初中</h3></section></div><p id="localTrip"></p><button class="primary" id="applyDistrict">保存接送地点</button>'
 modal.querySelector('.close').onclick=()=>modal.close()
 function refresh(){
 modal.querySelectorAll('section').forEach((section,j)=>{
 section.querySelectorAll('button').forEach((button,k)=>button.setAttribute('aria-pressed',k===(j?b:a)))
 })
 const home=residences[a],school=juniorSchools[b],path=[...districtPath(home,school),school]
 $('localTrip').textContent='上学直达约 '+(lengthOf(home,path)/1000).toFixed(1)+' km　'+streetList(home,path)+'\n送到学校后前往新街口上班。'
 }
 modal.querySelectorAll('section').forEach((section,j)=>{
 ;(j?juniorSchools:residences).forEach((q,k)=>{
 const btn=document.createElement('button')
 btn.innerHTML='<b>'+(q[3]||q[2])+'</b><small>'+(q[4]||(k<2?'秦虹街道':'光华路街道'))+'</small>'
 btn.onclick=()=>{if(j)b=k;else a=k;refresh()}
 section.append(btn)
 })
 })
 $('applyDistrict').onclick=()=>{state.district=[a,b];setDistrict();save();modal.close()}
 refresh();modal.showModal()
}
function localSigns(tile,area){
 const {x,z}=tile.position
 if(area.userData.signX===x&&area.userData.signZ===z)return
 area.userData.signX=x;area.userData.signZ=z
 area.traverse(o=>{
 const info=o.userData.sign
 if(!info)return
 const [side,q,direction]=info,dx=[0,1,0,-1][side],dz=[1,0,-1,0][side]
 const corner=[x+direction*dz*100+dx*100,z-direction*dx*100+dz*100]
 const along=roadBetween(corner,[corner[0]+direction*dz*200,corner[1]-direction*dx*200])
 const cross=roadBetween(corner,[corner[0]+direction*dx*200,corner[1]+direction*dz*200])
 const name=q?along:cross
 const label=(q?'↑ ':'↱ ')+name
 
 o.material=cached(mats,'road-sign-'+label,()=>decal(new T.Group(),label,'#fff',null,0,0,0,4.8,1.51).material)
 })
}

function homeArch(parent){
 const [x,z,name]=eveningHome
 const a=group(parent,x,0,z-22)
 for(const side of [-1,1]){
 const post=group(a,side*11.7,0,0)
 box(post,0xe6ddcb,0,3.5,0,1.34,7,1.2)
 box(post,0x525566,0,.7,0,1.6,1.4,1.5)
 for(let y of [5.7,6.1])box(post,0x78372b,0,y,0,2.7,.26,2)
 for(let offset of [-1,1]){
 cyl(post,0xb23522,offset*1.1,5,0,.39,1.06)
 cyl(post,0xffb84b,offset*1.1,4.42,0,.21,.15)
 }
 }
 for(let tier of [0,1]){
 const width=tier?6.9:14.6,y=tier?8.72:7
 box(a,0x7e3025,0,y-.55,0,width*1.92,1.21,1.64)
 for(let j=-14;j<=14;j++){
 const u=j/14
 box(a,0x283346,width*u,y+.64*u**4,0,width/13,.34,2.57).rotation.z=u**3*.24
 }
 }
 for(const d of [-1,1]){
 decal(a,'南京 · 秦淮区','#fff3cd','#842e21',0,6.47,d*.84,5.8,1.12).rotation.y=d<0?PI:0
 decal(a,name,'#ffdb80','#192936',0,8.1,d*.84,5.46,1.39).rotation.y=d<0?PI:0
 }
}

function currentStreet(p){
 const x=near(p.x),z=near(p.z)
 const across=Math.abs(p.x-x)>14||Math.abs(p.z-z)<14&&Math.abs(Math.sin(p.a))>.707
 return across?roadBetween([p.x-1,z],[p.x+1,z]):roadBetween([x,p.z-1],[x,p.z+1])
}
// Schematic projection. The southeast corridors fan out away from the old city.
function districtPoint([x,z]){
 const east=Math.max(0,x)/1000,south=Math.max(0,z+200)/1200
 return [161+.137*x+south*(8+8*east)-9*east*Math.cos(z/350),158+.136*z+east*(19+11*Math.sin(z/240))-5*Math.sin(x/250)*south]
}
function districtLine(path){
 let points=[path[0]]
 for(let i=1;i<path.length;i++){
 const [x,z]=path[i-1],[u,v]=path[i],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/60))
 for(let k=1;k<=n;k++)points.push([x+(u-x)*k/n,z+(v-z)*k/n])
 }
 return points.map(q=>districtPoint(q).map(n=>n.toFixed(1)).join(',')).join(' ')
}
function districtMap(mode='day'){
 let svg='<rect width="330" height="330" fill="#102639"/><path fill="#194342" d="M4 9H325V87L231 70L180 31H4ZM183 292L318 204V320H183Z"/><path stroke="#14628a" stroke-width="7" fill="none" d="M5 153Q34 172 40 208T107 224 Q165 227 161 155L216 61 M162 147 Q145 169 121 153T103 220"/><ellipse cx="223" cy="83" rx="8" ry="19" fill="#14628a"/>'
 for(let x=-1000;x<=1000;x+=200)for(let z=-1000;z<=1000;z+=200){
 for(const target of [[x+200,z],[x,z+200]]){
 if(target.some(n=>n>1000))continue
 const name=roadBetween([x,z],target),main=mainStreet(name)
 svg+='<polyline fill="none" stroke="'+(name==='支路'?'#253e51':main?'#51677a':'#385064')+'" stroke-width="'+(main?3.5:1.8)+'" stroke-linecap="round" points="'+districtLine([[x,z],target])+'"/>'
 }
 }
 svg+='<g style="font:10px sans-serif;fill:#c5dbe3;stroke:#112739;stroke-width:3;paint-order:stroke;text-anchor:middle">'
 for(const [x,y,name,angle=0] of [[27,26,'▲ 北'],[73,41,'新街口'],[152,39,'中山东路'],[218,78,'月牙湖'],[63,130,'升州路'],[129,124,'建康路'],[252,143,'光华路',9],[70,82,'中山南路',90],[173,78,'龙蟠中路',90],[204,202,'大明路',80],[119,149,'夫子庙'],[96,207,'中华门'],[70,235,'外秦淮河'],[179,260,'秦虹'],[267,185,'四方新村'],[278,309,'秦淮 · 示意图']].filter(q=>!(mode==='roam'&&sites.some(p=>p[2]===q[2]))&&!(mode==='night'&&['新街口','中华门','秦虹','四方新村'].includes(q[2]))))svg+='<text transform="translate('+x+' '+y+') rotate('+angle+')">'+name+'</text>'
 return svg+'</g>'
}
function districtShops(parent){
 const root=group(parent)
 // Front faces the carriageway, with a blade sign visible on approach.
 for(const [x,z,turn,name,color,old] of [
 [478,-217,0,'华润苏果光华路店',0xb5312d],[510,-217,0,'宝庆银楼',0x72211c],
 ...juniorSchools.flatMap(([x,z,name,full],i)=>i===state.district[1]?[]:i===2?[[x+43,z-17,0,full,0x803627]]:[[x+17,z+43,-1,full,0x803627]]),
 [-583,-748,-1,'南京新百',0x882e37],[-583,-662,-1,'中央商场',0x36465a],
 [-617,-543,1,'大洋百货',0x234f60],[-710,-783,2,'金鹰国际购物中心',0x51453e],
 [-355,-183,2,'鹏欣水游城',0x007e93],[-353,-17,0,'瞻园',0x722a1f,true],
 [-217,-103,1,'江南贡院',0x64352b,true],[-265,217,2,'老门东',0x6b3126,true],

 ]){
 const a=group(root,x,0,z);a.rotation.y=turn*PI/2
 box(a,old?0xf2e4cb:0x314655,0,5,-1,24,10,3)
 for(let j=-10;j<=10;j+=4){
 box(a,old?0x462e24:0x639cb6,j,3,.56,3.65,5,.16)
 box(a,old?0x982f1e:0xbecfd3,j-1.9,3,.74,.27,6,.25)
 if(old){cyl(a,0xcc291d,j,5,1.7,.51,1.27);cyl(a,0xfeb742,j,4.31,1.7,.23,.16)}
 }
 box(a,color,0,7,.9,24,2.7,1)
 decal(a,name,'#fff1c6',null,0,7,1.43,Math.min(20,name.length*2.35),2.2)
 for(const side of [-1,1]){
 box(a,0xe1ae5c,0,7+side*1.31,1.43,24,.08,.12)
 decal(a,name,'#fff',null,10+side*.23,7.1,2.5,4.7,1.12).rotation.y=side*PI/2
 }
 box(a,color,10,7.1,2.5,.44,1.6,5)
 if(old)for(let k=-12;k<=12;k++)box(a,0x25343b,k,9+(k/12)**6,0,1.15,.65,5)
 else for(let k=0;k<3;k++)box(a,0x9edadd,0,8.8+k*.42,.7,24,.15,.15)
 }
 batch(root).name='shopFronts'
}
