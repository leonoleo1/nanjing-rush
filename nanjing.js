'use strict'
// The road graph is independent of the original 200 m arcade grid.
let nanjing,routePlan
const arcadeTips=$('tips').textContent
const njSpots=[
 [-160,460,'武定新村','秦虹路'],[260,1020,'乔虹苑','秦虹路'],[3640,85,'四方新村','光华路'],[4765,1053,'银龙花园'],
 [-2348,275,'文枢初中','钓鱼台'],[-1955,-379,'中华中学初中部','中华路'],[1940,-410,'南师附中行知分校','光华路'],[2666,-1426,'郑和外国语学校'],
 [-1995,-2780,'新街口','中山南路'],[-2216,338,'中华门'],[-1531,-404,'夫子庙'],[-1598,516,'老门东'],[-588,-812,'东水关'],[2080,-1306,'月牙湖'],[-2832,-2013,'朝天宫'],[12,-2628,'西安门'],[-1808,-854,'鹏欣水游城'],[-1914,-2510,'中央商场'],[-1931,-2770,'南京新百'],[-2057,-2556,'大洋百货']
]
function buildNanjing(){
 if(nanjing)return nanjing
 const nodes=[],edges=[],lookup=new Map(),bins=new Map()
 function node(x,z){
 const key=x+','+z
 if(!lookup.has(key)){
 const n={x,z,id:nodes.length,out:[],in:[],adj:[],height:0}
 nodes.push(n);lookup.set(key,n)
 }
 return lookup.get(key)
 }
 for(const [name,kind,level,one,pts] of njRoadData[0]){
 const fast=/motorway|trunk/.test(kind)
 const width=fast?6.8:/primary|secondary/.test(kind)?(one?5.7:8.6):/residential|living/.test(kind)?4.1:5.6
 let a=node(pts[0],pts[1])
 for(let j=2;j<pts.length;j+=2){
 const b=node(pts[j],pts[j+1]),len=dist(a,b)
 if(len<.05)continue
 const e={a,b,kind,name:name||(fast?'快速路':kind.includes('link')?'匝道':'街巷'),level,one,width,len,fast,dx:(b.x-a.x)/len,dz:(b.z-a.z)/len}
 edges.push(e);a.adj.push(e);b.adj.push(e)
 a.out.push({to:b,e});b.in.push({to:a,e})
 if(!one){b.out.push({to:a,e});a.in.push({to:b,e})}
 for(let i=0;i<=Math.ceil(len/50);i++){
 const t=i/Math.ceil(len/50),x=Math.floor((a.x+(b.x-a.x)*t)/100),z=Math.floor((a.z+(b.z-a.z)*t)/100),key=x+','+z
 if(!bins.has(key))bins.set(key,new Set())
 bins.get(key).add(e)
 }
 a=b
 }
 }
 // Mark the component reachable in both directions so all offered trips have a return path.
 const center=nodes.find(n=>n.adj.some(e=>e.name==='中山南路'))
 for(const dir of ['in','out']){
 const queue=[center];center[dir+'OK']=true
 for(const n of queue)for(const {to} of n[dir])if(!to[dir+'OK']){to[dir+'OK']=true;queue.push(to)}
 }
 for(const n of nodes){
 n.live=n.inOK&&n.outOK
 n.height=n.adj.reduce((v,e)=>v+e.level*5.8,0)/n.adj.length
 }
 for(let i=0;i<16;i++)for(const e of edges){
 const d=e.a.height-e.b.height,excess=Math.max(0,Math.abs(d)-e.len*.095)*Math.sign(d)*.5
 e.a.height-=excess;e.b.height+=excess
 }
 function local(x,z,r=1){
 const out=new Set(),u=Math.floor(x/100),v=Math.floor(z/100)
 for(let i=u-r;i<=u+r;i++)for(let j=v-r;j<=v+r;j++){
 const list=bins.get(i+','+j)
 if(list)for(const e of list)out.add(e)
 }
 return out
 }
 function nearest(x,z,height=0,angle=null){
 let best=Infinity,result
 for(const e of local(x,z)){
 if(!e.a.live||!e.b.live)continue
 const u=clamp((x-e.a.x)*e.dx+(z-e.a.z)*e.dz,0,e.len)
 const a=e.a.x+e.dx*u,b=e.a.z+e.dz*u,h=e.a.height+(e.b.height-e.a.height)*u/e.len
 const d=Math.hypot(x-a,z-b)
 const cost=d+Math.abs(h-height)*3+(angle==null?0:1.4*(1-(e.one?1:Math.sign(Math.sin(angle)*e.dx-Math.cos(angle)*e.dz))*(Math.sin(angle)*e.dx-Math.cos(angle)*e.dz)))
 if(cost<best){best=cost;result={e,x:a,z:b,h,d,u}}
 }
 return result
 }
 const usedStops=[]
 const spots=njSpots.map(([x,z,label,street])=>{
 let best=Infinity,target
 for(const n of nodes)if(n.live&&!usedStops.some(q=>dist(n,q)<32)){
 const cost=Math.hypot(n.x-x,n.z-z)+Math.abs(n.height)*150+(street&&!n.adj.some(e=>e.name===street)?230:0)+(n.adj.every(e=>e.fast)?500:0)
 if(cost<best){best=cost;target=n}
 }
 usedStops.push(target)
 return {label,target}
 })
 return nanjing={nodes,edges,local,nearest,spots}
}
function njPath(from,to,mode=0){
 if(from===to)return []
 const costs=new Map([[from,0]]),prev=new Map(),queue=[[0,from]]
 while(queue.length){
 const [cost,n]=queue.pop()
 if(cost>costs.get(n))continue
 if(n===to)break
 for(const arc of n.out){
 const e=arc.e,b=arc.to
 if(!b.live)continue
 const next=cost+e.len*(mode===1?(e.fast?.61:e.width>=5.6?.81:1.6):mode===2?(e.fast||e.level?4:1):1)+(prev.get(n)?.e.name===e.name?0:9)
 if(next>=(costs.get(b)??Infinity))continue
 costs.set(b,next);prev.set(b,{from:n,e,to:b})
 let lo=0,hi=queue.length
 while(lo<hi){const m=(lo+hi)>>1;if(queue[m][0]>next)lo=m+1;else hi=m}
 queue.splice(lo,0,[next,b])
 }
 }
 const path=[]
 for(let n=to;n!==from;){const a=prev.get(n);if(!a)return null;path.push(a);n=a.from}
 return path.reverse()
}
function njLength(path){return path.reduce((n,a)=>n+a.e.len,0)}
function njMap(c,paths,from,dest,p){
 const w=c.width,h=c.height,g=c.getContext('2d')
 const points=paths.flatMap(path=>path.map(a=>a.to)).concat([from,dest])
 const xs=points.map(n=>n.x),zs=points.map(n=>n.z)
 const x=(Math.max(...xs)+Math.min(...xs))/2,z=(Math.max(...zs)+Math.min(...zs))/2
 const scale=Math.min((w-130)/Math.max(550,Math.max(...xs)-Math.min(...xs)),(h-112)/Math.max(490,Math.max(...zs)-Math.min(...zs)))
 g.fillStyle='#102536';g.fillRect(0,0,w,h)
 g.save();g.translate(w/2,h/2);g.scale(scale,scale);g.translate(-x,-z)
 g.lineCap='round';g.lineJoin='round'
 for(const [kind,pts] of njRoadData[2]){
 g.beginPath();for(const [a,b] of pts)g.lineTo(a,b)
 g.strokeStyle=kind==='water'?'#195276':'#1d5043';g.lineWidth=7;g.stroke()
 if(pts[0].join()===pts.at(-1).join()){g.fillStyle=g.strokeStyle;g.fill()}
 }
 for(const e of nanjing.edges){
 if(!e.a.live||Math.abs(e.a.x-x)*scale>w/2+160||Math.abs(e.a.z-z)*scale>h/2+160)continue
 g.strokeStyle=e.fast?'#79929f':e.width>5?'#48667b':'#28465a'
 g.lineWidth=Math.max(1/scale,e.width*1.4)
 g.beginPath();g.moveTo(e.a.x,e.a.z);g.lineTo(e.b.x,e.b.z);g.stroke()
 }
 for(const [i,path] of paths.entries()){
 if(!path.length)continue
 g.beginPath();g.moveTo(path[0].from.x,path[0].from.z)
 for(const a of path)g.lineTo(a.to.x,a.to.z)
 g.strokeStyle=i?'#54d9ee':'#ffc93f';g.lineWidth=6/scale;g.stroke()
 }
 g.restore();g.textAlign='center';g.font='bold 17px sans-serif'
 const used=[]
 for(const {label,target:n} of nanjing.spots){
 const u=(n.x-x)*scale+w/2,v=(n.z-z)*scale+h/2
 if(u<10||v<10||u>w-10||v>h-10||used.some(([a,b])=>Math.abs(a-u)<95&&Math.abs(b-v)<27))continue
 used.push([u,v]);g.lineWidth=5;g.strokeStyle='#0c1c2c';g.strokeText(label,u,v-12);g.fillStyle='#d4eaf9';g.fillText(label,u,v-12)
 }
 for(const [n,color] of [[from,'white'],[dest,'#ffb93d']]){
 g.beginPath();g.arc((n.x-x)*scale+w/2,(n.z-z)*scale+h/2,8,0,tau);g.fillStyle=color;g.fill()
 }
 g.fillStyle='#effcff';g.fillText('▲ 北',43,30)
}

