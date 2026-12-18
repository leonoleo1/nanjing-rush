'use strict'
let seed=221
function rand(n=1){seed=seed*16807%2147483647;return seed/2147483647*n}
// Collapse stationary scenery into a single colored mesh.
function batch(root){
 let pos=[],norm=[],col=[],idx=[],remove=[]
 root.updateWorldMatrix(true,true)
 let inv=root.matrixWorld.clone().invert()
 root.traverse(o=>{
 if(!o.isMesh||!o.material.isMeshLambertMaterial)return
 let g=o.geometry,off=pos.length/3,m=inv.clone().multiply(o.matrixWorld),n=new T.Matrix3().getNormalMatrix(m),v=new V()
 for(let j=0;j<g.attributes.position.count;j++){
 pos.push(...v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(m))
 norm.push(...v.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(n))
 col.push(...o.material.color)
 }
 if(g.index)for(let j of g.index.array)idx.push(j+off)
 else for(let j=0;j<g.attributes.position.count;j++)idx.push(j+off)
 remove.push(o)
 })
 remove.forEach(o=>o.removeFromParent())
 let g=new T.BufferGeometry()
 for(let [name,data] of [['position',pos],['normal',norm],['color',col]])g.setAttribute(name,new T.Float32BufferAttribute(data,3))
 g.setIndex(idx)
 return mesh(root,g,new T.MeshLambertMaterial({vertexColors:true}))
}
function lights(scene,size){
 scene.add(new T.HemisphereLight(0xeaf5ff,0xa1b2d4,1.42))
 let sun=put(scene,new T.DirectionalLight(0xffefd4,2.48),-10,17,9)
 sun.castShadow=true;scene.add(sun.target)
 Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size,far:90})
 sun.shadow.bias=-.00025;sun.shadow.normalBias=.013;sun.shadow.mapSize.set(1536,1536)
 return sun
}
const roofScene=new T.Scene(),roofLight=lights(roofScene,9)
roofScene.fog=new T.Fog(0xc6eaff,23,57)
const deck=group(roofScene),town=group(roofScene),spacing=4.7
function tree(p,x,y,z,size=1,snow=false){
 let a=group(p,x,y,z);a.scale.setScalar(size)
 cyl(a,0x745441,0,.8,0,.13,1.6,'y',7)
 for(let i=0;i<3;i++){
 let o=mesh(a,cached(geos,'tree',()=>new T.IcosahedronGeometry(1,1)),snow?0xcadfec:[0x306e4d,0x619144,0x86b15c][i],(i-1)*.45,2+Math.sin(i*2)*.36,0);o.scale.set(.94,1.13,.95)
 }}
function tower(p,x,z,w,h,bottom,far=false){
 let a=group(p,x,bottom,z),tone=[0x719bc2,0x90b0ca,0xb3c4ce,0x6398c5][Math.floor(rand(4))]
 let side=w*.82
 box(a,tone,0,h/2,0,w,h,side)
 box(a,0xc7d8e3,0,h-.09,0,w+.04,.17,side+.04)
 box(a,tone,0,h+.16,0,w*.75,.32,side*.64)
 if(rand()>.6)cyl(a,0x819ab4,0,h+.59,0,.038,1.08)
 let vertical=rand()>.6
 for(let i=0;i<4;i++)if(vertical)box(a,0x537fa5,(i-1.5)*w/4,h/2,side/2,w*.165,h-.5,.04)
 if(!vertical)for(let j=h-.47;j>.1;j-=.49)box(a,0x547da2,0,j,0,w+.02,.24,side+.02)
 if(!far)for(let q=0;q<5;q++)box(a,0x9db5c5,(q-2)*w/5,h*.5,side/2+.03,.026,h-.21,.025)
 if(!far)for(let s of [-1,1])box(a,0xd7e0de,s*w*.45,h*.5,side*.5,.09,h,.09)
}
for(let j=0;j<3;j++)for(let i=-10;i<=10;i++){
 let z=-8-j*8-rand(3),y=-6.89-j*2.91
 tower(town,i*2.3,z,1.15+rand(1.42),5+j*1.3+rand(2.45),y,j>0)}
