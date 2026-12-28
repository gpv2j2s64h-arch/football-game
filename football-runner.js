(()=>{const c=document.getElementById('pitchGame'),g=c.getContext('2d'),W=800,H=360;
let keys={},p,coins,blocks,spikes,score,level,cam,state='ready',last=0,won=false;
const ground=300;let enemies=[],lives=3,shield=0,hitCooldown=0,spikeRecovery=0,bonus=[];
function reset(){p={x:35,y:240,w:30,h:42,vy:0,ground:false};score=0;level=1;lives=3;shield=0;hitCooldown=0;spikeRecovery=0;setup();state='ready';hud();draw();}
const levelThemes=[
 {name:"Зелёный стадион",sky1:"#79cfff",sky2:"#e1f6ff",sun:"#ffe27b",ground:"#2d8446",stripe:"#79d95a",obstacle:"#b86a36",spike:"#e7edf2",
  blocks:[[250,260,48,40],[310,260,48,40],[540,230,95,18],[680,255,55,45],[800,255,55,45],[970,225,100,18],[1110,255,55,45],[1240,255,55,45],[1400,225,95,18],[1690,255,55,45],[1800,225,95,18],[1935,255,55,45]],spikes:[360,455,735,905,1080,1330,1760,1885],enemies:[390,600,820,1040,1260]},
 {name:"Ночной стадион",sky1:"#18264f",sky2:"#53628c",sun:"#d8e6ff",ground:"#245b58",stripe:"#3b8275",obstacle:"#6476b8",spike:"#d9e8ff",
  blocks:[[210,245,65,55],[390,220,110,20],[570,260,45,40],[700,225,90,20],[890,250,70,50],[1080,215,120,20],[1290,260,55,40],[1460,225,100,20],[1660,250,65,50],[1850,215,110,20]],spikes:[320,510,650,830,1010,1230,1400,1580,1780,1970],enemies:[440,760,1160,1510,1870]},
 {name:"Песчаная арена",sky1:"#f5bd78",sky2:"#ffe8bd",sun:"#fff0a6",ground:"#a96a37",stripe:"#d99a52",obstacle:"#8b4e31",spike:"#f4f0dc",
  blocks:[[180,255,55,45],[350,225,105,20],[520,255,65,45],[760,220,120,20],[940,255,55,45],[1120,230,100,18],[1320,255,65,45],[1510,220,120,20],[1740,255,60,45],[1900,225,100,20]],spikes:[285,455,680,900,1060,1250,1450,1660,1840,2010],enemies:[390,620,990,1380,1770]},
 {name:"Ледовая арена",sky1:"#a8e8f5",sky2:"#f2fcff",sun:"#ffffff",ground:"#397b9a",stripe:"#70c8df",obstacle:"#547f9c",spike:"#f4ffff",
  blocks:[[230,230,95,20],[420,255,55,45],[610,215,115,20],[820,255,60,45],[1010,230,110,20],[1210,255,55,45],[1400,215,120,20],[1600,255,65,45],[1810,225,115,20]],spikes:[350,540,750,950,1150,1350,1540,1740,1950],enemies:[300,700,1080,1480,1880]},
 {name:"Городской турнир",sky1:"#b3a5e8",sky2:"#e7ddff",sun:"#fff0a8",ground:"#365c48",stripe:"#5e9561",obstacle:"#a65d72",spike:"#f5eaff",
  blocks:[[190,255,55,45],[300,220,90,20],[500,245,65,55],[690,220,100,20],[870,255,55,45],[1040,220,110,20],[1240,250,70,50],[1450,215,105,20],[1650,255,60,45],[1840,220,120,20]],spikes:[260,430,620,810,990,1190,1380,1580,1780,2010],enemies:[360,570,930,1320,1710]},
 {name:"Финальный кубок",sky1:"#452b39",sky2:"#a34f42",sun:"#ffd16a",ground:"#254b39",stripe:"#3f8050",obstacle:"#d18a3d",spike:"#fff0d4",
  blocks:[[170,250,70,50],[330,215,115,20],[500,255,60,45],[650,215,110,20],[830,250,70,50],[1000,210,120,20],[1180,255,60,45],[1340,215,120,20],[1530,250,70,50],[1700,210,120,20],[1880,250,65,50]],spikes:[270,450,610,790,960,1140,1300,1490,1660,1840,2020],enemies:[250,560,900,1250,1610,1930]}
];
let theme=levelThemes[0];
function setup(){
 cam=0;p.x=35;p.y=240;p.vy=0;keys={};
 theme=levelThemes[(level-1)%levelThemes.length];
 const extra=Math.min(3,Math.floor((level-1)/levelThemes.length));
 enemies=theme.enemies.map((x,i)=>({x,base:x,dir:i%2?-1:1,phase:i}));
 if(extra)for(let i=0;i<extra;i++){const x=470+i*510;enemies.push({x,base:x,dir:i%2?-1:1,phase:i+8});}
 bonus=[{x:650,y:265,taken:false},{x:1200,y:265,taken:false},{x:1740,y:265,taken:false}];
 coins=[150,235,380,500,630,760,900,1030,1170,1310,1460,1600,1750,1880,1990].map((x,i)=>({x,y:i%3===0?215:255,taken:false}));
 blocks=theme.blocks.map(([x,y,w,h])=>({x,y,w,h}));
 spikes=theme.spikes.map((x,i)=>({x:x+(level>6&&i%2?12:0),w:level>6?34:28}));
 if(extra)for(let i=0;i<extra;i++)spikes.push({x:560+i*570,w:34});
}function hud(){document.getElementById('gameHud').textContent='Уровень '+level+' · '+theme.name+' · Мячи: '+score+' · Жизни: '+lives+' · Сложность: '+(level<=2?'Средняя':level<=4?'Высокая':'Эксперт')+(state==='win'?' · ПРОЙДЕН!':'');}
function msg(t){document.getElementById('gameMsg').textContent=t;}
function start(){
 if(state==='win'){
  level++;
  score=0;lives=3;shield=0;hitCooldown=0;spikeRecovery=0;
  setup();
  msg('Уровень '+level+': '+theme.name+'. Новая трасса и другая расстановка препятствий!');
 }else if(state==='lost'){
  score=0;lives=3;shield=0;hitCooldown=0;spikeRecovery=0;
  setup();
  msg('Повторяем уровень '+level+'. Попробуй ещё раз!');
 }else{
  msg('Беги к воротам!');
 }
 state='play';
 hud();
 document.getElementById('gameStart').textContent='Перезапустить';
}
function jump(){if(state==='play'&&p.ground){p.vy=-11;p.ground=false;}}
function update(dt){let speed=3.6+Math.min(level-1,7)*.16;spikeRecovery=Math.max(0,spikeRecovery-dt);let dx=spikeRecovery>0?0:((keys.right?1:0)-(keys.left?1:0))*speed*dt;
p.x=Math.max(0,Math.min(2110,p.x+dx));for(const b of blocks){if(p.x<b.x+b.w&&p.x+p.w>b.x&&p.y<b.y+b.h&&p.y+p.h>b.y){if(dx>0)p.x=b.x-p.w;else if(dx<0)p.x=b.x+b.w;}}
let old=p.y;p.vy+=.54*dt;p.y+=p.vy*dt;p.ground=false;
for(const b of blocks){if(p.x<b.x+b.w&&p.x+p.w>b.x){if(old+p.h<=b.y&&p.y+p.h>=b.y&&p.vy>=0){p.y=b.y-p.h;p.vy=0;p.ground=true;}else if(old>=b.y+b.h&&p.y<=b.y+b.h&&p.vy<0){p.y=b.y+b.h;p.vy=0;}}}
if(p.y+p.h>=ground){p.y=ground-p.h;p.vy=0;p.ground=true;}
for(const b of coins){if(!b.taken&&Math.abs(p.x+15-b.x)<25&&Math.abs(p.y+21-b.y)<28){b.taken=true;score++;hud();}}
shield=Math.max(0,shield-dt);hitCooldown=Math.max(0,hitCooldown-dt);for(const h of spikes){if(p.x+p.w>h.x&&p.x<h.x+h.w&&p.y+p.h>ground-25){if(shield<=0&&hitCooldown<=0){lives--;hud();if(lives<=0){state='lost';keys={};msg('Игра окончена: шипы! Попробуй ещё раз.');document.getElementById('gameStart').textContent='Играть снова';return;}p.x=Math.max(35,p.x-125);p.y=ground-p.h;p.vy=0;hitCooldown=100;spikeRecovery=75;keys={};p.x=Math.max(35,p.x-45);msg('Шипы! Потеряна жизнь. Есть время восстановиться — затем продолжай путь.');}break;}}
for(const b of bonus){if(!b.taken&&Math.abs(p.x+15-b.x)<25&&Math.abs(p.y+21-b.y)<28){b.taken=true;shield=120;msg('Щит активирован на короткое время!');}}
for(const e of enemies){e.x+=e.dir*(1.4+Math.min(level-1,8)*.22)*dt;const patrol=34+Math.min(level-1,8)*4;if(e.x>e.base+patrol||e.x<e.base-patrol)e.dir*=-1;
if(p.x<e.x+27&&p.x+p.w>e.x&&p.y<ground&&p.y+p.h>ground-28){
if(shield>0){e.x=e.base+10000;continue;}
if(hitCooldown>0)continue;
if(p.vy>0&&old+p.h<=ground-18){e.x=e.base+10000;p.vy=-7;score++;hud();continue;}
lives--;hud();if(lives<=0){state='lost';keys={};msg('Игра окончена. Попробуй ещё раз!');document.getElementById('gameStart').textContent='Играть снова';return;}
p.x=Math.max(35,p.x-110);p.y=ground-p.h;p.vy=0;hitCooldown=38;msg('Соперник задел тебя! Потеряна жизнь.');hud();break;}}
cam=Math.max(0,p.x-250);if(p.x+p.w>=2050){state='win';keys={};hud();msg('ГОЛ! Уровень '+level+' («'+theme.name+'») пройден. Нажми «Следующий уровень» для новой трассы.');document.getElementById('gameStart').textContent='Следующий уровень';}}
function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h);}
function circle(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
function draw(){let grad=g.createLinearGradient(0,0,0,H);grad.addColorStop(0,theme.sky1);grad.addColorStop(1,theme.sky2);g.fillStyle=grad;g.fillRect(0,0,W,H);
circle(680,55,30,theme.sun);for(let i=0;i<6;i++){let x=((i*180-cam*.25)%1080+1080)%1080-80;circle(x,65,20,'#fff');circle(x+24,60,25,'#fff');circle(x+49,68,17,'#fff');}
for(let i=0;i<9;i++){let x=i*110-(cam*.12%110);rect(x,120,90,75,'#64879b');rect(x+4,130,82,5,'#b4d2df');rect(x+4,145,82,5,'#b4d2df');rect(x+4,160,82,5,'#b4d2df');}g.save();g.translate(-cam,0);rect(0,ground,2300,60,theme.ground);rect(0,ground,2300,7,theme.stripe);
for(let x=0;x<2300;x+=80){rect(x,ground+25,40,3,'#489b56');}
for(const b of blocks){rect(b.x,b.y,b.w,b.h,theme.obstacle);rect(b.x,b.y,b.w,5,'#ffe0a0');for(let x=b.x+12;x<b.x+b.w;x+=24)rect(x,b.y+8,2,b.h-8,'rgba(0,0,0,.2)');}for(const h of spikes){g.fillStyle=theme.spike;g.beginPath();g.moveTo(h.x,ground);for(let x=h.x;x<h.x+h.w;x+=14){g.lineTo(x+7,ground-25);g.lineTo(Math.min(x+14,h.x+h.w),ground);}g.closePath();g.fill();g.strokeStyle='#7e8d98';g.lineWidth=2;g.stroke();}
for(const b of coins){if(!b.taken){circle(b.x,b.y,11,'#e39a12');circle(b.x,b.y,8,'#ffe46b');g.fillStyle='#775000';g.font='bold 11px Arial';g.fillText('⚽',b.x-6,b.y+4);}}
rect(2055,210,7,90,'white');rect(2055,210,75,7,'white');rect(2123,210,7,90,'white');for(let x=2065;x<2125;x+=12)rect(x,217,1,80,'#b6d6df');
for(const e of enemies){if(e.x>2000)continue;rect(e.x,ground-27,27,27,'#563c79');circle(e.x+7,ground-19,4,'white');circle(e.x+19,ground-19,4,'white');rect(e.x+3,ground-5,8,5,'#30243c');rect(e.x+17,ground-5,8,5,'#30243c');}
for(const b of bonus){if(!b.taken){circle(b.x,b.y,13,'#278be0');g.fillStyle='white';g.font='bold 17px Arial';g.fillText('★',b.x-8,b.y+6);}}
if(shield>0){g.strokeStyle='#38bfff';g.lineWidth=4;g.beginPath();g.arc(p.x+15,p.y+20,29,0,Math.PI*2);g.stroke();}
rect(p.x,p.y+13,30,22,'#e34d4d');rect(p.x+12,p.y+14,6,20,'rgba(255,255,255,.28)');circle(p.x+15,p.y+8,10,'#f5c29b');rect(p.x+4,p.y+34,9,8,'#263b70');rect(p.x+18,p.y+34,9,8,'#263b70');rect(p.x+4,p.y-2,23,5,'#e43c38');circle(p.x+20,p.y+7,2,'#263238');g.restore();
if(state!=='play'){rect(0,0,W,H,'rgba(15,35,45,.28)');}}
function frame(t){let dt=last?Math.min(2,(t-last)/16.67):1;last=t;if(state==='play'&&!document.hidden)update(dt);draw();requestAnimationFrame(frame);}
document.getElementById('gameStart').onclick=()=>{
 if(state==='play'){
  score=0;lives=3;shield=0;hitCooldown=0;spikeRecovery=0;setup();state='ready';hud();
 }
 start();
};
document.getElementById('gameReset').onclick=()=>{reset();msg('Сброшено. Нажми «Играть».');document.getElementById('gameStart').textContent='Играть';};

document.querySelectorAll('[data-move]').forEach(b=>{let k=b.dataset.move;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(k==='jump')jump();else keys[k]=true;});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys[k]=false);});
const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'jump',ArrowUp:'jump',KeyW:'jump'};
document.addEventListener('keydown',e=>{if(document.getElementById('home').hidden||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;let k=map[e.code];if(k&&state==='play'){e.preventDefault();if(k==='jump'){if(!e.repeat)jump();}else keys[k]=true;}});
document.addEventListener('keyup',e=>{let k=map[e.code];if(k)keys[k]=false;});window.addEventListener('blur',()=>keys={});reset();msg('Нажми «Играть».');
// Запрещаем системное выделение/контекстное меню только на игровых элементах.
document.querySelectorAll('#pitchGame, #home [data-move], #gameStart, #gameReset').forEach(el=>{
 el.addEventListener('contextmenu',e=>e.preventDefault());
 el.addEventListener('selectstart',e=>e.preventDefault());
});
requestAnimationFrame(frame);
})();