function njPlanner(p=null){
 if(leaving)return
 const g=buildNanjing(),home=state.district[0],school=state.district[1]+4
 let start=home,goal=p?(p.real.ids.length===2?-1:p.real.stop):-1,mode=p?.real.mode||0,weather=p?.weather||0,garage=!p
 keys={};modal.className='planner njPlan'
 const options=g.spots.map(({label},i)=>'<option value="'+i+'">'+label+'</option>').join('')
 modal.innerHTML='<div class="shophead"><h2>秦淮实景驾驶</h2><button class="close">×</button></div><div class="njGrid"><section><canvas width="780" height="590"></canvas><small><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL</a>　游戏改编，请勿用于实际导航</small></section><section id="njForm">'+
 (p?'':('<label>出发<select id="njFrom">'+options+'</select></label>'))+
 '<label>目的地<select id="njTo">'+(p&&p.real.ids.length!==2?'':'<option value="-1">接送 · '+juniorSchools[school-4][2]+' → 新街口</option>')+options+'</select></label><label>路线<select id="njMode"><option>距离优先</option><option>主干道优先</option><option>少走桥隧</option></select></label>'+
 (p?'':'<label>天气<select id="njWeather"><option>晴天</option><option>暴雨</option><option>暴雪</option><option>台风</option></select></label><label><input id="njGarage" type="checkbox" checked> 地库起步</label>')+
 '<div id="njInfo"></div><button id="njLaunch" class="primary"></button></section></div><p><label><input type="checkbox" id="battle35"> 路网突围 · 沿途异兽战斗</label>　N 辅助转向　M 重新选路　P 结算回库</p>'
 modal.querySelector('.close').onclick=()=>modal.close()
 if(!p)$('njFrom').value=start
 $('njTo').value=goal;$('njMode').selectedIndex=mode
 function refresh(){
 start=p?null:+$('njFrom').value;goal=+$('njTo').value;mode=$('njMode').selectedIndex
 if(!p){weather=$('njWeather').selectedIndex;garage=$('njGarage').checked}
 const from=p?(p.real.inGarage?p.real.from:njOrigin(p)):g.spots[start].target,ids=goal===-1?[school,8]:[goal]
 const routes=ids.map((id,i)=>njPath(i?g.spots[ids[i-1]].target:from,g.spots[id].target,mode))
 const list=routes.flat(),length=njLength(list)
 $('njLaunch').disabled=!length
 $('njLaunch').textContent=p?'更新导航':'开始驾驶'
 const names=list.map(a=>a.e.name).filter((n,i,a)=>n!==a[i-1])
 $('njInfo').innerHTML=length?'<b>'+(length/1000).toFixed(2)+' km</b>　'+list.filter((a,i)=>a.e.level&&a.e.level!==list[i-1]?.e.level).length+' 段桥隧<br>'+names.slice(0,7).join(' → ')+(names.length>7?' …':''):'请选择不同的起终点'
 njMap(modal.querySelector('canvas'),routes,from,g.spots[ids.at(-1)].target,p)
 $('njLaunch').onclick=()=>{
 modal.close()
 if(p){p.real.mode=mode;p.real.ids=ids;njNavigate(p,from);return}
 routePlan={from,ids,mode,weather,garage,battle35:$('battle35').checked}
 depart(-3,false)
 }
 }
 if(p)$('battle35').parentElement.hidden=true
 $('njForm').onchange=refresh;refresh();modal.showModal()
}
function njOrigin(p){
 const {edge:e}=p.real
 return e.one?e.b:dist(p,e.a)<dist(p,e.b)?e.a:e.b
}
function njNavigate(p,origin=njOrigin(p)){
 const r=p.real
 r.stop=r.ids[0];const {label,target}=nanjing.spots[r.stop]
 r.path=njPath(origin,target,r.mode)
 r.dest=target;p.goal=[target.x,target.z,label];r.lastRoute=p.t
 r.remaining=njLength(r.path)
 marker.position.set(target.x,target.height,target.z)
 if(roadSign)marker.remove(roadSign)
 roadSign=decal(marker,label,'white','#077d94',0,6,0,13,2.6)
}
function njSample(p,d){
 const r=p.real
 let prev=p
 for(const {to} of r.path){
 const len=dist(prev,to)
 if(len>d){
 const t=d/len
 return {x:prev.x+(to.x-prev.x)*t,z:prev.z+(to.z-prev.z)*t,height:(prev.height??p.ground)*(1-t)+to.height*t}
 }
 d-=len;prev=to
 }
 return r.dest
}
function njGuidance(p){
 const r=p.real
 if(r.inGarage)return {x:r.origin.x+26*Math.sin(r.origin.a),z:r.origin.z-26*Math.cos(r.origin.a),dir:r.origin.a,err:angle(r.origin.a-p.a),turn:25,distance:25,next:'地库出口'}
 const point=njSample(p,clamp(6+p.v*.55,6,24)),dir=Math.atan2(point.x-p.x,p.z-point.z)
 const first=r.path[0]
 let turn=first?dist(p,first.to):dist(p,r.dest),next=p.goal[2]
 if(first)for(const a of r.path.slice(1)){
 if(a.e.name!==first.e.name){next=a.e.name;break}
 turn+=a.e.len
 }
 return {x:point.x,z:point.z,dir,err:angle(dir-p.a),turn,next,distance:r.remaining}
}
function njAdvance(p){
 const r=p.real
 let skip=0
 for(let i=0;i<Math.min(12,r.path.length);i++){
 const {to,e,from}=r.path[i],along=(p.x-to.x)*(to.x-from.x)+(p.z-to.z)*(to.z-from.z)
 if(dist(p,to)<5.4||along>0&&dist(p,to)<10&&e===r.edge)skip=i+1
 }
 if(skip)r.path.splice(0,skip)
 if(r.path.length){
 const a=r.path[0]
 r.remaining=njLength(r.path)-a.e.len+dist(p,a.to)
 }else r.remaining=dist(p,r.dest)
 if(!r.inGarage&&p.t-r.lastRoute>2.5&&!r.path.slice(0,6).some(a=>a.e===r.edge)&&dist(p,r.dest)>20){
 njNavigate(p);say('已按当前位置重新规划',1.2)
 }
 if(dist(p,r.dest)<13&&Math.abs(p.ground-r.dest.height)<3){
 if(Math.abs(p.v)>6){if(p.t>p.speech)say('到站 · 请减速至 20 km/h',1.4);return}
 r.ids.shift();p.coins+=250;p.parts+=2;p.v=0
 if(r.ids.length){njNavigate(p,r.dest);say('孩子已到校 · 下一站新街口',3)}
 else finishNJ(p,true)
 }
}
function finishNJ(p,arrived){
 if(p.settled)return
 p.settled=true
 const score=runResult(p)
 state.coins+=p.coins;state.parts+=p.parts
 current().damage=Math.max(current().damage,Math.round(100-p.hp))
 save();money()
 popup(arrived?'抵达 '+p.goal[2]:'实景驾驶结算',score+'行驶 '+(p.meters/1000).toFixed(2)+' km　金币 +'+p.coins+'　零件 +'+p.parts+'\n接送日期不变。',[['返回车库',clearTrip]])
}