// City observation tower
for(let x of [-4.4]){
 cyl(town,0xe8e4ca,x,-3.44,-15,.14,5)
 cyl(town,0xa4484b,x,-.53,-15,.037,1.55)
 for(let y of [1.23,2.39]){
 let o=mesh(town,new T.SphereGeometry(y>2?.29:.52,16,12),0xdf5966,x,y-3.59,-15);o.scale.y=.84
 cyl(town,0x304e72,x,y-3.59,-15,y>2?.303:.534,.128)
 }}
batch(town).castShadow=false
box(deck,deckSurface,0,-.135,1,42,.25,11)
for(let i=-7;i<8;i++)box(deck,0x7d848f,i*2.5,-.008,1,.015,.007,11)
for(let i=-2;i<3;i++)box(deck,0x7f8794,0,-.008,i*2.4,40,.008,.014)
for(let i=-2;i<2;i++){
 let x=(i+.5)*spacing
 box(deck,0xfff3d3,x,0,0,.079,.01,6.22)
 box(deck,0xfff3d3,x,0,3.11,.76,.01,.071)
}
for(let i=0;i<3;i++){
 let x=(i-1)*spacing
 box(deck,0x313e52,x,.087,-2.8,2.5,.17,.24)
 for(let j=-2;j<=2;j++)box(deck,yellow,x+j*.47,.13,-2.786,.23,.098,.255)
 decal(deck,'0'+(i+1),'#fff4d6',null,x,.013,2.865,1.73,.782,true)
}
batch(deck)
const display=specs.map((s,i)=>{let a=vehicle(i);roofScene.add(a);a.position.x=(i-1)*spacing;a.rotation.y=-.67;return a})
const park=group(roofScene)
for(let i of [-1,1]){
 box(park,solid(0xffc51e),i*2.279,.015,0,.103,.018,6.25)
 box(park,solid(0xffc51e),i*1.96,.015,3.11,.74,.018,.104)
}
let dirty=true,narrow=false,focus=0,world=$('world')
function resize(){
 dirty=true;let w=world.clientWidth,h=world.clientHeight
 narrow=w<=760;renderer.setSize(w,h,false);camera.aspect=w/h
 if(typeof trip!=='undefined'&&trip){camera.fov=narrow?74:60;camera.updateProjectionMatrix()}
}
function showroom(dt){
 let x=(state.car-1)*spacing
 if(inspectMode&&!dirty)return
 if(!inspectMode&&!dirty&&Math.abs(focus-(narrow?x:0))<.001)return
 dirty=false
 roofScene.background=morningSky(dayType());rooftopTrees.material=canopy(dayType()===2)
 if(inspectMode){showVehicle(x);return}
 park.position.x=x
 focus+=((narrow?x:0)-focus)*Math.min(1,dt*10)
 let w=narrow?Math.max(5.6,camera.aspect*4.7):Math.max(16.12,5.46*camera.aspect)
 let h=w/camera.aspect
 camera.fov=Math.atan(h/42)*360/PI
 camera.updateProjectionMatrix()
 let y=.79+h*.082
 camera.position.set(focus,y+5.19,20.35);camera.lookAt(focus,y,0)
 let v=new V(x,specs[state.car].h+.68,0)
 camera.updateMatrixWorld();v.project(camera)
 $('arrow').style.left=(v.x+1)*50+'%';$('arrow').style.top=(1-v.y)*50+'%'
 renderer.render(roofScene,camera)
}
window.addEventListener('resize',resize)
// Equipment is attached in vehicle coordinates so it follows steering and suspension.
function fit(p,i){
 let old=p.getObjectByName('modules')
 if(old)p.remove(old)
 const g=group(p);g.name='modules'
 let s=specs[i],v=state.vehicles[i],h=s.h
 evolutionKit(g,i,v,s)
 kit30(g,i,v,s)
 for(let [n,id] of v.slots.entries()){
 let x=(n-(v.slots.length-1)/2)*.34
 let a=group(g,x,h+.064,s.top-.46)
 let color=[cyan,yellow,0xff9933,red,0x459eff,0xaafaff,0xff524a,0xa461ff,0x5b85bb,trim,0xff8114][id]
 if(id===2){a.position.set(0,.35,s.l+.21);box(a,trim,0,0,0,2.22,.52,.16,.04);box(a,yellow,0,0,.089,2.18,.36,.035);for(let j=-4;j<=4;j++)box(a,trim,j*.225,0,.109,.102,.36,.02).rotation.z=.37;continue}
 box(a,rubber,0,0,0,.31,.095,.45,.038)
 if([0,3,4,7].includes(id)){
 cyl(a,color,0,.068,0,.128,.088);cyl(a,trim,0,.132,0,.123,.058)
 ring(a,color,0,.17,0,.072,.018,'y')
 }else if(id===8){
 for(let j of [-1,1])ring(a,chrome,j*.122,.13,0,.086,.015,'y')
 box(a,trim,0,.105,0,.22,.12,.133)
 }else{
 cyl(a,trim,0,.155,0,.134,id===6?.811:.46,'z')
 for(let j of [-1,1])cyl(a,color,0,.155,j*(id===6?.385:.23),.115,.059,'z')
 }}
 if(v.mods[2]||v.mods.every(a=>a===2))for(let j of [-1,1])box(g,0x444e5c,j*s.w,.573,0,.097,.24,1.88,.04)
 if(v.mods[4])rod(g,trim,[s.w,.9,s.front],[s.w,h+.18,s.front-.56],.054)
 if(v.mods.every(a=>a===2))for(let j of [-1,1])box(g,cyan,j*s.w,.268,0,.09,.08,2.2)
}
const grid=200,limit=1000
const near=v=>Math.round(v/grid)*grid
let city,cityLight,tiles=[],actors=[],rain,marker,guide,avatar,sphere,booster,fx=[],roadSign,way,carModels=[]
function block(j){
 const panels=[]
 let a=new T.Group()
 box(a,streetSurface,0,-.17,0,200,.3,200)
 box(a,0xb8b8af,0,.015,0,175.9,.18,175.9)
 for(let i=0;i<4;i++){
 let row=group(a);row.rotation.y=i*PI/2
 district(row,j);streetDetails(row,i+j)
 for(let x=-80;x<=80;x+=8){
 box(row,0xeeeeea,x,.005,94,4,.022,.13)
 if(x%16===0){
 cyl(row,0x5e493d,x,1.9,85,.18,3.8,'y',8)
 for(let side of [-1,1])rod(row,0x594338,[x,1.9,85],[x+side*.91,3.88,85],.094)
 }
 }
 for(let z of [88.48,99.77])box(row,z===99.77?yellow:0xf0f3e8,0,0,z,175.5,.025,.15)
 for(let x=89;x<100;x+=1.5)for(let s of [-1,1])box(row,0xf0f2e9,85*s,.004,x,3.4,.015,.83)
 for(let x=-65;x<=65;x+=26){
 let w=22+rand(3),h=j===1?15+rand(10):j===2?8+rand(9):33+rand(34)
 let color=[0xb8c4cd,0x6689a2,0xf0c3a6,0xa4bccd,0xcddbe0,0xf4e1bf][Math.floor(rand(6))]
 box(row,color,x,h/2,64,w,h,32)
 box(row,0x536d84,x,2.1,80,w-.4,3.8,.42)
 box(row,[0xee683a,0x197780,0x3072b8,0xcb3443][Math.floor(rand(4))],x,4,80.36,w,.96,1)
 panels.push({x,h,w,angle:row.rotation.y})
 for(let b=-10;b<=10;b+=2.5)box(row,0x233950,x+b,1.82,80.25,.088,3.5,.12)
 box(row,0xeeeadd,x,3.37,80.7,w,.1,1.45)
 for(let y=8;y<h-.7;y+=7.4)box(row,color,x,y,80.26,w,.33,.59)
 for(let b=-9;b<11;b+=4.5)box(row,color,x+b,h/2+2,80.17,.51,h-4,.31)
 box(row,0xdde7e9,x,h,64,w+.37,.6,32.6)
 }
 for(let x of [-65,-13,39]){
 cyl(row,0x404859,x,4.1,87,.135,8.2)
 box(row,0x414f5e,x,8.17,89,.2,.18,4)
 box(row,0xf9f5cf,x,8.1,91,.66,.19,1.42)
 box(row,0x434c56,x-.67,6.04,87,1.54,.11,.1)
 }
 }
 a.userData.buildings=panels;batch(a);addFacades(a,panels)
 for(let i=0;i<4;i++){
 let row=group(a);row.rotation.y=i*PI/2
 for(let x of [-39,39])decal(row,['便利店','鸭血粉丝汤','洗衣店','鲜果超市','书店','牛肉锅贴','咖啡店','盐水鸭'][i*2+(x>0?1:0)],'#fff',null,x,4,81.32,6.8,1.08)
 }
 return a
}
function makeCity(){
 city=new T.Scene();cityLight=lights(city,48);cityLight.shadow.camera.far=160;cityLight.shadow.camera.updateProjectionMatrix()
 for(let j=0;j<3;j++)tiles.push(block(j))
 leafyStreets()
 for(let i=0;i<16;i++){let a=group(city);a.name='tile'
 for(let s of [-1,1]){
 let wet=cyl(a,paint(0x427994,.4),s*49,.019,94,4,.008,'y',13);wet.scale.x*=3.6;wet.name='wet';wet.castShadow=false
 let snow=box(a,0xe2edff,s*89,.034,0,2,.06,170);snow.name='snow'
 }}
 for(let i=0;i<8;i++){
 let a=new T.Group()
 if(i<5){
 let col=[0xf4b832,0x467cab,0xf3f4f0,0xe3563d,0x82bfa6][i]
 box(a,trim,0,.46,0,1.95,.43,4.35)
 box(a,col,0,.86,0,2.02,.71,4.43,.18)
 shell(a,0x23364b,[[1.16,.94,1.41,-1.9,.15],[1.735,.82,.74,-1.49,.17]])
 box(a,col,0,1.765,-.37,1.67,.115,2.27,.045)
 shadow(a,3.38,6.3)
 for(let s of [-1,1]){
 box(a,0xf12922,s*.71,.907,-2.19,.5,.21,.11)
 box(a,0xfff6b9,s*.71,.92,2.19,.46,.23,.114)
 box(a,0xeeeecc,s*.71,.91,-2.255,.36,.037,.02)
 box(a,col,s*.9,1.41,-.32,.084,.6,.13)
 box(a,trim,s*1.025,1.28,.83,.22,.146,.173)
 for(let z of [-1.43,1.43]){
 cyl(a,rubber,s*.916,.39,z,.39,.27,'x',16)
 cyl(a,0x9fa8ac,s*1.055,.39,z,.253,.02,'x',12)
 }
 }
 box(a,0x1662b9,0,.72,-2.236,.55,.17,.03)
 }else if(i===5){
 for(let s of [-1,1])box(a,trim,s*.97,.65,0,.18,1.28,.42)
 box(a,0xff6221,0,.86,0,2.62,.66,.36)
 for(let x=-1;x<1.16;x+=.48)box(a,0xfdf2dc,x,.86,.01,.22,.62,.39).rotation.z=-.3
 }else{
 let col=i===6?0x8659b8:0x81b84c
 box(a,col,0,1.96,0,1.88,2.4,1.6,.27)
 box(a,col,0,3.45,.17,2,1.64,1.78,.28)
 box(a,trim,0,3.05,1.07,1.13,.27,.1)
 for(let s of [-1,1]){
 box(a,trim,.55*s,.62,0,.64,1.22,.8)
 box(a,col,1.143*s,2.3,.43,.56,.64,2.11)
 box(a,0xff582e,s*.48,3.7,1.07,.55,.22,.1)
 if(i===6)box(a,yellow,s*.76,4.44,.24,.37,1,.42).rotation.z=-s*.4
 }
 if(i===6)a.scale.setScalar(1.93)
 }
 batch(a);carModels.push(a)
 }
 landmarks();marker=group(city);ring(marker,cyan,0,.25,0,10,.2,'y')
 cyl(marker,new T.MeshBasicMaterial({color:0x24ffff,transparent:true,opacity:.19,depthWrite:false}),0,10,0,10,20)
 way=group(city)
 for(let i=0;i<12;i++){
 let a=group(way)
 for(let s of [-1,1])box(a,solid(0x42f6ff),s*.65,.085,0,1.61,.06,.32).rotation.y=-s*.58
 }
 sphere=mesh(city,new T.SphereGeometry(1,20,12),new T.MeshBasicMaterial({color:0x59edff,wireframe:true,transparent:true,opacity:.19}));sphere.scale.set(2,2.1,3)
 let geo=new T.BufferGeometry(),arr=[]
 for(let i=0;i<950;i++)arr.push(rand(58)-29,rand(30),rand(58)-29)
 geo.setAttribute('position',new T.Float32BufferAttribute(arr,3))
 rain=put(city,new T.Points(geo,new T.PointsMaterial({color:0xffffff,size:.13})))
}
function placeTiles(){
 let x0=near(trip.x),z0=near(trip.z),i=0
 for(let a of city.children)if(a.name==='tile'){
 a.position.set(x0+(i%4-1.5)*grid,0,z0+(Math.floor(i/4)-1.5)*grid);i++
 const dx=a.position.x-trip.x,dz=a.position.z-trip.z
 const edge=Math.hypot(Math.max(0,Math.abs(dx)-100),Math.max(0,Math.abs(dz)-100))
 const depth=dx*Math.sin(trip.a)-dz*Math.cos(trip.a)
 a.visible=edge<city.fog.far+8&&depth>-170
 if(a.visible)chooseDistrict(a)
 const districtMesh=a.getObjectByName('neighborhood')
 if(districtMesh)districtMesh.visible=!parkAt(a.position)
 }
 let sx=trip.x+Math.sin(trip.a)*21,sz=trip.z-Math.cos(trip.a)*21
 cityLight.target.position.set(sx,0,sz)
 cityLight.position.set(sx-19,58,sz+24)
}
function landmarks(){
 gateRoot=group(city)
 homeArch(gateRoot)
 districtShops(gateRoot)
 cityParks??=buildParks()
 city.add(cityParks)
 for(let i=0;i<2;i++){
 let [x,z,name]=stops[i],a=group(gateRoot,x,0,z)
 a.rotation.y=i?PI/2:-PI/2
 let k=i?0x243953:0xe77e52
 for(let s of [-1,1]){
 box(a,k,14*s,3,0,1,6,1)
 for(let q=0;q<3;q++)box(a,0xffefc2,14*s,1+q*1.65,0,1.03,.24,1.02)
 }
 box(a,k,0,6.63,0,29.5,1.8,1.4)
 box(a,i?0x8cbed8:0xffc149,0,7.6,0,30,.26,1.52)
 for(let s of [-1,1])decal(a,i?name:juniorSchools[state.district[1]][3],'#fff',null,0,6.69,s*.71,i?8:18,1.73).rotation.y=s>0?0:PI
 if(!i){
 cyl(a,0xfce9bd,0,8,0,1.47,1.6,'z')
 cyl(a,0x36506f,0,8,.81,1.21,.09,'z')
 box(a,led,0,8.4,.87,.12,.82,.08)
 box(a,led,.3,8,.87,.6,.12,.08)
 }
 }
}
function roadEffects(){
 const w=trip.weather??trip.kind
 streetSurface.color.setHex(w===2?0xeaf7ff:w===1?0x999fb4:0xffffff)
 streetSurface.specular.setHex(w===1?0xa4b6bc:0x1b2126)
 for(let a of city.children)if(a.name==='tile'){
 a.children.forEach(obj=>{
 if(obj.name==='wet')obj.visible=false
 if(obj.name==='snow')obj.visible=w===2
 })
 }
 
}
