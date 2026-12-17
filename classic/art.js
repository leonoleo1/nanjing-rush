const $=id=>document.getElementById(id), ink='#090f1f',gold='#ffcd44',white='#effaff',blue='#86dcff'
let c,seed
function use(id,w,h){let a=$(id);if(w){a.width=w;a.height=h}c=a.getContext('2d')}
function r(x,y,w,h,k){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h)}
function poly(k,...a){
 let ys=a.filter((_,i)=>i%2)
 for(let y=Math.min(...ys);y<Math.max(...ys);y++){
 let xs=[]
 for(let i=0,j=a.length-2;i<a.length;j=i,i+=2)if((a[i+1]>y)!=(a[j+1]>y))xs.push(Math.round(a[i]+(a[j]-a[i])*(y-a[i+1])/(a[j+1]-a[i+1])))
 xs.sort((a,b)=>a-b);for(let i=0;i<xs.length;i+=2)r(xs[i],y,xs[i+1]-xs[i],1,k)
 }}
function oval(x,y,w,h,k){for(let i=-h;i<=h;i++){let l=Math.round(w*Math.sqrt(1-i*i/(h+.3)**2));r(x-l,y+i,2*l+1,1,k)}}
function rnd(n){seed=(seed*16807)%2147483647;return Math.floor(seed*n/2147483647)}
function icons(){
 use('logo',34,22);r(3,10,28,9,gold);r(6,5,22,8,gold);r(8,3,18,3,gold);r(8,6,18,5,ink);r(10,6,5,2,blue);r(1,9,4,3,gold);r(29,9,4,3,gold)
 for(let x of [5,24]){r(x,18,5,4,ink);r(x,13,5,3,white)}r(12,14,10,3,ink)
 for(let i=0;i<3;i++){use(['house','school','office'][i],28,24)
 r(2,22,24,2,'#637ba2');r(4,i===2?2:10,20,i===2?20:12,['#f2d5aa','#ef995e','#738fbd'][i])
 if(i<2)poly(i?'#aa493c':'#fe7754',1,12,13,2,16,2,27,12)
 if(i===1){r(13,0,1,5,white);r(14,0,6,3,'#ff594b');oval(14,10,3,3,white);r(14,8,1,3,ink)}
 for(let x of [6,18])for(let y=i===2?4:14;y<=16;y+=5){r(x,y,4,4,'#294568');r(x,y,3,3,i===2?blue:gold)}
 r(11,16,6,6,'#344461');r(13,17,2,5,blue)}
}
function weatherIcon(i){
 use('cloud',40,34)
 if(i===3||i===4){creature(20,17,i);return}
 if(i>=5)oval(24,11,10,10,gold)
 if(i===2){for(let y=0;y<6;y++)r(3+y*3,5+y*4,35-y*5,3,blue);return}
 for(let [x,y,s] of [[10,15,7],[19,11,9],[30,15,7]]){oval(x,y,s,s,'#7497cc');oval(x,y-2,s-1,s-1,'#d3e7ff')}
 r(9,16,23,5,'#8daee0')
 if(i<2)for(let x=6;x<38;x+=8){r(x,24,2,3,blue);r(x-2,28,2,3,white);if(i)r(x-2,25,6,1,white)}
 if(!i)poly(gold,19,15,26,15,21,22,25,22,14,34,17,25,13,25)
}
function creature(x,y,i){let k=i===4?'#80c36b':'#ab77dc';r(x-10,y-10,21,20,k);r(x-10,y-11,21,4,ink);for(let j of [-1,1]){r(x+j*12-2,y,5,8,k);r(x+j*5-3,y-4,6,4,ink);r(x+j*5-1,y-3,3,2,'#ff704f');if(i===3)r(x+j*9-2,y-14,4,7,white)}r(x-6,y+4,13,4,ink);r(x-4,y+4,3,2,white)}
function car(i){
 let m=i===1,g=i===2,H=g?0:m?5:11
 let [hi,a,b,d]=[['#ecf4ff','#a5b3c5','#64758e','#38465e'],['#fffdeb','#eee7d3','#c2b9aa','#6f7077'],['#909db5','#3d495e','#202a40','#101725']][i]
 if(m)c.translate(7,0)
 let end=m?113:126,back=m?103:g?111:92
 oval(65,53,65,5,'#070c19');oval(21,48,10,10,ink)
 poly(ink,1,48,2,31,9,26,30,22,48,H+2,59,H,end-28,H,end-4,21,end,26,end,47,107,52,44,56,5,54)
 poly(a,3,45,4,32,10,27,32,23,49,H+4,57,H+2,back,H+2,end-6,23,end-2,26,end-2,43,48,51)
 poly(m?ink:hi,31,24,48,H+2,57,H,end-29,H,back+2,H+2,end-6,23,back-1,H+4,54,H+4)
 poly(ink,32,24,49,H+4,back-1,H+4,end-7,23)
 poly('#243854',36,23,50,H+5,72,H+5,60,23)
 poly('#527396',36,23,50,H+5,65,H+5,48,21)
 poly('#9ebcdc',37,22,50,H+5,54,H+5)
 poly('#314966',65,23,76,H+5,back-2,H+5,end-10,21)
 poly('#6382a0',66,22,76,H+5,82,H+5)
 poly(ink,86,23,86,H+4,89,H+4,90,23)
 if(g){r(60,0,39,1,hi);r(74,2,34,1,ink)}
 poly(b,46,33,61,24,end-2,22,end-2,44,46,51)
 poly(d,48,46,end-2,36,end-2,45,46,52)
 poly(hi,6,30,31,24,61,24,46,30)
 poly(a,12,30,34,25,58,25,43,30)
 poly(hi,48,32,63,25,end-6,23,65,27)
 for(let x of [69,90]){r(x,28,1,17,d);r(x+12,28,5,2,d);r(x+12,28,4,1,hi)}
 r(63,22,9,5,ink);r(64,22,7,2,m?d:a);r(end-7,25,5,5,'#f04642');r(end-6,26,4,1,'#ffb571')
 let y=g?32:34
 r(4,y,43,8,b);r(11,y,25,g?11:7,ink)
 for(let j=1;j<(g?10:6);j+=3)r(12,y+j,23,1,b)
 for(let x of [5,36]){if(m){oval(x+4,34,5,6,d);oval(x+4,34,4,5,hi);oval(x+4,34,3,3,white)}else{r(x,y-1,10,5,d);r(x,y,10,2,white);r(x+2,y+2,7,1,blue);r(x+9,y,1,3,gold)}}
 if(!i)for(let j of [33,36])poly(white,12,j+2,20,j+2,24,j,28,j+2,35,j+2,35,j+3,27,j+3,24,j+2,21,j+3,12,j+3)
 if(g){oval(23,37,5,5,white);oval(23,37,4,4,ink);r(23,33,1,5,white);poly(white,19,40,23,36,27,40,23,38)}
 if(m){r(18,31,12,1,ink);oval(24,31,2,2,ink);r(23,31,3,1,white)}
 r(4,46,43,5,d);r(8,47,35,3,ink);r(17,45,14,4,'#537cab');r(19,46,10,1,white);r(5,47,4,2,white);r(40,47,4,2,white);r(5,51,40,1,b)
 for(let [x,y] of [[58,48],[end-16,44]]){let s=g?12:10;oval(x,y,s,s,ink);oval(x+1,y,7,8,'#485165');oval(x+1,y,6,7,'#141c2b');for(let j=0;j<8;j++){let t=j*Math.PI/4;for(let l=2;l<7;l++)r(x+l*.83*Math.cos(t),y+l*Math.sin(t),2,1,hi)}r(x,y-1,3,3,a)}
}
function draw(t){
use('scene');seed=93
let grad=c.createLinearGradient(0,0,0,100);grad.addColorStop(0,['#223868','#607da3','#355878','#674672','#344957','#458bd3','#416471'][weather]);grad.addColorStop(1,weather===3?'#ff9673':'#95d8ed');r(0,0,480,144,grad)
for(let j=0;j<3;j++)for(let x=-5;x<480;){let w=10+rnd(30),y=24+j*18+rnd(28),k=['#6385ab','#40638a','#294468'][j]
r(x,y,w,90,k);r(x+3,y-4,w-8,5,k);r(x+5,y-rnd(15),1,16,k)
for(let a=x+3;a<x+w-2;a+=5)for(let b=y+3;b<96;b+=6)if(!rnd(3))r(a,b,2,3,rnd(4)?'#88b3cf':'#ffd68a')
x+=w+2}
if(!weather)poly('#ebffff',359,11,366,11,342,38,352,36,321,70,341,41,334,43)
if(weather===3||weather===4){c.save();c.scale(2,2);creature(115,30,weather);c.restore()}
if(weather<3)for(let j=0;j<340;j++){let y=(rnd(100)+t*(weather===1?.03:.14))%100,x=(rnd(480)-y*(weather===2?1:.25)+480)%480;r(x,y,weather===1?2:1,weather===1?2:5,'#dafaff77')}
r(0,90,480,10,'#223853');r(0,92,480,1,'#738dac');r(0,100,480,44,'#293a54')
for(let i=0;i<480;i++)r(rnd(480),101+rnd(43),rnd(19),1,rnd(2)?'#334761':'#22324b')
for(let x of [0,160,320,480]){
r(x-8,0,16,100,ink);r(x-6,0,9,99,'#283958');r(x-6,0,2,99,'#476182');r(x-10,72,20,29,ink)
for(let j=0;j<4;j++)poly('#e89c37',x-8,75+j*6,x-2,75+j*6,x-8,81+j*6,x-8,78+j*6)
r(x-9,98,18,3,'#41506b')}
r(0,0,480,17,ink);r(0,2,480,6,'#283752');r(0,11,480,2,'#394d67')
for(let x=0;x<480;x+=22)poly('#101b2c',x,0,x+6,0,x+15,10,x+9,10)
for(let i=0;i<3;i++){
let x=80+i*160,k=i===selected?gold:'#8fabc7'
for(let s of [-1,1]){poly(k,x+s*60,104,x+s*62,104,x+s*78,144,x+s*74,144);r(x+s*40-24,14,48,3,'#acdaff');r(x+s*40-22,15,44,2,white);poly('#a9ecff16',x+s*40-22,17,x+s*40+22,17,x+s*40+55,105,x+s*40-55,105)}
r(x-14,10,28,16,ink);r(x-12,11,24,13,k);c.fillStyle=ink;c.font='bold 12px monospace';c.textAlign='center';c.fillText('0'+(i+1),x,22)
if(i===selected){let y=33+Math.round(2*Math.sin(t/260));poly(gold,x-7,y,x+8,y,x,y+8);r(x-55,138,110,2,gold)}
c.save();c.translate(x-64,65);car(i);c.translate(0,120);c.scale(1,-1);c.globalAlpha=.16;car(i);c.restore()
}}