// Static world geometry is split into blocks for frustum culling. Road elevations
// are inferred from OSM layers, including continuous grades at ramp endpoints.
function buildNJWorld(){
 const root=new T.Group(),chunks=new Map(),windows=cached(mats,'njglass',()=>new T.MeshPhongMaterial({map:streetMap,color:0xcbd6e8}))
 const asphalt=streetSurface
 const white=mat(0xe2e7dc),gold=mat(0xffbc39),kerb=mat(0x96a5ae),concrete=mat(0x667480)
 function patch(x,z,m){
 const key=Math.floor(x/350)+','+Math.floor(z/350)
 if(!chunks.has(key))chunks.set(key,new Map())
 const chunk=chunks.get(key)
 if(!chunk.has(m))chunk.set(m,{pos:[],uv:[]})
 return chunk.get(m)
 }
 function quad(g,a,b,c,d,u=1,v=1){
 g.pos.push(...a,...b,...c,...a,...c,...d);g.uv.push(0,0,u,0,u,v,0,0,u,v,0,v)
 }
 for(const e of nanjing.edges){
 if(!e.a.live||!e.b.live)continue
 const {a,b,len,dx,dz,width:w}=e
 const pt=(u,s,h)=>[a.x+dx*u-dz*s,a.height+(b.height-a.height)*clamp(u/len,0,1)+h,a.z+dz*u+dx*s]
 const strip=(m,s,t,y,h=y,start=0,end=len)=>{
 const g=patch(a.x,a.z,m)
 if(m===asphalt)quad(g,pt(start,t,h),pt(end,t,h),pt(end,s,y),pt(start,s,y),len/32,w/16)
 else quad(g,pt(start,s,y),pt(end,s,y),pt(end,t,h),pt(start,t,h))
 }
 strip(asphalt,-w,w,0,0,-Math.min(2,len*.18),len+Math.min(2,len*.18))
 const divider=e.one?white:gold
 for(let d=0;d<len;d+=9)strip(divider,-.065,.065,.027,.027,d,Math.min(len,d+(e.one?4:9)))
 for(const s of [-1,1]){
 strip(white,w*s-.25,w*s-.12,.023)
 if(!e.level){strip(kerb,s*w,s*(w+2.5),-.023,-.023);strip(white,s*w,s*(w+.18),.015)}
 if(e.level&&Math.abs(a.height)>1){
 const tunnel=a.height<0
 strip(concrete,s*w,s*w,0,tunnel?6.4:.82)
 strip(kerb,s*w,s*w+.28,tunnel?6.4:.82)
 if(tunnel&&s===1)strip(concrete,w,-w,6.35)
 if(tunnel)strip(solid(0xffde9f),s*w-.12,s*w+.12,4.4)
 }
 }
 for(const n of [a,b]){
 if(n.adj.length<2)continue
 if(!n.paved){
 n.paved=true
 const rad=Math.max(...n.adj.map(q=>q.width))*1.04
 const g=patch(n.x,n.z,asphalt)
 for(let j=0;j<12;j++){
 const point=k=>[n.x+rad*Math.cos(k*PI/6),n.height-.018,n.z+rad*Math.sin(k*PI/6)]
 g.pos.push(n.x,n.height-.018,n.z,...point(j+1),...point(j));g.uv.push(0,0,0,1,1,1)
 }
 }
 }
 }
 const walls=[0xa9b4be,0xc7b9ac,0x9ca6aa,0xd5d4cc,0x98b6c8].map(mat)
 const shops=['盐水鸭','鲜果超市','鸭血粉丝汤','便民药房','牛肉锅贴','便利店','书店','花店']
 const glow=new T.MeshBasicMaterial({color:0xffeac1})
 let count=0
 for(const [x,z,width,depth,name] of njRoadData[1]){
 const hit=nanjing.nearest(x,z)
 if(!hit||hit.d<hit.e.width+5)continue
 const ratio=Math.min(.87,(hit.d-hit.e.width-1)*2/Math.hypot(width,depth))
 const w=width*ratio/2,d=depth*ratio/2
 if(w<2||d<2)continue
 const tall=z< -1200&&x<0
 const h=8+Math.abs((x*31+z*29)%(tall?55:20))
 const stone=walls[Math.abs(x+z)%walls.length],body=patch(x,z,stone)
 quad(body,[x-w,h,z-d],[x-w,h,z+d],[x+w,h,z+d],[x+w,h,z-d])
 for(const s of [-1,1])for(const side of [true,false]){
 const width=side?d:w
 const pt=(u,y)=>side?[x+w*s,y,z+u*s]:[x-u*s,y,z+d*s]
 for(const [y,v,m] of [[-.6,4,stone],[4,h-.6,windows],[h-.6,h,stone]]){
 quad(patch(x,z,m),pt(-width,y),pt(width,y),pt(width,v),pt(-width,v),width/18,(v-y)/36)
 }
 }
 if(hit.d<35&&count++%6===0){
 const dir=Math.atan2(hit.x-x,hit.z-z)
 const face=group(root,x,0,z);face.rotation.y=Math.round(dir/(PI/2))*PI/2
 const off=Math.abs(Math.sin(face.rotation.y))>.5?w:d
 decal(face,name||shops[count%shops.length],'#fff',count%3?'#12617b':'#942721',0,3.1,off+.06,Math.min(11,(off===w?d:w)*1.85),1.65)
 }
 }
 for(const [type,pts] of njRoadData[2]){
 const m=type==='water'?mat(0x26789d):type==='wall'?mat(0x65666b):mat(0x52845c)
 const x=pts[0][0],z=pts[0][1]
 if(pts.length>3&&pts[0].join()===pts.at(-1).join()&&type!=='wall'){
 const poly=pts.slice(0,-1).map(([x,z])=>new T.Vector2(x,z))
 const g=patch(x,z,m)
 for(const tri of T.ShapeUtils.triangulateShape(poly,[])){
 for(const j of tri)g.pos.push(poly[j].x,-.24,poly[j].y)
 g.uv.push(0,0,1,0,1,1)
 }
 }else for(let j=1;j<pts.length;j++){
 const [a,b]=pts[j-1],[u,v]=pts[j]
 if(type==='wall')quad(patch(a,b,m),[a,0,b],[u,0,v],[u,9,v],[a,9,b])
 }
 }
 const roadLamp=mat(0x495361)
 for(const e of nanjing.edges){
 if(!e.a.live||e.len<32||e.level<0)continue
 for(let u=20;u<e.len;u+=48){
 const x=e.a.x+e.dx*u-e.dz*(e.width+.6),z=e.a.z+e.dz*u+e.dx*(e.width+.6),y=e.a.height+(e.b.height-e.a.height)*u/e.len
 quad(patch(x,z,roadLamp),[x-.1,0,z],[x+.1,0,z],[x+.1,y+7,z],[x-.1,y+7,z])
 quad(patch(x,z,roadLamp),[x,0,z-.1],[x,0,z+.1],[x,y+7,z+.1],[x,y+7,z-.1])
 quad(patch(x,z,glow),[x-.52,y+7,z-.38],[x+.52,y+7,z-.38],[x+.52,y+7,z+.38],[x-.52,y+7,z+.38])
 }
 }
 for(const chunk of chunks.values())for(const [m,{pos,uv}] of chunk){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
 const material=m===asphalt?m:cached(mats,'njDouble'+m.id,()=>{const clone=m.clone();clone.side=T.DoubleSide;return clone})
 const obj=mesh(root,geo,material)
 if(m===asphalt){obj.name='asphalt';obj.castShadow=false}
 if(m===windows)nanjing.windowMat=material
 }
 const ground=box(root,0x798b7e,1000,-.72,-500,11000,.6,7500)
 ground.castShadow=false;ground.name='land'
 njMonuments(root)
 return root
}

