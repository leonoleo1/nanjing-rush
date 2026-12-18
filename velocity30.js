'use strict'
const settings30={auto:false,aim:true,size:1}
try{Object.assign(settings30,JSON.parse(localStorage.rush30||'{}'))}catch{}
const control30=document.createElement('button')
control30.id='control30';control30.textContent='操作'
document.querySelector('header').append(control30)
control30.onclick=()=>{
 if(trip)return
 popup('操作设置','触屏与武器设置，在车库修改。',[
 [settings30.auto?'关闭自动开火':'开启自动开火',()=>{settings30.auto=!settings30.auto;save30()}],
 [settings30.aim?'切换手动瞄准':'切换辅助瞄准',()=>{settings30.aim=!settings30.aim;save30()}],
 ['切换触控尺寸',()=>{settings30.size=settings30.size===1?1.2:1;save30()}],
 ['返回',()=>{}]])
}
function save30(){
 localStorage.rush30=JSON.stringify(settings30)
 document.documentElement.style.setProperty('--touch30',settings30.size)
}
save30()
const feedback30=document.createElement('div')
feedback30.id='feedback30';$('hud').append(feedback30)
function announce30(p,label){
 p.feedbackUntil=p.t+1.8;feedback30.textContent=label
 if(navigator.vibrate)navigator.vibrate(35)
}
function frame30(p){
 feedback30.hidden=!(p.feedbackUntil>p.t)
 $('hud').style.setProperty('--speed30',Math.max(0,Math.min(.45,(Math.abs(p.v)-14)/60)))
}
function fire30(p,targets){
 if(!settings30.auto||!settings30.aim||p.racing||modal.open||fireInput.held||p.assistShot||p.assistBeam)return false
 lock16(p,targets.filter(({o})=>o.id>=6||o.raider))
 return !!p.locked
}
function debris30(p,x,y,z,color,amount){
 for(let i=0;i<amount&&fx.length<180;i++){
 const piece=box(city,color,x,y,z,.12+rand(.25),.12+rand(.31),.12+rand(.3))
 fx.push({obj:piece,t:0,duration:.55+rand(.7),fragment:new V(rand(13)-6,2+rand(7),rand(13)-6)})
 }
}
function propTargets30(p,list){
 const blocks=p.battle.blocks
 for(const o of blocks.values())if(o.prop&&o.mesh)o.mesh.visible=false
 const x0=near(p.x),z0=near(p.z)
 for(let x=x0-200;x<=x0+200;x+=200)for(let z=z0-200;z<=z0+200;z+=200){
 for(const side of [-1,1]){
 const px=x+side*11,pz=z+side*11
 if(Math.hypot(px-p.x,pz-p.z)>100)continue
 const key='lamp30,'+px+','+pz
 let o=blocks.get(key)
 if(!o){
 const mesh=group(p.battle.root,px,0,pz)
 cyl(mesh,0x66727c,0,2.1,0,.095,4.2)
 box(mesh,0x304352,0,4.2,0,.72,.18,.42)
 box(mesh,0xffe6ad,0,4.08,0,.54,.08,.27)
 o={x:px,z:pz,block:true,prop:true,height:4.4,width:.8,depth:.8,hp:45,maxHP:45,mesh}
 blocks.set(key,o)
 }
 if(o.mesh)o.mesh.visible=o.hp>0
 if(o.hp>0)list.push({o,h:o.height,dx:.4,dz:.4})
 }
 }
}
function break30(p,o){
 if(o.prop){o.mesh.visible=false;debris30(p,o.x,1.5,o.z,0x79838b,7);return}
 const rubble=group(p.battle.root,o.x,.15,o.z)
 for(let i=0;i<10;i++)box(rubble,0x57545a,(rand(1)-.5)*o.width,rand(.6),(rand(1)-.5)*o.depth,.4+rand(1.5),.3+rand(.7),.4+rand(1.5))
 debris30(p,o.x,2,o.z,0x807670,14)
}
function kit30(g,i,v,s){
 if(!v.visual30)return
 const k=v.visual30
 if(k===1){box(g,trim,0,s.h+.14,0,.68,.28,.69);for(const sign of [-1,1])cyl(g,chrome,sign*.19,s.h+.35,.32,.10,.88,'z')}
 if(k===2){box(g,trim,0,.45,s.l+.12,s.w*1.8,.38,.28);for(const sign of [-1,1])box(g,yellow,sign*.66,.45,s.l+.34,.14,.18,.25)}
 if(k===3){for(const sign of [-1,1])box(g,trim,sign*(s.w+.04),.62,0,.19,.47,s.l*1.4,.06)}
}
function shop30(){
 const v=current()
 for(const [i,label,desc] of [[0,'原厂外观','拆除附加套件'],[1,'车顶双炮','提升机关枪伤害'],[2,'重型撞角','增强正面冲撞'],[3,'侧面装甲','降低碰撞伤害']]){
 const row=document.createElement('div');row.className='shopline'
 const b=document.createElement('button');b.textContent=(v.visual30||0)===i?'已装配':i?'300 金币':'免费'
 b.disabled=(v.visual30||0)===i||i&&state.coins<300
 row.innerHTML='<div><b>'+label+'</b><small>'+desc+'</small></div>'
 row.append(b);modal.append(row)
 b.onclick=()=>{if(i)state.coins-=300;v.visual30=i;save();select(state.car);workshop(4)}
 }
}
