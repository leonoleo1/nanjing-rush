const cars=[['雪铁龙 C5','2010 年购入 · 2.3L · 铁银灰',4,3,4],['MINI Cooper','2022 年 · 四门艺术家版 · 胡椒白',5,2,3],['奔驰 GLE 350','2025 年 · 时尚版 · 黑色',2,5,5]]
const days=[['暴雨','道路积水，优先选择通过性高的车辆。',3,'下穿隧道积水，前方车辆纷纷掉头。','走高架'],['暴雪','路面打滑，变道需要更长时间。',2,'除雪车挡住了路口。','绕行小街'],['台风','横风会推动车辆，留意风向提示。',4,'大风吹倒了路旁的树。','等清障车'],['怪兽入侵','小心落石，防护高的车辆更耐撞。',4,'怪兽一脚踩断了高架桥。','改走地面'],['僵尸暴动','路障密集，灵活的车辆更容易变道。',2,'僵尸群堵住了商业街。','穿过小巷'],['晴天','早高峰车流密集，注意避让。',2,'学校门口排起了长队。','去侧门'],['大雾','视野有限，注意突然出现的路障。',2,'浓雾中错过了出口。','导航改道']]
const detours=[[2,'前方追尾，主路临时封闭。','穿过老街'],[3,'工地前的道路坑洼不平。','绕行辅路'],[2,'早市占道，只剩一条窄路。','走小路']]
let day=1,streak=0,selected=0,mute=true,weather=0,playing=false,running=false,ctx
try{[day,streak,selected]=JSON.parse(localStorage.ontheway)}catch{}
const pad=n=>String(n).padStart(2,'0'),carData=()=>cars[selected]
function beep(f){if(mute)return;ctx??=new AudioContext();ctx.resume();let o=ctx.createOscillator(),v=ctx.createGain();o.frequency.value=f;o.type='square';v.gain.value=.035;v.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.16);o.connect(v).connect(ctx.destination);o.start();o.stop(ctx.currentTime+.17)}
function volume(){$('sound').innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9H7L12 5V19L7 15H3Z"/><path d="'+(mute?'M16 9L22 15M16 15L22 9':'M16 8Q20 12 16 16M19 5Q26 12 19 19')+'"/></svg>'}
$('sound').onclick=()=>{mute=!mute;volume();beep(600)}
function garage(){
running=playing=false;$('home').hidden=false;$('game').hidden=true
weather=((day-1)*5+Math.floor((day-1)/7))%7
if(day<=7)weather=day-1
let d=days[weather]
$('streak').textContent=streak;$('day').textContent='DAY '+pad(day);$('weekday').textContent='周'+'一二三四五'[(day-1)%5]+'  07:00'
$('forecast').innerHTML=d[0]+'<span class="tag">'+(weather===5?'早高峰':'出行预警')+'</span>';$('tip').textContent=d[1];weatherIcon(weather)
$('cards').replaceChildren();$('bays').replaceChildren()
cars.forEach(([name,desc,...stats],i)=>{
let btn=document.createElement('button'),bay=document.createElement('button')
btn.className='card'+(i===selected?' on':'');btn.setAttribute('aria-pressed',i===selected)
btn.innerHTML='<span class="radio">'+(selected===i?'✓':'')+'</span><h3>'+name+'</h3><small>'+desc+'</small><div class="stats">'+stats.map((s,j)=>'<div class="stat">'+['操控','通过性','防护'][j]+'<div class="bar">'+Array.from({length:5},(_,n)=>'<i style="background:'+(n<s?['#65c2ff','#66ddbc','#ffb867'][j]:'')+'"></i>').join('')+'</div></div>').join('')+'</div>'
bay.ariaLabel=name;bay.onclick=btn.onclick=()=>{selected=i;beep(500);garage()};$('cards').append(btn);$('bays').append(bay)})
$('advice').innerHTML='已选择　<b class="yellow">'+carData()[0]+'</b>　 ·　'+['操控与防护均衡','变道灵活，适合穿行','底盘高，防护出色'][selected];draw(performance.now())
}
let modal=$('modal')
modal.oncancel=e=>e.preventDefault()
function show(title,msg,...actions){running=false;modal.innerHTML='<h2>'+title+'</h2><p>'+msg+'</p>';for(let [i,[label,fn]] of actions.entries()){let b=document.createElement('button');b.textContent=label;if(!i)b.className='go';b.onclick=()=>{modal.close();fn()};modal.append(b)}modal.showModal()}
function resume(){if(playing)running=true}
$('help').onclick=()=>show('早高峰大作战','每天 07:00 出门，07:30 前送娃到学校，08:00 前送老婆到公司。\n\n用 ← →、A / D 或点击道路左右半边变道。避开障碍，碰撞会扣除耐久并耽误时间。操控影响变道速度，通过性影响恶劣天气下的耗时，防护决定耐久。\n\n空格暂停。失败可重新选车，成功自动保存进度。',['知道了',resume])
$('pause').onclick=()=>{if(running)show('已暂停','家人正在车里等你。',['继续驾驶',resume],['重新选车',garage])}
document.onvisibilitychange=()=>{if(document.hidden)$('pause').click()}
let lane,x,hp,min,stage,elapsed,next,objects,notice,until,wind,delay
function msg(s){notice=s;until=elapsed+1.5}
function move(d){if(!running)return;lane=Math.max(0,Math.min(2,lane+d));beep(320)}
$('left').onclick=()=>move(-1);$('right').onclick=()=>move(1)
$('road').onpointerdown=e=>move(e.clientX<$('road').getBoundingClientRect().left+$('road').clientWidth/2?-1:1)
document.onkeydown=e=>{if(modal.open||!playing)return;let k=e.key.toLowerCase();if(['arrowleft','a','arrowright','d',' '].includes(k)){e.preventDefault();if(k===' ')$('pause').click();else move(['arrowleft','a'].includes(k)?-1:1)}}
function leg(){
x=120;lane=1;objects=[];elapsed=0;next=.6;wind=Math.random()<.5?-1:1;running=true;msg('← 左右变道，避开障碍 →')
}
$('start').onclick=()=>{playing=true;$('home').hidden=true;$('game').hidden=false;stage=min=0;hp=carData()[4];delay=weather<2?(5-carData()[3]):0;beep(700);leg()}
function clock(){return pad(7+Math.floor(min/60))+':'+pad(Math.floor(min%60))}
function finish(){
running=false
if(hp<=0||min>30*(stage+1)){beep(100);show(hp<=0?'车辆需要维修':'迟到了！',clock()+'　'+(stage?'已送达学校，未能按时到公司。':'今天没能顺利送娃到校。')+'\n重新挑战今天，连续记录保留。',['重新选车',garage]);return}
beep(840)
if(!stage){stage=1;let d=Math.random()<.65?days[weather]:[null,null,...detours[Math.floor(Math.random()*detours.length)]],cost=7-carData()[d[2]]
show('已送娃到校 ✓',clock()+'　下一站 · 公司\n\n突发事件！'+d[3]+'\n剩余耐久 '+hp+'，请在 08:00 前到达。', [d[4]+'　+'+cost+' 分钟',()=>{min+=cost;leg()}],['快速通过　耐久 −1',()=>{hp--;if(hp<=0)finish();else leg()}]);return}
day++;streak++;try{localStorage.ontheway=JSON.stringify([day,streak,selected])}catch{}
show('全家准时到达！',clock()+'　老婆顺利到公司\n今日座驾　'+carData()[0]+'\n剩余耐久　'+hp+'\n连续成功　'+streak+' 天',['迎接下一天',garage])
}
function drive(dt){
elapsed+=dt;min+=dt*(21+delay)/12
if(weather===2&&elapsed>5&&wind){if(elapsed<6)msg(wind>0?'横风即将向右 →':'← 横风即将向左');else{move(wind);wind=0;msg('横风！')}}
if(elapsed>=next&&next<9.6){
let a=Math.floor(Math.random()*3);objects.push({a,y:-20});if(Math.random()<(weather===4?.52:.27))objects.push({a:(a+1)%3,y:-20});next+=1.48+Math.random()*.35}
x+=Math.sign(60+lane*60-x)*Math.min(Math.abs(60+lane*60-x),dt*(110+carData()[2]*36)*(weather===1?.72:1))
use('road');seed=20;r(0,0,240,260,'#243d49');r(30,0,180,260,'#354259')
for(let i=0;i<12;i++){let y=(i*26+elapsed*98)%312-30
for(let p of [90,150])r(p,y,2,14,'#adbed0')
for(let p of [26,210]){r(p,y,4,26,white);r(p,y,4,13,'#df6a59');let u=p===26?10:230;r(u-3,y,6,13,ink);oval(u,y,10,10,'#162839');oval(u,y-3,9,8,weather===1?white:'#428079')}}
for(let o of objects){
o.y+=dt*102;let a=60+o.a*60,y=Math.round(o.y)
if(y>=181&&y<230&&Math.abs(a-x)<27&&!o.hit){o.hit=true;hp--;min+=3;msg('碰撞！耐久 −1　+3 分钟');beep(90)}
if(o.hit||y>280)continue
oval(a,y+8,19,6,ink)
if(weather===4)creature(a,y,4)
else if(weather===3){oval(a,y,16,14,'#716577');oval(a-4,y-5,10,7,'#a79692')}
else if(!weather){oval(a,y,21,10,'#1371a9');r(a-13,y-3,11,2,blue);r(a+2,y+4,12,1,white)}
else{r(a-14,y-8,29,16,'#fc703d');for(let i=-13;i<13;i+=10)poly(white,a+i,y+7,a+i+5,y+7,a+i+10,y-7,a+i+5,y-7)}}
if(weather===6)for(let i=0;i<120;i++)r(30,i,180,1,'rgba(192,210,225,'+(1-i/120)+')')
if(weather<3)for(let i=0;i<80;i++)r(rnd(240),(rnd(260)+elapsed*145)%260,1,weather===1?2:6,'#d9f4ff88')
let k=['#a6b3c5','#fff3da','#101727'][selected]
r(x-15,185,31,43,ink);r(x-13,181,27,49,k);r(x-11,192,23,29,'#395477');r(x-9,201,19,14,selected===1?ink:k)
for(let a of [-11,6]){r(x+a,182,6,3,white);r(x+a,225,6,3,'#ff5844')}
r(0,0,240,3,ink);r(0,0,Math.floor(elapsed*20),3,gold)
$('time').textContent=clock();$('goal').textContent=stage?'前往公司':'前往学校';$('hp').textContent='耐久 '+hp+'/'+carData()[4];$('note').textContent=elapsed<until?notice:days[weather][0]+' · 请在 '+(stage?'08:00':'07:30')+' 前到达'
if(elapsed>=12||hp<=0||min>30*(stage+1))finish()
}
let last=0,paint=0
function frame(t){if(running)drive(Math.min(.05,(t-last)/1000));else if(!playing&&t-paint>70){draw(t);paint=t}last=t;requestAnimationFrame(frame)}
icons();volume();garage();requestAnimationFrame(frame)