function njMonuments(root){
 nanjing.spots.forEach(({target:n,label},i)=>{
 const e=n.adj.find(q=>!q.fast)||n.adj[0]
 const a=group(root,n.x-e.dz*(e.width+4)+e.dx*14,n.height,n.z+e.dx*(e.width+4)+e.dz*14)
 a.rotation.y=Math.atan2(e.dz,-e.dx)
 const historic=i>=9&&i<=15,school=i>=4&&i<=7
 if(i===9){
 for(let j=-4;j<=4;j++){
 box(a,0x656763,j*5,4,-7,5,8,12)
 for(let k=-1;k<=1;k++)box(a,0x5b605e,j*5+k*1.7,8.4,-1,1,.95,1)
 }
 box(a,0x252732,0,2.4,-.79,5,5,.45)
 cyl(a,0x252732,0,5,-.8,2.5,.52,'z')
 }
 if(historic||i<8){
 const y=i===9?9:0
 for(const s of [-1,1]){
 box(a,school?0xb38c72:0x8b2c22,s*6.5,y+3,0,1,6,1.5)
 if(!school)cyl(a,red,s*5,y+4.3,.45,.51,1.22)
 }
 if(historic)for(let j=-9;j<=9;j++)box(a,0x253743,j,y+7+(j/9)**6,0,1.1,.63,4.3).rotation.z=(j/9)**5*.32
 const title=school?juniorSchools[i-4][3]:label
 decal(a,title,'#ffe9ae',school?'#9c392c':'#562a22',0,y+5.95,.86,14,1.82)
 }else{
 box(a,0x304862,0,6,-2,17,12,5)
 decal(a,label,'white','#204675',0,7,.55,15,3)
 }
 batch(a)
 })
}
function njGarage(r,p){
 const g=group(r.scene,p.x,0,p.z);g.rotation.y=-p.a
 box(g,0x69747d,0,-.18,0,28,.3,58)
 box(g,0x3f4d59,0,5.35,0,28,.45,58)
 box(g,0x465160,0,2.5,29,28,5,1)
 for(const s of [-1,1]){
 box(g,0x78868f,s*14,2.5,0,1,5,58)
 for(let k=-25;k<28;k+=5){
 box(g,whiteGarage(),s*2,5,k,.22,.07,3.7)
 box(g,0x35434f,s*6,2.5,k,1.1,5,1.1)
 box(g,yellow,s*6,1.2,k,1.15,.84,1.15)
 box(g,0xffdf60,s*8,.018,k,7,.02,.12)
 if(k%10===0){const car=carModels[(k+30)/10%5].clone();g.add(car);car.rotation.y=s*PI/2;car.position.set(s*9,0,k+2.5)}
 }
 }
 decal(g,'B1   ↑   出口   EXIT','white','#087357',0,3.84,-21,7.4,1.38)
 for(let j=0;j<4;j++)for(const s of [-1,1])box(g,0x94e4cc,s*.49,.028,-j*6,1.28,.035,.31).rotation.y=-s*.58
 return g
}
function whiteGarage(){return solid(0xfff7df)}
function enterNJ(p){
 const r=p.real={...routePlan,ids:[...routePlan.ids],hidden:[],scene:group(city),cars:[],people:[],inGarage:routePlan.garage}
 for(const a of city.children){
 if(a.name==='tile'||a===gateRoot||a===cityParks||lights3.some(l=>l===a||l.a===a)||a===p.battle.root){
 r.hidden.push([a,a.visible]);a.visible=false
 }
 }
 for(const o of actors)city.remove(o.obj)
 actors.length=0
 if(!nanjing.world)nanjing.world=buildNJWorld()
 r.scene.add(nanjing.world)
 nanjing.world.visible=marker.visible=true
 r.land=nanjing.world.getObjectByName('land')
 p.stage=2;p.auto=true;p.storyEvents=[]
 p.kind=r.weather;p.weather=r.weather;p.wet=r.weather===1?1:r.weather===3?.6:0
 p.climate=-1;p.x=r.from.x;p.z=r.from.z
 r.edge=r.from.adj[0];p.ground=r.from.height
 njNavigate(p,r.from)
 const next=r.path[0]?.to||r.from
 p.camAngle=p.a=p.travel=Math.atan2(next.x-p.x,p.z-next.z)
 if(r.inGarage){
 p.ground=0;r.exit=njGarage(r,p);nanjing.world.visible=marker.visible=false
 r.origin={x:p.x,z:p.z,a:p.a}
 }
 $('hud').classList.add('realDrive')
 $('tips').textContent='W 加速　 S 刹车　 N 辅助转向　 J 变速箱　 [ / ] 换挡　 M 选路　 P 暂停'
 city.background=skyGradient(p.kind);rain.visible=p.kind===2;roadEffects()
 say(r.inGarage?'沿箭头驶出 B1 · 按住 W 前进':'已开启辅助转向 · 按住 W 沿导航驾驶',4)
}
function leaveNJ(p){
 const r=p.real
 for(const [o,v] of r.hidden)o.visible=v
 for(const o of r.cars){o.mesh?.geometry.dispose();o.mesh?.material.dispose()}
 for(const g of r.furniture||[]){const m=g.children[0].children.at(-1);m.geometry.dispose();m.material.dispose()}
 city.remove(r.scene);marker.visible=nanjing.world.visible=r.land.visible=true
 $('tips').textContent=arcadeTips
 $('hud').classList.remove('realDrive')
}
function njRouteUpdate(p,dt){
 const r=p.real
 if(r.inGarage){
 const {x,z,a}=r.origin,sa=Math.sin(a),ca=Math.cos(a)
 const u=clamp((p.x-x)*sa-(p.z-z)*ca,-21,27),v=clamp((p.x-x)*ca+(p.z-z)*sa,-4.3,4.3)
 p.x=x+sa*u+ca*v;p.z=z-ca*u+sa*v
 if(u>=25){
 r.inGarage=false;r.scene.remove(r.exit);nanjing.world.visible=marker.visible=true
 p.x=x;p.z=z;p.travel=p.a=p.camAngle=a;p.ground=r.from.height
 say('驶出地库 · 跟随蓝色箭头',2)
 }
 return
 }
 const proj=nanjing.nearest(p.x,p.z,p.ground,p.a)
 if(!proj){njReset(p);return}
 r.edge=proj.e;p.ground=proj.h
 const width=proj.e.width-.42
 if(proj.d>width){
 p.x=proj.x+(p.x-proj.x)*width/proj.d;p.z=proj.z+(p.z-proj.z)*width/proj.d
 const a=Math.atan2(proj.e.dx,-proj.e.dz),dir=Math.abs(angle(p.a-a))>PI/2?a+PI:a
 if(Math.abs(angle(p.travel-dir))>.3&&(!p.auto||keys.a||keys.d||p.pad.steer))impact(9,.57)
 p.travel=dir
 }
 r.land.visible=p.ground>-.32
 njTraffic(p,dt)
}
function njReset(p){
 const r=p.real
 if(r.inGarage){p.x=r.origin.x;p.z=r.origin.z;p.a=r.origin.a}
 else{
 const n=njOrigin(p)
 p.x=n.x;p.z=n.z;p.ground=n.height;njNavigate(p,n)
 const b=r.path[0]?.to||r.dest;p.a=Math.atan2(b.x-n.x,n.z-b.z)
 }
 p.camAngle=p.travel=p.a;p.v=p.yaw=p.turn=p.sway=0
}

