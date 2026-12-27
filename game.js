(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const W = canvas.width, H = canvas.height;
  const $ = id => document.getElementById(id);
  const keys = new Set();
  const controls = { up:false,down:false,left:false,right:false,attack:false,smoke:false };
  let mode = 'title', last = 0, clock = 0, score = 0, health = 100, haze = 75, stash = 0;
  let player, enemies = [], pickups = [], particles = [], spawnLeft = 0, spawnTimer = 0, hitFlash = 0, toastTimer = 0, shake = 0;
  const rand = (a,b) => a + Math.random()*(b-a);
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const rect = (x,y,w,h,c) => { ctx.fillStyle=c; ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); };
  const text = (t,x,y,size,color,align='left') => { ctx.font=`bold ${size}px monospace`;ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(t,x,y); };
  function reset(){
    score=0;health=100;haze=75;stash=0;enemies=[];pickups=[];particles=[];spawnLeft=12;spawnTimer=1;clock=0;
    player={x:92,y:193,w:18,h:29,face:1,speed:83,attack:0,cool:0,invuln:0,walk:0,combo:0};
    updateHud();$('end-screen').classList.add('hidden');$('title-screen').classList.add('hidden');mode='play';
    toast('12 punks to clear. Keep moving!');
  }
  function updateHud(){ $('health-fill').style.width=`${health}%`; $('haze-fill').style.width=`${haze}%`; $('score-value').textContent=String(score).padStart(6,'0');$('final-score').textContent=String(score).padStart(6,'0');$('stash-value').textContent=stash; }
  function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');toastTimer=1.5;}
  function addParticle(x,y,color,n=8,power=50){for(let i=0;i<n;i++)particles.push({x,y,vx:rand(-power,power),vy:rand(-power,power),life:rand(.25,.65),max:.65,color,size:Math.random()<.5?2:3});}
  function spawnEnemy(){
    if(spawnLeft<=0)return;
    const side=Math.random()<.5?0:1;
    const e={x:side?W+5:-5,y:rand(178,218),w:17,h:27,hp:2,face:side?-1:1,speed:rand(23,31),cool:rand(.5,1.3),flash:0,walk:rand(0,6),type:Math.random()<.32?'runner':'punk'};
    enemies.push(e);spawnLeft--;
  }
  function attack(){if(player.cool>0||mode!=='play')return;player.attack=.18;player.cool=.36;player.combo++;let hits=0;
    for(const e of enemies){if(e.hp<=0)continue;const dx=e.x-player.x,dy=Math.abs(e.y-player.y);if(Math.abs(dx)<34&&dy<17&&Math.sign(dx||1)===player.face){e.hp--;e.flash=.14;e.x+=player.face*9;hits++;addParticle(e.x,e.y-16,'#ffd979',4,35);}}
    if(hits){score+=hits*100;shake=3;updateHud();}
  }
  function useVibe(){if(mode!=='play'||player.cool>.12)return;if(stash<1){toast('Find a roll-up first!');return;}stash--;haze=clamp(haze+22,0,100);player.cool=.28;shake=4;addParticle(player.x,player.y-15,'#68e6b9',18,75);
    for(const e of enemies){if(e.hp<=0)continue;const dx=e.x-player.x;if(Math.abs(dx)<76&&Math.abs(e.y-player.y)<30){e.hp-=2;e.flash=.2;e.x+=Math.sign(dx||1)*20;score+=150;}}
    toast('GANJA SMOKE! The crowd moves back.');updateHud();
  }
  function inputDown(e){if(e.repeat)return;const k=e.key.toLowerCase();keys.add(k);if(k==='j'||k==='z'||k===' ')attack();if(k==='k'||k==='x')useVibe();if(k==='r'&&mode!=='play')reset();if(k==='enter'&&mode!=='play')reset();}
  function inputUp(e){keys.delete(e.key.toLowerCase());}
  window.addEventListener('keydown',inputDown);window.addEventListener('keyup',inputUp);
  document.querySelectorAll('[data-control]').forEach(button=>{
    const key=button.dataset.control;
    const on=e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);controls[key]=true;if(key==='attack')attack();if(key==='smoke')useVibe();};
    const off=e=>{e.preventDefault();controls[key]=false;};
    button.addEventListener('pointerdown',on);button.addEventListener('pointerup',off);button.addEventListener('pointercancel',off);button.addEventListener('lostpointercapture',off);
  });
  $('start-button').addEventListener('click',reset);$('again-button').addEventListener('click',reset);
  function isDown(...names){return names.some(n=>keys.has(n));}
  function update(dt){clock+=dt;if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('toast').classList.remove('show');}
    if(mode!=='play')return;
    player.cool=Math.max(0,player.cool-dt);player.attack=Math.max(0,player.attack-dt);player.invuln=Math.max(0,player.invuln-dt);player.walk+=dt*10;hitFlash=Math.max(0,hitFlash-dt);shake=Math.max(0,shake-dt*18);
    haze=Math.max(0,haze-dt*1.35);
    let dx=(isDown('arrowright','d')||controls.right?1:0)-(isDown('arrowleft','a')||controls.left?1:0);
    let dy=(isDown('arrowdown','s')||controls.down?1:0)-(isDown('arrowup','w')||controls.up?1:0);
    if(dx||dy){const len=Math.hypot(dx,dy)||1;player.x+=dx/len*player.speed*dt;player.y+=dy/len*player.speed*.56*dt;if(dx)player.face=Math.sign(dx);}
    player.x=clamp(player.x,18,W-22);player.y=clamp(player.y,171,229);
    if((isDown('j','z',' ')||controls.attack)&&player.cool<=0)attack();
    // Smoke use is edge-triggered on key/pointer down so holding the button won't spend the whole stash.
    spawnTimer-=dt;if(spawnLeft>0&&spawnTimer<=0){spawnEnemy();spawnTimer=rand(.8,1.35);}
    for(const e of enemies){if(e.hp<=0)continue;e.walk+=dt*9;e.flash=Math.max(0,e.flash-dt);e.cool-=dt;const d=player.x-e.x,dy2=player.y-e.y;
      if(Math.abs(d)>21)e.x+=Math.sign(d)*e.speed*dt;else if(Math.abs(dy2)>8)e.y+=Math.sign(dy2)*e.speed*.5*dt;
      e.y=clamp(e.y,171,229);e.face=d<0?-1:1;
      if(Math.abs(d)<23&&Math.abs(dy2)<15&&e.cool<=0){e.cool=rand(1.05,1.55);if(player.invuln<=0){health=Math.max(0,health-(e.type==='runner'?7:9));player.invuln=.65;player.x+=e.face*8;addParticle(player.x,player.y-15,'#ff7381',7,45);updateHud();}}
    }
    for(const e of enemies){if(e.hp<=0){score+=250;if(Math.random()<.76)pickups.push({x:e.x,y:e.y-5,phase:rand(0,6),life:10});addParticle(e.x,e.y-15,'#ff9b6b',11,58);e.dead=true;}}
    enemies=enemies.filter(e=>!e.dead);
    for(const p of pickups){p.phase+=dt*5;p.life-=dt;if(Math.hypot(player.x-p.x,player.y-p.y)<17){stash++;p.life=0;addParticle(p.x,p.y,'#b3ff96',9,35);toast('ROLL-UP PICKED UP  ·  VIBE READY');updateHud();}}
    pickups=pickups.filter(p=>p.life>0);
    for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.93;p.vy*=.93;p.life-=dt;}
    particles=particles.filter(p=>p.life>0);
    if(health<=0){finish(false);return;}
    if(spawnLeft===0&&enemies.length===0){finish(true);return;}
    updateHud();
  }
  function finish(win){mode='end';$('end-screen').classList.remove('hidden');$('end-kicker').textContent=win?'BLOCK CLEARED':'DOWN FOR THE COUNT';$('end-title').textContent=win?'NICE WORK!':'TRY AGAIN';$('end-copy').textContent=win?'The sound clash is saved. The street is yours again.':'The block is still waiting. Get back out there!';}
  function backdrop(){
    const sky=ctx.createLinearGradient(0,0,0,190);sky.addColorStop(0,'#26253b');sky.addColorStop(.58,'#6d394f');sky.addColorStop(1,'#e17b56');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    // dusk glow and a little pixel moon
    rect(361,45,19,19,'#ffcb83');rect(357,49,27,11,'#ffcb83');rect(365,41,11,27,'#ffcb83');rect(365,49,11,11,'#ffdba0');
    // distant rooftops
    const buildings=[[-8,67,62,81], [51,91,57,57], [102,73,71,75], [169,101,55,47], [222,61,72,87], [287,87,68,61], [348,72,66,76], [411,95,78,53]];
    for(let i=0;i<buildings.length;i++){const [x,y,w,h]=buildings[i];rect(x,y,w,h,'#342b40');rect(x+3,y+3,w-6,h-3,'#3e3044');rect(x,y,w,3,'#211f31');for(let wy=y+10;wy<y+h-5;wy+=12)for(let wx=x+7;wx<x+w-5;wx+=12)if(((wx+wy+i*7)%3)!==0)rect(wx,wy,4,6,((wx+wy)%2)?'#e59b63':'#b95662');}
    // club facade
    rect(22,99,113,77,'#242333');rect(27,104,102,70,'#323044');rect(33,110,89,13,'#c24661');text('RIDDIM',77,120,10,'#ffe19b','center');rect(39,134,25,40,'#191a26');rect(91,134,24,40,'#191a26');rect(42,138,19,31,'#403348');rect(94,138,18,31,'#403348');
    // electric windows and sign streaks
    rect(188,108,94,4,'#e54673');rect(192,115,86,2,'#53dfc0');rect(301,132,90,3,'#ffbd67');
    // road + sidewalk, four-lane perspective
    rect(0,176,W,30,'#62515a');rect(0,182,W,24,'#51434e');rect(0,204,W,H-204,'#262a36');rect(0,205,W,2,'#d39069');
    for(let x=0;x<W;x+=30){rect(x,179,16,2,'#d28b68');rect(x+8,182,12,2,'#403943');}
    // perspective road seams and faded lane marks
    for(let i=0;i<7;i++){const x=i*82-15;ctx.strokeStyle='#44404a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(240+(x-240)*.2,206);ctx.lineTo(x,270);ctx.stroke();}
    for(let x=0;x<W;x+=98)rect(x+27,238,24,2,'#938077');
    // litter and street props
    rect(27,224,14,3,'#bd755e');rect(29,222,9,2,'#e6b573');rect(405,230,18,3,'#716070');rect(408,227,11,3,'#ccb47b');
    // signpost silhouettes
    rect(145,147,3,33,'#171923');rect(137,146,18,3,'#171923');rect(139,138,14,8,'#315a58');rect(139,138,14,2,'#66c7a6');
  }
  function drawFighter(o,isPlayer){
    const x=Math.round(o.x), y=Math.round(o.y), face=o.face||1, bob=Math.sin(o.walk||0)*1.1;
    const skin=isPlayer?'#f0c39a':'#bd806f', pants=isPlayer?'#243342':'#393443';
    // ground shadow
    ctx.globalAlpha=.35;rect(x-9,y-2,20,4,'#080b13');ctx.globalAlpha=1;
    if(isPlayer&&o.invuln>0&&Math.floor(clock*20)%2===0)return;
    const bodyY=Math.round(y-22+bob);
    // legs, with a tiny walk stride
    const stride=Math.sin(o.walk||0)*2;
    rect(x-6,bodyY+16,5,9,pants);rect(x+1,bodyY+16,5,9,pants);
    rect(x-7+stride,bodyY+23,7,3,isPlayer?'#e1c28e':'#d18b63');rect(x+1-stride,bodyY+23,8,3,isPlayer?'#e1c28e':'#d18b63');
    if(isPlayer){
      // black rasta trousers with cuff stripes
      rect(x-6,bodyY+19,5,2,'#d93f52');rect(x+1,bodyY+19,5,2,'#e4b844');
      rect(x-5,bodyY+9,11,9,'#274c43');rect(x-5,bodyY+10,11,3,'#d44646');rect(x-5,bodyY+13,11,2,'#dfb43c');rect(x-5,bodyY+15,11,3,'#274c43');
      // belt / gold buckle
      rect(x-5,bodyY+17,11,2,'#d8aa4e');rect(x-1,bodyY+17,3,2,'#ffe18b');
    }else{
      rect(x-6,bodyY+10,12,8,o.type==='runner'?'#55718c':'#a44b51');rect(x-6,bodyY+13,12,2,o.type==='runner'?'#e0a75c':'#452d45');
    }
    // arms and hands; leading arm reaches out during punch
    const punching=isPlayer&&o.attack>0;
    rect(x+(face>0?4:-7),bodyY+10,3,punching?3:7,skin);rect(x+(face>0?5:-9),bodyY+(punching?10:16),4,3,isPlayer?'#e7be8d':skin);
    rect(x+(face>0?-7:4),bodyY+10,3,7,skin);
    // neck, face, hair
    rect(x-2,bodyY+5,5,5,skin);rect(x-5,bodyY-2,10,9,skin);
    rect(x+(face>0?2:-4),bodyY+1,2,2,'#241d28');rect(x+(face>0?4:-5),bodyY+4,2,1,'#8e4c4a');
    if(isPlayer){
      // unmistakable long dark dreadlocks
      rect(x-6,bodyY-5,12,5,'#201b24');rect(x-7,bodyY-3,3,9,'#201b24');rect(x+4,bodyY-3,3,9,'#201b24');
      rect(x-7,bodyY+3,2,8,'#27202a');rect(x-5,bodyY+6,2,7,'#29212a');rect(x+5,bodyY+3,2,9,'#28202a');rect(x+3,bodyY+6,2,8,'#28202a');rect(x-1,bodyY-6,3,2,'#3f2a28');
      // red-gold-green tam
      rect(x-7,bodyY-7,14,3,'#297452');rect(x-5,bodyY-9,11,3,'#d7424d');rect(x-3,bodyY-9,3,3,'#efc34d');rect(x-7,bodyY-6,14,2,'#248354');rect(x+1,bodyY-8,2,2,'#eac04e');
      // necklace and chest medallion
      rect(x-4,bodyY+8,8,1,'#edc85f');rect(x-1,bodyY+9,3,3,'#f1cb65');
    }else{
      rect(x-6,bodyY-4,12,4,'#322634');rect(x-7,bodyY-2,3,7,'#322634');rect(x+4,bodyY-2,3,7,'#322634');
      rect(x-4,bodyY+7,8,2,'#dab264');
    }
    if(punching){rect(x+face*13,bodyY+10,6,2,'#ffe6a1');rect(x+face*17,bodyY+8,2,2,'#ffe6a1');}
    // depth marker
    rect(x-8,y+1,16,1,isPlayer?'#debc6c':'#cc7770');
  }
  function draw(){
    ctx.save();if(shake>0)ctx.translate(rand(-shake,shake),rand(-shake,shake));
    backdrop();
    // atmospheric club lights / lamps
    for(let i=0;i<4;i++){const lx=25+i*137;rect(lx,160,2,18,'#252333');rect(lx-3,159,8,2,i%2?'#e9ad67':'#ed5973');}
    for(const p of pickups){const bob=Math.sin(p.phase)*2;rect(p.x-5,p.y-4+bob,10,7,'#275e4c');rect(p.x-4,p.y-3+bob,8,5,'#a4ed94');rect(p.x-2,p.y-2+bob,4,3,'#e3f3a5');rect(p.x-6,p.y-5+bob,2,2,'#fff0bd');}
    const actors=[...enemies.map(e=>({o:e,p:false})),...(player?[{o:player,p:true}]:[])].sort((a,b)=>a.o.y-b.o.y);
    for(const a of actors){if(a.p)drawFighter(a.o,true);else{if(a.o.flash>0)ctx.filter='brightness(2)';drawFighter(a.o,false);ctx.filter='none';}}
    for(const p of particles){ctx.globalAlpha=clamp(p.life/.4,0,1);rect(p.x,p.y,p.size,p.size,p.color);}ctx.globalAlpha=1;
    ctx.restore();
  }
  function frame(now){const dt=Math.min(.04,(now-last)/1000||0);last=now;update(dt);draw();requestAnimationFrame(frame);}
  updateHud();requestAnimationFrame(frame);
})();
