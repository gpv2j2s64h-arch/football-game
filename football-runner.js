(()=>{const c=document.getElementById('pitchGame'),g=c.getContext('2d'),W=800,H=360;
let keys={},p,coins,blocks,spikes,score,level,cam,state='ready',last=0,won=false;
const ground=300;let enemies=[],lives=3,shield=0,hitCooldown=0,spikeRecovery=0,bonus=[];
function reset(){p={x:35,y:240,w:30,h:42,vy:0,ground:false};score=0;level=1;lives=3;shield=0;hitCooldown=0;spikeRecovery=0;setup();state='ready';hud();draw();}
function setup(){cam=0;p.x=35;p.y=240;p.vy=0;keys={};const enemySpots=[390,600,820,1040,1260];if(level>=4)enemySpots.push(520,930);if(level>=6)enemySpots.push(1370,1160);enemies=enemySpots.map((x,i)=>({x,base:x,dir:i%2?-1:1,phase:i}));bonus=[{x:650,y:265,taken:false},{x:1200,y:265,taken:false}];coins=[170,245,380,480,620,740,880,1010,1150,1300,1450,1580,1740,1870,1990].map((x,i)=>({x,y:i%3===0?215:255,taken:false}));blocks=[{x:250,y:260,w:48,h:40},{x:310,y:260,w:48,h:40},{x:540,y:230,w:95,h:18},{x:680,y:255,w:55,h:45},{x:800,y:255,w:55,h:45},{x:970,y:225,w:100,h:18},{x:1110,y:255,w:55,h:45},{x:1240,y:255,w:55,h:45},{x:1400,y:225,w:95,h:18},{x:1690,y:255,w:55,h:45},{x:1800,y:225,w:95,h:18},{x:1935,y:255,w:55,h:45}];spikes=[360,455,735,905,1080,1330].map((x,i)=>({x:x+(level>=3&&i%2?25:0),w:level>=4?34:28}));if(level>=4)spikes.push({x:585,w:28},{x:1180,w:32});if(level>=6)spikes.push({x:780,w:32},{x:1450,w:32});if(level>=8)spikes.push({x:1550,w:30});spikes.push({x:1760,w:36},{x:1885,w:42});}
function hud(){document.getElementById('gameHud').textContent='Уровень '+level+' · Мячи: '+score+' · Жизни: '+lives+' · Сложность: '+(level<=2?'Средняя':level<=4?'Высокая':'Эксперт')+(state==='win'?' · ПРОЙДЕН!':'');}
function msg(t){document.getElementById('gameMsg').textContent=t;}
function start(){
 if(state==='win'){
  level++;
  score=0;lives=3;shield=0;hitCooldown=0;spikeRecovery=0;
  setup();
  msg('Начался уровень '+level+'! Препятствий стало больше.');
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
cam=Math.max(0,p.x-250);if(p.x+p.w>=2050){state='win';keys={};hud();msg('ГОЛ! Уровень '+level+' пройден. Нажми «Следующий уровень», чтобы перейти дальше.');document.getElementById('gameStart').textContent='Следующий уровень';}}
function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h);}
function circle(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
function draw(){let grad=g.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#79cfff');grad.addColorStop(1,'#e1f6ff');g.fillStyle=grad;g.fillRect(0,0,W,H);
circle(680,55,30,'#ffe27b');for(let i=0;i<6;i++){let x=((i*180-cam*.25)%1080+1080)%1080-80;circle(x,65,20,'#fff');circle(x+24,60,25,'#fff');circle(x+49,68,17,'#fff');}
for(let i=0;i<9;i++){let x=i*110-(cam*.12%110);rect(x,120,90,75,'#64879b');rect(x+4,130,82,5,'#b4d2df');rect(x+4,145,82,5,'#b4d2df');rect(x+4,160,82,5,'#b4d2df');}g.save();g.translate(-cam,0);rect(0,ground,2300,60,'#2d8446');rect(0,ground,2300,7,'#79d95a');
for(let x=0;x<2300;x+=80){rect(x,ground+25,40,3,'#489b56');}
for(const b of blocks){rect(b.x,b.y,b.w,b.h,'#b86a36');rect(b.x,b.y,b.w,5,'#ffb75a');for(let x=b.x+12;x<b.x+b.w;x+=24)rect(x,b.y+8,2,b.h-8,'#95502b');}for(const h of spikes){g.fillStyle='#e7edf2';g.beginPath();g.moveTo(h.x,ground);for(let x=h.x;x<h.x+h.w;x+=14){g.lineTo(x+7,ground-25);g.lineTo(Math.min(x+14,h.x+h.w),ground);}g.closePath();g.fill();g.strokeStyle='#7e8d98';g.lineWidth=2;g.stroke();}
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