// Street furniture is generated close to the car and reused between blocks.
function njFurniture(p){
 const r=p.real
 if(!r.furniture){
 r.furniture=[]
 const bank=group(r.scene)
 for(let j=0;j<64;j++){
 const g=group(bank),fixed=group(g)
 if(j%4!==0){
 cyl(fixed,0x74563d,0,1.8,0,.18,3.6)
 for(const s of [-1,1]){
 const leaf=mesh(g,cached(geos,'canopyPlane',()=>new T.PlaneGeometry(5.2,5.4)),canopy(false),0,4.35,0)
 leaf.rotation.y=s*.79;leaf.name='leaf'
 }
 box(fixed,0xc5b7a4,0,.21,0,1.19,.48,1.19)
 box(fixed,0x42703c,0,.53,0,1.08,.36,1.08)
 }else{
 cyl(fixed,0x424957,0,3.65,0,.114,7.3)
 box(fixed,0x495870,0,7.19,1.1,.21,.22,2.36)
 box(fixed,whiteGarage(),0,7.1,2.26,.51,.17,1.08)
 box(fixed,0xf9f7ed,0,3.64,0,3.8,1,.16)
 box(fixed,0x1a677f,0,3.64,0,3.7,.9,.19)
 g.label=decal(g,'秦淮区','#fff',null,0,3.65,.105,3.3,.82)
 }
 batch(fixed);r.furniture.push(g)
 }
 }
 for(const g of r.furniture)g.visible=false
 let i=0
 const sorted=r.pool.edges.slice().sort((a,b)=>dist(p,a.a)-dist(p,b.a))
 for(const e of sorted){
 if(e.level)continue
 for(let d=9;d<e.len-6;d+=16)for(const s of [-1,1]){
 if(i===r.furniture.length)return
 const off=s*(e.width+1.68)
 const cx=e.a.x+e.dx*d-e.dz*off,cz=e.a.z+e.dz*d+e.dx*off
 if(r.pool.all.some(q=>{if(q===e||q.level)return false;const t=clamp((cx-q.a.x)*q.dx+(cz-q.a.z)*q.dz,0,q.len);return Math.hypot(q.a.x+t*q.dx-cx,q.a.z+t*q.dz)<q.width+.8}))continue
 const g=r.furniture[i++]
 g.visible=true;g.position.set(cx,.01,cz)
 g.rotation.y=Math.atan2(e.dz*s,-e.dx*s)
 if(g.label)g.label.material=cached(mats,'street13'+e.name,()=>decal(new T.Group(),e.name,'#fff',null,0,0,0,3.3,.82).material)
 }
 }
}

function njTraffic(p,dt){
 const r=p.real
 if(!r.pool||dist(p,r.pool)>60){
 const all=[...nanjing.local(p.x,p.z,2)].filter(e=>e.a.live&&e.b.live)
 r.pool={x:p.x,z:p.z,all,edges:all.filter(e=>e.len>15)}
 njFurniture(p)
 njLights16(p)
 }
 for(const g of r.lamps){
 if(!g.visible)continue
 const phase=njPhase16(g.node,g.dx,g.dz,p.t)
 if(g.phase!==phase){
 g.phase=phase
 g.lenses.forEach((m,i)=>m.material=solid(i===phase?[0xff302a,0xffba20,0x1aff8c][i]:0x303944))
 }
 }
 const pool=r.pool.edges
 for(let count=0;count<3&&r.cars.length<(budget16?42:28)&&pool.length;count++){
 const e=pool[Math.floor(rand(pool.length))],u=rand(e.len)
 const x=e.a.x+u*e.dx,z=e.a.z+u*e.dz
 if(Math.hypot(x-p.x,z-p.z)<32||Math.hypot(x-p.x,z-p.z)>220||r.cars.some(o=>Math.hypot(x-o.x,z-o.z)<12))continue
 const kind=e.fast?0:Math.floor(rand(7)),person=kind>=4,bike=kind===4
 const obj=group(r.scene)
 if(person){
 const coat=[0x3b99cd,0xe86329,0x354659,0xd99545][Math.floor(rand(4))]
 cyl(obj,0xe0b697,0,1.58,0,.17,.35)
 box(obj,bike?yellow:coat,0,1.09,0,.51,.7,.35)
 for(const s of [-1,1]){
 box(obj,trim,s*.13,.42,0,.17,.78,.21)
 if(bike)ring(obj,trim,0,.31,s*.54,.26,.049,'x')
 }
 if(bike){box(obj,yellow,0,.64,-.59,.55,.53,.57);box(obj,cyan,0,.38,0,.35,.19,1.04);cyl(obj,yellow,0,1.75,0,.216,.16)}
 obj.userData.fused=batch(obj)
 }else obj.add(kind===3?(busModel??=commercial(true)).clone():carModels[Math.floor(rand(5))].clone())
 const dir=e.one||Math.random()<.5?1:-1
 r.cars.push({dir,cruise:kind===3?8:12,obj,mesh:obj.userData.fused,e,u:dir>0?u:e.len-u,x,z,person,bike,id:0,half:kind===3?4.5:2.2,a:Math.atan2(e.dx,-e.dz),speed:bike?5:person?1.3:kind===3?8:12})
 }
 for(let i=r.cars.length-1;i>=0;i--){
 const o=r.cars[i]
 if(dist(o,p)>250||o.dead){r.scene.remove(o.obj);o.mesh?.geometry.dispose();o.mesh?.material.dispose();r.cars.splice(i,1);continue}
 let e=o.e
 if(!o.person)follow16(p,o,dt)
 if(dist(p,o)>4||!o.person)o.u+=o.speed*dt
 if(o.u>=e.len){
 const junction=o.dir>0?e.b:e.a
 const options=junction.out.filter(a=>a.e!==e&&a.to.live&&(!o.person||!a.e.fast))
 if(!options.length){o.dead=true;continue}
 const next=options[Math.floor(rand(options.length))]
 o.u-=e.len;e=o.e=next.e;o.dir=e.a===junction?1:-1
 }
 const offset=(o.bike?e.width-.65:o.person?e.width+1.14:Math.min(3.5,e.width-.97))*o.dir
 const along=o.dir>0?o.u:e.len-o.u
 const tx=e.a.x+along*e.dx-e.dz*offset,tz=e.a.z+along*e.dz+e.dx*offset
 const heading=Math.atan2(o.dir*e.dx,-o.dir*e.dz)
 // Blend changes in lane offset when the road bends or narrows.
 if(o.lastEdge&&o.lastEdge!==e){
 o.shiftX=o.x-tx;o.shiftZ=o.z-tz
 }
 o.lastEdge=e
 const settle=Math.exp(-dt*(1.2+.34*o.speed))
 o.shiftX=(o.shiftX||0)*settle;o.shiftZ=(o.shiftZ||0)*settle
 o.x=tx+o.shiftX;o.z=tz+o.shiftZ
 const h=e.a.height+(e.b.height-e.a.height)*along/e.len
 o.a=o.started?angle(o.a+angle(heading-o.a)*(1-Math.exp(-dt*8))):heading
 o.started=true
 o.obj.position.set(o.x,h,o.z);o.obj.rotation.y=PI-o.a
 if(o.person)o.obj.rotation.z=o.bike?0:.05*Math.sin(p.t*7)
 else if(Math.abs(h-p.ground)<1.8&&dist(o,p)<2.26&&p.t>p.hit&&Math.abs(p.v)>3){
 if(!p.auto||keys.a||keys.d||p.pad.steer){
 const closing=Math.max(0,p.v-o.speed*Math.cos(p.a-o.a))
 const mass=driving[state.car].mass
 impact(6,clamp(closing/18,.12,.85),{dx:o.x-p.x,dz:o.z-p.z})
 p.v*=1-Math.min(.42,closing*.024/mass)
 o.speed+=Math.min(6,closing*mass*.23)
 p.sway=clamp(p.sway+Math.sign((p.x-o.x)*Math.cos(p.a)+(p.z-o.z)*Math.sin(p.a))*closing*.18,-4,4)
 }
 o.speed=Math.min(o.speed+4,20)
 }
 }
}
function njMini(p){
 const c=$('map').getContext('2d'),r=p.real
 c.fillStyle='#102538';c.fillRect(0,0,172,172)
 c.save();c.translate(86,92);c.rotate(-p.a);c.scale(.46,.46);c.translate(-p.x,-p.z)
 c.lineCap='round'
 for(const e of r.pool?.all||[]){c.strokeStyle='#59758b';c.lineWidth=e.width*2;c.beginPath();c.moveTo(e.a.x,e.a.z);c.lineTo(e.b.x,e.b.z);c.stroke()}
 c.beginPath();c.moveTo(p.x,p.z)
 for(const a of r.path.slice(0,45))c.lineTo(a.to.x,a.to.z)
 c.lineWidth=7;c.strokeStyle='#42e9f7';c.stroke()
 c.restore();c.fillStyle='white';c.beginPath();c.moveTo(86,80);c.lineTo(78,99);c.lineTo(94,99);c.fill()
}
function njFrame(p){
 const r=p.real
 cityLight.target.position.set(p.x,p.ground,p.z);cityLight.position.set(p.x-19,p.ground+58,p.z+24)
 if(!r.inGarage&&p.hp>0)njAdvance(p)
 if(nanjing.windowMat){
 const m=nanjing.windowMat
 if(!m.emissiveMap){m.emissiveMap=streetMap;m.emissive.setHex(0xffb373);m.needsUpdate=true}
 m.emissiveIntensity=p.sunset*1.3
 }
 if(p.hp<=0&&!p.settled)finishNJ(p,false)
}
function njArrow(p,a,i){
 const d=5+i*6,q=njSample(p,d),next=njSample(p,d+2)
 a.position.set(q.x,q.height+.13,q.z)
 a.rotation.y=-Math.atan2(next.x-q.x,q.z-next.z)
 a.visible=!p.real.inGarage&&d<p.real.remaining
}
$('realRoads').onclick=()=>njPlanner()
