/* ASHEN OATH — FINAL 1.3. Original project + generated Warden art. */
'use strict';
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  const $ = id => document.getElementById(id);
  const overlayIds = ['menu', 'help', 'pause', 'death', 'win'];
  const TAU = Math.PI * 2;
  const WORLD = { width: 9500, ground: 550, end: 9260 };
  const VIEW = { w: 1280, h: 720 };
  const GRAVITY = 2000;
  const keys = new Set();
  const player = { x: 95, y: 300, w: 29, h: 63, vx: 0, vy: 0, facing: 1, grounded: false, coyote: 0, jumpBuffer: 0, dodge: 0, dodgeCooldown: 0, runningTime: 0, airJumps: 0, hp: 100, maxHp: 100, flasks: 2, attack: 0, attackCooldown: 0, attackId: 0, invuln: 0, hurt: 0, swingSide: 1, kills: 0 };
  let state = 'menu', cameraX = 0, cameraY = 0, time = 0, elapsed = 0, bestFPS = 60, toastLeft = 0;
  let dust = [], embers = [], afterimages = [], landBursts = [];
  let screenFlash=0;let entrance=0;let impactPause=0;
  let lowFX=false;
  let muted=false;
  // V0.6: soundscapes generated as original WAV recordings, not 8-bit synth bleeps.
  // Offline-compatible: relative local files; audio begins after a real user gesture.
  const audioNames=['sword','hit','hurt','dodge','jump','heal','relic','checkpoint','death','victory','warn','step'];
  const soundPools = Object.fromEntries(audioNames.map(k=>[k, []]));
  const audioLast = Object.create(null);
  const soundVolumes={sword:.24,hit:.28,hurt:.24,dodge:.19,jump:.16,heal:.25,relic:.25,checkpoint:.22,death:.23,victory:.25,warn:.16,step:.11};
  const ambience=new Audio('audio/ambient.wav');
  ambience.loop=true;ambience.volume=.10;ambience.preload='auto';
  let audioUnlocked=false;
  function unlockAudio(){
    if(muted)return;
    audioUnlocked=true;
    if(ambience.paused)ambience.play().catch(()=>{});
  }
  function sound(name){
    if(muted||!audioUnlocked||!soundPools[name])return;
    const now=performance.now();
    if(now-(audioLast[name]||-1000)<(name==='step'?195:45))return;
    audioLast[name]=now;
    const pool=soundPools[name];
    let node=pool.find(a=>a.paused||a.ended);
    if(!node&&pool.length<3){node=new Audio('audio/'+name+'.wav');node.preload='auto';pool.push(node);}
    if(!node)return;
    node.currentTime=0;node.volume=soundVolumes[name]||.4;
    node.play().catch(()=>{});
  }
  function toggleSound(){
    muted=!muted;
    if(muted){ambience.pause();for(const pool of Object.values(soundPools))for(const a of pool)a.pause();}
    else unlockAudio();
    $('soundButton').textContent=muted?'SONIDO OFF':'SONIDO ON';
    $('soundButton').setAttribute('aria-label',muted?'Activar sonido':'Silenciar sonido');
    showToast(muted?'SONIDO DESACTIVADO':'SONIDO ACTIVADO',1.25);
  }
  let prevGround = false, completed = false, attempts = 0, lastFootstepIndex=-1;
  const platforms = [
    {x:0,y:550,w:800,h:230},{x:900,y:550,w:510,h:230},{x:1530,y:550,w:640,h:230},
    {x:2320,y:550,w:560,h:230},{x:3010,y:550,w:840,h:230},{x:3970,y:550,w:1230,h:230},
    {x:480,y:440,w:170,h:22},{x:1080,y:423,w:165,h:22},{x:1260,y:342,w:130,h:21},
    {x:1740,y:450,w:195,h:22},{x:1990,y:378,w:125,h:21},{x:2400,y:437,w:170,h:22},
    {x:2690,y:360,w:140,h:22},{x:3160,y:455,w:190,h:23},{x:3460,y:368,w:140,h:21},
    {x:3705,y:445,w:145,h:21},{x:4125,y:432,w:175,h:23},{x:4420,y:368,w:170,h:22}
  ];
  platforms.push({x:5200,y:550,w:2500,h:230},{x:5520,y:450,w:180,h:22},{x:5870,y:390,w:170,h:22},{x:6150,y:455,w:160,h:22});
  const CHECKPOINTS = [{x:135,y:550},{x:1630,y:550},{x:3210,y:550}];
  let checkpoint = 0, arenaDiscovered=false;
  let storyLeft=0;
  // Combat encounters deliberately kept separate from the geometry: easy to tune and compare.
  const ENEMY_DATA = [
    {x:625, left:505, right:755, kind:'wanderer'},
    {x:1120,left:950,right:1390,kind:'wanderer'},
    {x:1790,left:1570,right:2120,kind:'sentinel'},
    {x:2480,left:2350,right:2780,kind:'wanderer'},
    {x:3290,left:3070,right:3760,kind:'sentinel'},
    {x:3550,left:3070,right:3760,kind:'wanderer'},
    {x:4220,left:4010,right:4660,kind:'sentinel'},
    {x:4570,left:4010,right:4780,kind:'wanderer'}
  ];
  ENEMY_DATA.push({x:5420,left:5260,right:5630,kind:'cantor'},{x:5940,left:5750,right:6240,kind:'hound'});
  let bolts=[];
  let enemies = [], slashes = [], damageTexts = [], shake = 0;
  const relics = [
    {x:1195,y:381,name:'SUSURRO DEL PRIMER REY',desc:'La piedra conserva su juramento. Esquiva: recuperación un 20% menor.',collected:false},
    {x:1858,y:409,name:'CORAZÓN DE LA FORTALEZA',desc:'La fortaleza aún recuerda a sus guardianes. Curaciones: +10 de vida.',collected:false},
    {x:3525,y:325,name:'CENIZAS DE LA CORONA',desc:'Toda corona se convierte en polvo. Los enemigos caídos devuelven 4 de vida.',collected:false}
  ];
  const expandX=x=>x+(x>=1500?600:0)+(x>=3000?600:0)+(x>=5200?600:0);
  for(const p of platforms)p.x=expandX(p.x);
  for(const p of CHECKPOINTS)p.x=expandX(p.x);
  for(const r of relics)r.x=expandX(r.x);
  for(const e of ENEMY_DATA){e.x=expandX(e.x);e.left=expandX(e.left);e.right=expandX(e.right);}
  platforms.push({x:1500,y:550,w:630,h:230},{x:3600,y:550,w:610,h:230},{x:6400,y:550,w:600,h:230},
    {x:1570,y:443,w:150,h:22},{x:1810,y:370,w:150,h:22},{x:3700,y:435,w:170,h:22},{x:3940,y:355,w:140,h:22},{x:6500,y:435,w:170,h:22},{x:6750,y:365,w:150,h:22});
  ENEMY_DATA.push({x:1620,left:1510,right:1770,kind:'hound',variant:'acechador'},{x:1960,left:1840,right:2090,kind:'wanderer',variant:'duelista'},
    {x:3740,left:3640,right:3820,kind:'cantor',variant:'salmodista'},{x:4060,left:3900,right:4180,kind:'sentinel',variant:'verdugo'},
    {x:6540,left:6430,right:6650,kind:'cantor',variant:'salmodista'},{x:6830,left:6700,right:6970,kind:'sentinel',variant:'verdugo'});
  const relicCount=()=>relics.filter(r=>r.collected).length;
  function interact(){let nearest=null,dist=Infinity;
    for(const r of relics){if(r.collected)continue;
      const d=Math.hypot(r.x-(player.x+player.w/2),r.y-(player.y+player.h/2));
      if(d<dist){dist=d;nearest=r;}}
    if(nearest&&dist<78){nearest.collected=true;saveProgress();sound('relic');particles(nearest.x,nearest.y,32,'#e9bc92');
      showToast('RELIQUIA: '+nearest.name+'\n'+nearest.desc,4);updateHUD();}
  }
  const makeEnemies = () => ENEMY_DATA.map((e,i)=>({...e, id:i, y:550-51, w:31, h:51,
    maxHp:e.kind==='sentinel'?105:65, hp:e.kind==='sentinel'?105:65,
    speed:e.kind==='sentinel'?56:84, damage:e.kind==='sentinel'?29:17,
    facing:-1, mode:'patrol', timer:0, atkCooldown:0, stagger:0, dead:false,
    walkPhase:i,lastStepX:e.x,pattern:0,attackStyle:'cut',hitAttackId:-1, patrolDir:i%2?1:-1, alert:0,deathClock:0,windupLength:0})).map(e=>{if(e.kind==='cantor')Object.assign(e,{hp:70,maxHp:70,speed:35,damage:18});if(e.kind==='hound')Object.assign(e,{hp:50,maxHp:50,speed:125,damage:20,h:38,y:512});if(e.variant==='duelista')Object.assign(e,{speed:108,damage:14,hp:78,maxHp:78});if(e.variant==='verdugo')Object.assign(e,{speed:42,damage:34,hp:125,maxHp:125});return e;});
  function updateHUD(){ $('hpNumber').textContent=Math.ceil(player.hp)+' / '+player.maxHp; $('hpFill').style.width=(100*player.hp/player.maxHp)+'%';
    $('flasks').classList.toggle('empty',player.flasks===0);$('flasks').innerHTML='✦ '.repeat(player.flasks)+'<small>CURACIONES '+player.flasks+'/2</small>'; $('relicCounter').textContent='RELIQUIAS '+relicCount()+' / '+relics.length; }
  function damagePlayer(d,dir){if(player.invuln>0||state!=='play')return;
    player.hp=Math.max(0,player.hp-d);player.attack=0;player.queuedAttack=null;player.comboWindow=0;slashes=[];sound('hurt');player.invuln=.82;player.hurt=.24;player.vx=dir*290;player.vy=-245;shake=.18;screenFlash=.19;
    particles(player.x+15,player.y+24,17,'#e68577');damageTexts.push({x:player.x,y:player.y-12,n:'−'+d,life:.8,color:'#ff9d93'});updateHUD();
    if(player.hp<=0){player.deathAt=time;sound('death');state='death';keys.clear();showOverlay('death');showToast('LAS CENIZAS RECUERDAN',2);} }
  function heal(){if(player.flasks<=0){showToast('NO QUEDAN CURACIONES',1.3);return}if(player.hp>=player.maxHp)return;
    sound('heal');player.flasks--;player.hp=Math.min(player.maxHp,player.hp+(relics[1].collected?45:35));player.invuln=Math.max(player.invuln,.3);particles(player.x+15,player.y+24,25,'#d9bd86');updateHUD(); }
  function clearAttack(){Object.assign(player,{attack:0,attackCooldown:0,attackType:'light',attackDuration:.28,attackDamage:24,attackRange:82,airCombo:0,combo:0,comboWindow:0,runningStrike:false,airDashUsed:false,dashAir:false,dashDir:1,dodgeDuration:.23,landTimer:0,queuedAttack:null,queueTime:0});}
  function attackWindow(){if(player.attackType==='dive')return [.08,.80];return player.attackType==='heavy'?[.22,.38]:player.attackType==='air'?[.065,.20]:[[.065,.18],[.07,.20],[.12,.27]][player.combo||0];}
  function attackActive(){const age=player.attackDuration-player.attack,w=attackWindow();return player.attack>0&&age>=w[0]&&age<=w[1];}
  function strike(type='light'){
    if(entrance>0||boss.mode==='intro')return;
    if(player.dodge>0||player.hurt>0)return;
    if(player.attackCooldown>0){if(player.attackCooldown<.23){player.queuedAttack=type;player.queueTime=player.attackCooldown+.06;}return;}
    player.attackType=type==='heavy'?(player.grounded?'heavy':'dive'):player.grounded?'light':'air';
    player.combo=player.attackType==='air'?((player.airCombo||0)+1)%2:player.attackType==='light'&&player.comboWindow>0?((player.combo||0)+1)%3:0;
    player.comboWindow=player.attackType==='light'?1.0:0;player.attackDuration=player.attackType==='heavy'?.70:player.attackType==='air'?.30:[.28,.30,.40][player.combo];
    player.attack=player.attackDuration;player.attackCooldown=player.attackType==='heavy'?.82:player.attackType==='air'?.34:[.32,.34,.48][player.combo];
    player.attackDamage=player.attackType==='heavy'?68:player.attackType==='air'?24:[24,28,34][player.combo];player.attackRange=player.attackType==='heavy'?115:player.attackType==='air'?95:[82,92,102][player.combo];
    if(player.attackType==='air'){player.airCombo=player.combo;player.vy=Math.min(player.vy,60);player.attackRange=player.combo?110:95;}if(player.attackType==='dive'){player.attackDuration=.85;player.attack=.85;player.attackCooldown=.95;player.attackDamage=48;player.attackRange=60;player.vy=850;player.combo=2;}
    player.runningStrike=player.attackType==='light'&&Math.abs(player.vx)>100;
    player.attackId++;player.swingSide=player.facing;sound('sword');
    slashes.push({x:player.x+14,y:player.y+29,dir:player.facing,life:player.attackDuration+.08,age:0,heavy:player.attackType==='heavy',reverse:player.combo===1,combo:player.combo,window:attackWindow(),id:player.attackId});
    particles(player.x+14+player.facing*44,player.y+27,6,'#e5cab1',player.facing*120);
  }
  function enemyHit(e){if(e.dead||e.hitAttackId===player.attackId)return;e.hitAttackId=player.attackId;
    e.hp=Math.max(0,e.hp-(player.attackDamage||35));const heavy=e.variant==='verdugo'||e.kind==='sentinel',robe=e.kind==='cantor',hound=e.kind==='hound';
    e.stagger=e.variant==='verdugo'?.12:heavy?.17:e.variant==='salmodista'?.34:robe?.40:hound?.27:e.variant==='duelista'?.22:.30;e.mode='stagger';e.timer=e.stagger;
    e.reaction=e.stagger;e.reactionMax=e.stagger;e.hitDir=player.swingSide;e.reactionKind=e.variant==='verdugo'?'heavyArmor':e.variant==='salmodista'?'ash':heavy?'armor':robe?'robe':hound?'beast':e.variant==='duelista'?'duelist':'bones';
    e.x=clamp(e.x+player.swingSide*(heavy?5:hound?30:robe?18:24),e.left,e.right);impactPause=lowFX?.015:.035;shake=.10;screenFlash=.085;
    sound('hit');particles(e.x+15,e.y+23,heavy?12:9,heavy?'#d9b483':robe?'#b3a6b3':hound?'#927f71':'#bfa6a0',player.swingSide*80);
    damageTexts.push({x:e.x,y:e.y-16,n:String(player.attackDamage||35),life:.8,color:'#efd2ba'});
    if(e.hp<=0){e.dead=true;e.deathClock=.49;player.kills++;if(relics[2].collected){player.hp=Math.min(player.maxHp,player.hp+4);updateHUD();}particles(e.x+15,e.y+24,27,'#bc6e6b');}
  }
  function updateCombat(dt){
    player.comboWindow=Math.max(0,(player.comboWindow||0)-dt);
    player.queueTime=Math.max(0,(player.queueTime||0)-dt);
    if(player.queuedAttack&&player.queueTime>0&&player.attackCooldown<=0){const kind=player.queuedAttack;player.queuedAttack=null;strike(kind);}
    if(player.queueTime<=0)player.queuedAttack=null;
    player.attack=Math.max(0,player.attack-dt);player.attackCooldown=Math.max(0,player.attackCooldown-dt);
    player.invuln=Math.max(0,player.invuln-dt);player.hurt=Math.max(0,player.hurt-dt);shake=Math.max(0,shake-dt);screenFlash=Math.max(0,screenFlash-dt);
    if(attackActive()){const px=player.x+player.w/2, py=player.y+30;
      for(const e of enemies){if(!e.dead&&Math.abs((e.x+e.w/2)-px)<(player.attackRange||82) && Math.abs((e.y+e.h/2)-py)<(['air','dive'].includes(player.attackType)?100:54) && ((e.x+e.w/2-px)*player.swingSide)>-10)enemyHit(e)} }
    bolts=bolts.filter(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(Math.abs(player.x+14-b.x)<23&&Math.abs(player.y+31-b.y)<32){damagePlayer(18,Math.sign(b.vx));b.life=0;}return b.life>0;});
    for(const e of enemies){if(e.dead){e.deathClock=Math.max(0,e.deathClock-dt);continue;}
      e.reposition=false;e.reaction=Math.max(0,(e.reaction||0)-dt);
      e.walkPhase+=Math.min(8,Math.abs(e.x-e.lastStepX))/ (e.kind==='sentinel'?52:e.kind==='hound'?85:64)*8;e.lastStepX=e.x;
      e.atkCooldown=Math.max(0,e.atkCooldown-dt);
      const dx=(player.x+player.w/2)-(e.x+e.w/2),dy=Math.abs((player.y+player.h/2)-(e.y+e.h/2));
      const sees=Math.abs(dx)<315 && dy<115, inRange=Math.abs(dx)<(e.kind==='sentinel'?75:61)&&dy<65;
      if(e.kind==='cantor'){
        if(e.mode==='stagger'||e.mode==='recover'){if(e.mode==='recover'&&e.timer<.75&&Math.abs(dx)<180){const old=e.x;e.x=clamp(e.x-Math.sign(dx)*(e.variant==='salmodista'?44:30)*dt,e.left,e.right);e.reposition=e.x!==old;}e.timer-=dt;if(e.timer<=0)e.mode='patrol';continue;}
        if(e.mode==='cast'){e.timer-=dt;if(e.timer<=0){const x=e.x+15,y=e.y+18,dx=player.x+14-x,dy=player.y+31-y,len=Math.hypot(dx,dy)||1;bolts.push({x,y,vx:dx/len*260,vy:dy/len*260,life:4});if(e.variant==='salmodista'){for(const angle of [-.22,.22])bolts.push({x,y,vx:(dx/len*Math.cos(angle)-dy/len*Math.sin(angle))*220,vy:(dx/len*Math.sin(angle)+dy/len*Math.cos(angle))*220,life:4});}e.mode='recover';e.timer=1.8;}continue;}
        e.facing=dx<0?-1:1;
        if(Math.abs(dx)<420&&dy<180){e.mode='cast';e.timer=1.05;sound('warn');}continue;
      }
      if(e.mode==='stagger'){e.timer-=dt;if(e.timer<=0)e.mode='chase';continue}
      if(e.mode==='windup'){e.timer-=dt;if(e.timer<=0){e.mode='lunge';e.timer=e.kind==='hound'?.26:.15;e.didHit=false;}continue}
      if(e.mode==='lunge'){e.timer-=dt;const attackDir=e.facing;e.x=clamp(e.x+attackDir*(e.kind==='hound'?340:e.kind==='sentinel'?155:115)*dt,e.left,e.right);
        if(!e.didHit && Math.abs(player.x+14-e.x-15)<(e.attackStyle==='thrust'?125:e.attackStyle==='sweep'?95:e.kind==='sentinel'?74:53) && Math.abs(player.y+30-e.y-26)<47&&(e.attackStyle!=='sweep'||player.y+player.h>530)){damagePlayer(e.damage,attackDir);e.didHit=true}
        if(e.timer<=0){e.mode='recover';e.timer=e.variant==='duelista'?.28:e.kind==='sentinel'?.85:.64;e.atkCooldown=e.variant==='duelista'?.15:.65;}continue}
      if(e.mode==='recover'){e.timer-=dt;if(e.timer<=0)e.mode='chase';continue}
      if(sees){e.alert=Math.min(1,e.alert+dt*3);e.facing=dx<0?-1:1;
        if(inRange&&e.atkCooldown<=0){e.pattern++;e.attackStyle=e.variant==='verdugo'?'sweep':e.kind==='sentinel'?(e.pattern%2?'thrust':'cut'):(e.pattern%2?'sweep':'cut');e.mode='windup';e.timer=e.kind==='hound'?.70:e.attackStyle==='thrust'?.78:e.attackStyle==='sweep'?.60:e.kind==='sentinel'?.62:.42;e.windupLength=e.timer; if(Math.abs(dx)<160)sound('warn');}
        else if(!inRange){e.mode='chase';e.x=clamp(e.x+e.facing*e.speed*dt,e.left,e.right)}
      }else{e.alert=Math.max(0,e.alert-dt*2);e.mode='patrol';e.x+=e.patrolDir*e.speed*.35*dt;
        if(e.x<=e.left||e.x>=e.right){e.patrolDir*=-1;e.x=clamp(e.x,e.left,e.right)}e.facing=e.patrolDir}
    }
    slashes=slashes.filter(e=>{e.age+=dt;e.life-=dt;return e.life>0});
    damageTexts=damageTexts.filter(e=>{e.life-=dt;e.y-=30*dt;return e.life>0});
    $('enemyLabel').textContent='';
    const panel=$('bossPanel');panel.classList.toggle('hidden',!boss.active||boss.dead);$('bossHealth').style.width=(100*boss.hp/boss.maxHp)+'%';$('bossPhase').textContent=boss.phase===2?'II · CENIZAS SIN CORONA':'I · EL ÚLTIMO CUSTODIO';
  }


  const boss={};
  function resetBoss(){if($('bossPanel'))$('bossPanel').classList.add('hidden');Object.assign(boss,{x:8680,y:438,w:64,h:112,hp:840,maxHp:840,phase:1,active:false,dead:false,mode:'sleep',timer:0,hitId:-1,facing:-1,cycle:0,shotX:0,waves:[],warning:0,flash:0,column:0,gate:0,landed:false});}
  function updateBoss(dt){
    if(state!=='play')return;
    if(player.x>6110&&relicCount()<3){player.x=6110;player.vx=0;if(boss.warning<=0){showToast('EL SELLO EXIGE LAS TRES RELIQUIAS · F PARA RECOGER',3);boss.warning=3;}}
    boss.warning=Math.max(0,boss.warning-dt);
    if(boss.dead)return;
    if(!boss.active&&player.x>8270){hideStory();arenaDiscovered=true;saveProgress();boss.active=true;boss.mode='intro';boss.timer=4.4;boss.landed=false;boss.gate=0;keys.clear();player.hp=100;player.flasks=2;updateHUD();$('toast').classList.remove('show');}
    if(!boss.active)return;
    player.x=clamp(player.x,8240,9170);
    const dx=player.x+14-(boss.x+32);
    if(attackActive()&&boss.hitId!==player.attackId&&Math.abs(dx)<(player.attackRange||82)+26&&Math.abs(player.y+31-boss.y-56)<95&&(dx*player.swingSide)<15&&boss.mode!=='intro'&&boss.mode!=='transform'){
      boss.hitId=player.attackId;boss.hp=Math.max(0,boss.hp-(player.attackDamage||35));sound('hit');shake=.12;particles(boss.x+32,boss.y+42,14,'#d1a67f');
      if(boss.hp<=0){boss.dead=true;boss.active=false;boss.waves=[];sound('victory');showToast('EL ÚLTIMO JURAMENTO SE HA ROTO · AVANZA AL FARO',5);return;}
      if(boss.hp<=420&&boss.phase===1){boss.phase=2;boss.mode='transform';boss.timer=2;boss.waves=[];showToast('FASE II · CENIZAS SIN CORONA',3);}
    }
    boss.timer-=dt;
    if(boss.mode==='intro'){
      const age=4.4-boss.timer;boss.gate=clamp(age/1.4,0,1);
      if(age>=1.3&&!boss.landed){boss.landed=true;shake=lowFX?.12:.55;screenFlash=.12;sound('hit');particles(boss.x+32,546,45,'#a99889');}
      if(boss.timer<=0){boss.mode='idle';boss.timer=1.1;boss.gate=1;showToast('THE LAST WARDEN',2);}
      return;
    }
    if(boss.mode==='charge'){
      boss.x=clamp(boss.x+boss.facing*520*dt,8290,9070);
      if(!boss.didHit&&Math.abs(player.x+14-boss.x-32)<65&&player.y+player.h>460){damagePlayer(26,boss.facing);boss.didHit=true;}
      if(boss.timer<=0){boss.mode='recover';boss.timer=1.3;}
    }
    if(boss.mode==='idle'){
      boss.facing=dx<0?-1:1;
      if(Math.abs(dx)>110)boss.x=clamp(boss.x+boss.facing*(boss.phase===2?115:85)*dt,8290,9070);
    }
    if(boss.timer<=0){
      if(['intro','transform','recover'].includes(boss.mode)){boss.mode='idle';boss.timer=boss.phase===2?.55:.95;}
      else if(boss.mode==='idle'){
        boss.cycle++;boss.facing=dx<0?-1:1;
        boss.mode=['cleave','wave','mark','dash'][(boss.cycle-1)%4];
        boss.shotX=player.x+14;boss.timer=boss.phase===2?.8:1.1;sound('warn');
      }else if(['cleave','mark','wave','dash'].includes(boss.mode)){
        const type=boss.mode;boss.lastAttack=type;boss.mode='recover';boss.timer=boss.phase===2?.9:1.35;
        if(type==='dash'){boss.mode='charge';boss.timer=.36;boss.didHit=false;}else if(type==='cleave'){
          boss.flash=.22;shake=.14;particles(boss.x+32+boss.facing*95,510,12,'#cfac94');
          if(Math.abs(dx)<170&&dx*boss.facing>-25&&player.y+player.h>425)damagePlayer(30,boss.facing);
        }else if(type==='mark'){
          boss.column=.25;shake=.18;particles(boss.shotX,540,24,'#b7a18b');
          if(Math.abs(player.x+14-boss.shotX)<62)damagePlayer(28,Math.sign(dx)||1);
        }else{
          boss.waves.push({x:boss.x+32,dir:boss.facing,life:3.5});
          if(boss.phase===2)boss.waves.push({x:boss.x+32,dir:-boss.facing,life:3.5});
        }
      }
    }
    boss.flash=Math.max(0,(boss.flash||0)-dt);boss.column=Math.max(0,(boss.column||0)-dt);
    boss.waves=boss.waves.filter(w=>{w.x+=w.dir*(boss.phase===2?380:300)*dt;w.life-=dt;
      if(Math.abs(player.x+14-w.x)<31&&player.y+player.h>512)damagePlayer(22,w.dir);
      return w.life>0&&w.x>8230&&w.x<9200;});
  }
  function wardenEntryFrame(f,x,bottom,facing){
    if(!artReady('warden_entry_hd'))return;const im=PIXEL_ART.warden_entry_hd,col=Math.floor(f)%4,row=Math.floor(f/4),sw=im.naturalWidth/4,sh=im.naturalHeight/2;
    ctx.save();ctx.translate(x,bottom);ctx.scale(facing,1);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';const band=row===0?[0,.494]:[.5,.48];ctx.drawImage(im,col*sw,im.naturalHeight*band[0],sw,im.naturalHeight*band[1],-145,-255,290,255);ctx.restore();
  }
  function drawWardenSprite(){
    if(!boss.active&&!boss.dead)return;
    if(boss.mode==='intro'){const age=4.4-boss.timer;const fall=clamp((age-.35)/.95,0,1);const bottom=550-650*(1-fall*fall);const f=age<1.3?Math.min(1,Math.floor(fall*2)):Math.min(7,2+Math.floor((age-1.3)/3.1*6));wardenEntryFrame(f,boss.x+32,bottom,-boss.facing);return;}
    if(!artReady('warden_atlas'))return;
    if(!boss.dead&&(boss.mode==='cleave'||boss.flash>0||(boss.mode==='recover'&&boss.lastAttack==='cleave'))){const f=boss.mode==='cleave'?Math.min(2,Math.floor((1-boss.timer/(boss.phase===2?.8:1.1))*3)):boss.flash>0?3+Math.min(2,Math.floor((1-boss.flash/.22)*3)):6+Math.min(1,Math.floor((1-boss.timer/(boss.phase===2?.9:1.35))*2));if(combatSprite('enemy_combat',2,f,boss.x+32,550,255,255,boss.facing))return;}
    if(boss.mode==='idle'&&Math.abs(player.x-boss.x)>110&&drawWalk(2,(boss.x/64)*8,boss.x+32,550,220,250,boss.facing))return;
    const pose=boss.dead?7:boss.flash>0?4:boss.mode==='cleave'?3:['mark','wave','transform'].includes(boss.mode)?6:boss.mode==='idle'&&Math.abs(player.x-boss.x)>110?1+Math.floor(time*5)%2:0;
    const breathing=boss.dead?0:Math.sin(time*2.4)*1.3;
    actorFrame(2,pose,boss.x+32,550,240,240+breathing,boss.facing);
  }

  function drawArenaGate(x,p){
    const h=235*(p*p*(3-2*p));ctx.save();ctx.beginPath();ctx.rect(x-32,550-h,64,h);ctx.clip();
    for(let i=0;i<5;i++){const xx=x-26+i*13;ctx.fillStyle='#17171d';ctx.fillRect(xx,315,7,235);ctx.strokeStyle='#807369';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(xx+2,550);ctx.lineTo(xx+2,334);ctx.lineTo(xx+4,316);ctx.lineTo(xx+7,334);ctx.stroke();}
    if(artReady('masonry')){ctx.drawImage(PIXEL_ART.masonry,0,0,120,420,x-34,315,11,235);ctx.drawImage(PIXEL_ART.masonry,0,0,120,420,x+25,315,11,235);}
    line(x-26,384,x+30,384,'#8b7563',4);line(x-26,489,x+30,489,'#594c45',4);ctx.restore();glow(x,544,45,'#a88c6920');
  }
  function drawSeal(x){
    for(let i=0;i<18;i++){const y=310+i*13;ctx.strokeStyle=i%2?'#9d8271':'#514956';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y,i%2?4:2,8,0,0,TAU);ctx.stroke();}
    glow(x,424,42,'#c28a5930');poly([[x,409],[x+8,424],[x,439],[x-8,424]],'#b59a74');
  }
  function drawBoss(){
    if(boss.dead)drawWardenSprite();
    // Original vector-to-pixel silhouette: broken crown, bell armor, oath blade.
    if(!boss.dead){const x=Math.round(boss.x),y=Math.round(boss.y),col=boss.phase===2?'#bd777d':'#9e9295';
      glow(x+32,y+60,95,boss.phase===2?'#b33e4830':'#d6ac6f20');
      drawWardenSprite();
      if(boss.active){
        const c=boss.phase===2?'#ff727a':'#f2c183';
        if(boss.mode==='cleave'||boss.flash>0){const left=x+32+(boss.facing<0?-170:0);line(left,547,left+170,547,c,3);for(let j=0;j<7;j++)rect(left+j*26,542,3,8,c);}
        if(boss.mode==='mark'){ctx.fillStyle=c;ctx.font='14px Georgia';ctx.textAlign='center';const radius=62+Math.max(0,boss.timer)*35;ctx.beginPath();ctx.ellipse(boss.shotX,544,radius,12,0,0,Math.PI*2);ctx.strokeStyle=c;ctx.lineWidth=2;ctx.stroke();}
        if(boss.mode==='mark'||boss.column>0){ellipse(boss.shotX,545,62,8,c);ellipse(boss.shotX,545,52,5,'#33202c');for(let j=0;j<9;j++){const z=boss.shotX-56+j*14;rect(z,532,3,12,c);}if(boss.column>0){for(let j=0;j<5;j++){const xx=boss.shotX-55+j*23,hh=(110+j%2*65)*Math.sin(Math.PI*Math.min(1,boss.column/.25));ctx.save();ctx.beginPath();ctx.moveTo(xx,550);ctx.lineTo(xx+9,550-hh);ctx.lineTo(xx+23,550);ctx.closePath();ctx.clip();if(artReady('masonry'))ctx.drawImage(PIXEL_ART.masonry,0,0,200,400,xx,550-hh,23,hh);ctx.restore();line(xx+9,550-hh,xx+23,550,c,2);glow(xx+12,535,30,'#edbd8b28');}}}
        if(boss.mode==='dash'){line(x+32,548,x+32+boss.facing*240,548,c,3);ctx.fillStyle=c;ctx.font='16px Georgia';ctx.textAlign='center';}
        if(boss.mode==='wave'){ctx.fillStyle=c;ctx.font='18px Georgia';ctx.textAlign='center';glow(x+32,530,65,'#e9bd8540');line(x-15,547,x+79,547,c,3);}
        for(const w of boss.waves){glow(w.x,527,42,'#edbb8035');ctx.save();ctx.translate(w.x,550);ctx.scale(w.dir,1);ctx.strokeStyle='#f1c894';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(-14,0,30,44,0,-1.5,0);ctx.stroke();ctx.strokeStyle='#fff0d4';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(-10,0,26,38,0,-1.5,0);ctx.stroke();ctx.restore();}
        
      }
    }
    if(boss.active&&!boss.dead){drawArenaGate(9210,boss.gate??1);drawArenaGate(8228,boss.gate??1);}
    if(relicCount()<3)drawSeal(6146);
  }
  const rand = (min,max) => min+Math.random()*(max-min);
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const lerp = (a,b,t) => a+(b-a)*t;
  const showOverlay = id => overlayIds.forEach(name => $(name).classList.toggle('hidden', name !== id));
  function showToast(s, duration = 3) { $('toast').textContent=s; toastLeft=duration; $('toast').classList.add('show'); }
  function resize() {const dpr=Math.min(window.devicePixelRatio||1,1.5);const aspect=VIEW.w/VIEW.h;const w=Math.min(innerWidth,innerHeight*aspect),h=w/aspect;canvas.style.width=w+'px';canvas.style.height=h+'px';canvas.style.left=(innerWidth-w)/2+'px';canvas.style.top=(innerHeight-h)/2+'px';canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(canvas.width/VIEW.w,0,0,canvas.height/VIEW.h,0,0);}
  addEventListener('resize', resize); resize();
  function particles(x,y,n,color,dx=0,dy=0) {if(landBursts.length>300)landBursts.splice(0,landBursts.length-300);for(let i=0;i<(lowFX?Math.ceil(n*.4):n);i++)landBursts.push({x,y,vx:rand(-110,110)+dx,vy:rand(-210,-30)+dy,life:rand(.3,.7),max:.7,color,r:rand(1.5,4)})}
  function reset(run=true){entrance=0;impactPause=0;bolts=[];clearAttack();hideStory();arenaDiscovered=false;resetBoss();Object.assign(player,{x:95,y:487,vx:0,vy:0,facing:1,grounded:true,coyote:0,jumpBuffer:0,dodge:0,dodgeCooldown:0,runningTime:0});cameraX=0;cameraY=0;elapsed=0;time=0;checkpoint=0;completed=false;lastFootstepIndex=-1;landBursts=[];afterimages=[];dust=[];embers=[];slashes=[];damageTexts=[];enemies=makeEnemies();for(const r of relics)r.collected=false;shake=0;screenFlash=0;currentZone=-1;zoneTransition=0;Object.assign(player,{hp:100,flasks:2,attack:0,attackCooldown:0,attackId:0,invuln:0,hurt:0,kills:0});updateHUD();keys.clear();if(run){saveProgress();if(audioUnlocked)unlockAudio();state='play';showOverlay(null);showToast('THE FORGOTTEN GATE\nREÚNE LAS TRES RELIQUIAS · FARO I ACTIVADO',4)}else{state='menu';showOverlay('menu')}}
  function start(){clearProgress();unlockAudio();sound('checkpoint');attempts++;reset(true);entrance=3.4;keys.clear();$('toast').classList.remove('show')}
  function pause(){if(state==='play'){hideStory();state='pause';keys.clear();saveProgress();ambience.pause();showOverlay('pause')}else if(state==='pause'){state='play';unlockAudio();showOverlay(null)}}
  function goMenu(){if(state==='play'||state==='pause'||state==='death')saveProgress();keys.clear();hideStory();$('bossPanel').classList.add('hidden');ambience.pause();state='menu';refreshContinue();showOverlay('menu')}
  
  const SAVE_KEY='ashen-oath-final-save-v1';
  function readProgress(){try{const v=JSON.parse(localStorage.getItem(SAVE_KEY));if(!v||v.version!==1||!Number.isInteger(v.checkpoint)||v.checkpoint<0||v.checkpoint>2||!Array.isArray(v.relics)||v.relics.length!==3||!v.relics.every(x=>typeof x==='boolean')||typeof v.arena!=='boolean'||!Number.isFinite(v.elapsed)||v.elapsed<0)return null;return v}catch{return null}}
  function saveProgress(){if(completed)return;try{localStorage.setItem(SAVE_KEY,JSON.stringify({version:1,checkpoint,relics:relics.map(r=>r.collected),arena:arenaDiscovered,elapsed}));}catch{}}
  function clearProgress(){try{localStorage.removeItem(SAVE_KEY)}catch{}}
  function refreshContinue(){$('continueButton').classList.toggle('hidden',!readProgress())}
  $('continueButton').onclick=()=>{const v=readProgress();if(!v){refreshContinue();return}reset(true);checkpoint=v.checkpoint;relics.forEach((r,i)=>r.collected=v.relics[i]);arenaDiscovered=v.arena;elapsed=v.elapsed;respawn();unlockAudio();};
  $('startButton').onclick=start;
  $('helpButton').onclick=()=>{state='help';showOverlay('help')};
  $('helpBack').onclick=()=>{state='menu';showOverlay('menu')};
  $('pauseButton').onclick=pause;
  $('soundButton').onclick=toggleSound;
  $('resumeButton').onclick=pause;
  $('restartPause').onclick=()=>{attempts++;reset()};
  $('menuPause').onclick=goMenu;
  $('restartWin').onclick=()=>{attempts++;reset()};
  $('menuWin').onclick=goMenu;
  $('respawnButton').onclick=respawn; $('menuDeath').onclick=goMenu;
  function respawn(){bolts=[];clearAttack();hideStory();slashes=[];damageTexts=[];afterimages=[];landBursts=[];shake=0;screenFlash=0;resetBoss();const cp=arenaDiscovered?{x:8150,y:550}:CHECKPOINTS[checkpoint];Object.assign(player,{x:cp.x,y:cp.y-80,vx:0,vy:0,hp:100,flasks:2,invuln:1.2,dodge:0,dodgeCooldown:0,attack:0,attackCooldown:0,jumpBuffer:0,coyote:0,hurt:0,grounded:false});enemies=makeEnemies();cameraX=clamp(player.x-VIEW.w*.34,0,WORLD.width-VIEW.w);cameraY=0;keys.clear();updateHUD();state='play';saveProgress();if(audioUnlocked)unlockAudio();showOverlay(null);showToast('LEVÁNTATE, CABALLERO',2);}
  function hideStory(){storyLeft=0;$('story').classList.add('hidden')}
  function tellStory(which){const scenes={opening:['EL JURAMENTO ROTO','El reino olvidó sus nombres. Tres reliquias conservan la memoria. Encuéntralas antes de que la última llama se apague.'],warden:['EL ÚLTIMO CUSTODIO','«Yo guardé sus nombres cuando todos huyeron». El Warden alza su espada. Para devolver la memoria, tendrás que liberarlo de su juramento.'],ending:['LOS NOMBRES REGRESAN','La corona se vuelve ceniza. Los faros responden uno a uno. Por primera vez, el custodio puede descansar.']};const a=scenes[which];$('storyTitle').textContent=a[0];$('storyText').textContent=a[1];$('story').classList.remove('hidden');storyLeft=which==='opening'?7:5;}
  $('skipStory').onclick=hideStory;
  function norm(key){return key===' ' ? 'space' : key.toLowerCase()}
  addEventListener('keydown',e=>{const k=norm(e.key);if(e.repeat)return;if(k==='enter'&&entrance>0){entrance=0;keys.clear();return;}if(k==='enter'&&storyLeft>0){hideStory();return;}if(['space','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if(k==='escape'){if(state==='play'||state==='pause')pause();else if(state==='help'){state='menu';showOverlay('menu')}return;}if(k==='g'&&state==='play'){lowFX=!lowFX;showToast(lowFX?'EFECTOS: RENDIMIENTO':'EFECTOS: CINEMÁTICO',2);return;}if(k==='m'){toggleSound();return;}if(state!=='play'||e.repeat||entrance>0||boss.mode==='intro')return;if(!keys.has(k)){if(k==='j')strike();if(k==='l')strike('heavy');if(k==='e')heal();if(k==='f')interact();if(['space','w','arrowup'].includes(k))player.jumpBuffer=.15;if((k==='k'||k==='shift')&&player.dodgeCooldown<=0&&(player.grounded||!player.airDashUsed)&&!(player.attackType==='heavy'&&player.attack>0)){player.attack=0;player.queuedAttack=null;player.comboWindow=0;slashes=[];sound('dodge');player.dashAir=!player.grounded;player.dashDir=player.facing;player.dodgeDuration=player.dashAir?.22:.23;if(player.dashAir){player.airDashUsed=true;player.vy=0;}player.dodge=player.dodgeDuration;player.invuln=Math.max(player.invuln,.27);player.dodgeCooldown=relics[0].collected?.68:.85;particles(player.x+15,player.y+48,8,'#a59bb0')}}keys.add(k);});
  addEventListener('keyup',e=>keys.delete(norm(e.key)));
  addEventListener('blur',()=>{keys.clear();if(state==='play')pause()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()});
  function landOrReset(){if(player.y > 950){const cp=CHECKPOINTS[checkpoint];player.x=cp.x;player.y=cp.y-player.h-5;player.vx=0;player.vy=0;player.dodge=0;damagePlayer(25,0);showToast('LAS PROFUNDIDADES CONSUMEN TU VITALIDAD',2)}}
  function update(dt){if(storyLeft>0&&state!=='pause'){storyLeft-=dt;if(storyLeft<=0)$('story').classList.add('hidden');}time+=dt;toastLeft-=dt;if(toastLeft<=0)$('toast').classList.remove('show');
    if(state!=='play')return;
    if(entrance>0){entrance=Math.max(0,entrance-dt);player.x=95;player.y=487;player.vx=player.vy=0;player.grounded=true;keys.clear();if(entrance===0)tellStory('opening');return;}
    if(boss.mode==='intro'&&boss.active){updateBoss(dt);keys.clear();player.vx=player.vy=0;player.y=487;player.grounded=true;cameraX=lerp(cameraX,clamp((player.x+boss.x)/2-VIEW.w/2,0,WORLD.width-VIEW.w),1-Math.exp(-4*dt));shake=Math.max(0,shake-dt);screenFlash=Math.max(0,screenFlash-dt);landBursts=landBursts.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=230*dt;return p.life>0});return;}
    if(impactPause>0){impactPause=Math.max(0,impactPause-dt);return;}
    elapsed+=dt;
    const z=zoneAt(player.x);
    zoneTransition=Math.max(0,zoneTransition-dt);
    if(z!==currentZone){if(currentZone>=0)zoneTransition=1.2;currentZone=z;$('location').textContent=zoneNames[z];$('chapterNumber').textContent='0'+(z+1)+' / 03';
      if(z>0)showToast(zoneNames[z],3.1);}
    $('progressFill').style.width=Math.max(0,Math.min(100,player.x/WORLD.end*100)).toFixed(1)+'%';

    player.coyote=Math.max(0,player.coyote-dt);player.jumpBuffer=Math.max(0,player.jumpBuffer-dt);player.dodge=Math.max(0,player.dodge-dt);player.dodgeCooldown=Math.max(0,player.dodgeCooldown-dt);
    const dir=(keys.has('a')||keys.has('arrowleft')?-1:0)+(keys.has('d')||keys.has('arrowright')?1:0);
    if(dir!==0)player.facing=dir;
    const accel=player.grounded?2600:1450;
    if(player.dodge>0){player.vx=(player.dashDir||player.facing)*600;afterimages.push({x:player.x,y:player.y,life:.20,facing:player.facing});if(afterimages.length>7)afterimages.shift()}
    else if(dir)player.vx=clamp(player.vx+dir*accel*dt,-310,310);
    else player.vx*=Math.exp(-(player.grounded?13:3)*dt);
    if(player.jumpBuffer>0 && (player.grounded || player.coyote>0)) {sound('jump');player.vy=-730;player.grounded=false;player.coyote=0;player.jumpBuffer=0;particles(player.x+14,player.y+player.h,12,'#c3b9ac');}
    if(player.vy<0&&!keys.has('space')&&!keys.has('w')&&!keys.has('arrowup'))player.vy+=GRAVITY*.85*dt;
    player.vy=player.dashAir&&player.dodge>0?0:Math.min(player.vy+GRAVITY*dt,1050);
    if(player.attackType==='heavy'&&player.attack>0&&player.grounded)player.vx=clamp(player.vx,-85,85);
    player.x+=player.vx*dt;
    player.x=clamp(player.x,0,WORLD.width-player.w);
    for(const p of platforms){if(player.x+player.w>p.x+3&&player.x<p.x+p.w-3&&player.y<p.y+p.h&&player.y+player.h>p.y){if(player.vx>0&&player.x+player.w-player.vx*dt<=p.x+2){player.x=p.x-player.w;player.vx=0}else if(player.vx<0&&player.x-player.vx*dt>=p.x+p.w-2){player.x=p.x+p.w;player.vx=0}}}
    const oldBottom=player.y+player.h;
    player.y+=player.vy*dt;
    prevGround=player.grounded;player.grounded=false;
    for(const p of platforms){if(player.x+player.w<=p.x+4||player.x>=p.x+p.w-4)continue;
      if(player.vy>=0&&oldBottom<=p.y+12&&player.y+player.h>=p.y){player.y=p.y-player.h;player.vy=0;player.grounded=true;player.coyote=.1;}
      else if(player.vy<0&&player.y<=p.y+p.h&&player.y+player.h>=p.y+p.h&&oldBottom-player.h>=p.y+p.h-4){player.y=p.y+p.h;player.vy=30;}
    }
    player.landTimer=Math.max(0,(player.landTimer||0)-dt);if(player.grounded){player.airCombo=0;player.airDashUsed=false;if(player.dashAir){player.dodge=0;player.dashAir=false;}}if(!prevGround&&player.grounded)player.landTimer=.12;
    if(!prevGround&&player.grounded&&player.attackType==='dive'&&player.attack>0){player.attackDamage=48;for(const e of enemies)if(!e.dead&&Math.abs(e.x-player.x)<125&&Math.abs(e.y-player.y)<90)enemyHit(e);particles(player.x+14,player.y+63,28,'#c9ae8c');shake=.2;player.attack=0;player.attackCooldown=.35;}
    if(!prevGround&&player.grounded){particles(player.x+player.w/2,player.y+player.h,10,'#a49b95');}
    player.runningTime+=Math.abs(player.vx)*dt/25;
    if(player.grounded&&Math.abs(player.vx)>100&&Math.random()<dt*17)particles(player.x+14,player.y+player.h,1,'#9e8b88',-player.facing*80);
    if(player.grounded&&Math.abs(player.vx)>115){const stepIndex=Math.floor(player.runningTime*.28);if(stepIndex!==lastFootstepIndex){lastFootstepIndex=stepIndex;sound('step');}}
    updateCombat(dt);
    if(state!=='play')return;
    updateBoss(dt);
    if(state!=='play')return;
    landOrReset();
    if(state!=='play')return;
    for(let i=0;i<CHECKPOINTS.length;i++){if(i>checkpoint&&Math.abs(player.x-CHECKPOINTS[i].x)<60&&player.grounded){checkpoint=i;saveProgress();player.hp=100;player.flasks=2;updateHUD();sound('checkpoint');showToast('FARO ACTIVADO · VIDA Y CURACIONES RESTAURADAS',3);particles(CHECKPOINTS[i].x,495,28,'#d2b68e')}}
    if(player.x>=WORLD.end&&boss.dead&&!completed&&state==='play'){sound('victory');completed=true;clearProgress();state='win';tellStory('ending');$('winStat').textContent='RELIQUIAS: '+relicCount()+'/3 · ENEMIGOS: '+player.kills+' · TIEMPO: '+Math.floor(elapsed/60).toString().padStart(2,'0')+':'+Math.floor(elapsed%60).toString().padStart(2,'0');showOverlay('win');}
    const targetX=clamp(player.x-VIEW.w*.34,0,WORLD.width-VIEW.w);
    cameraX=lerp(cameraX,targetX,1-Math.exp(-5*dt));
    cameraY=lerp(cameraY,clamp(player.y-380,-95,85),1-Math.exp(-3*dt));
    afterimages=afterimages.filter(p=>(p.life-=dt)>0);
    landBursts=landBursts.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=230*dt;return p.life>0});
  }
  // V0.4 Pixel Art Foundation. Render-only adapter: physics and state remain V0.3.
  const PIXEL_ART = Object.create(null);
  const spritesToLoad = [
    
    ...['wanderer','sentinel'].flatMap(m=>['idle','patrol','windup','attack','hurt','dead'].map(s=>m+'_'+s)),
    'hero_movement_v2','hero_locomotion_v2','hero_combat_v2','hero_actions_v2','warden_entry_hd','variant_attack','creature_attack','hero_cinema','variant_walk','creature_walk','enemy_variants','decor_realista','walk_cycles','vista_0','vista_1','vista_2','new_enemies','enemy_combat','actors_motion','masonry','reliquaries','warden_atlas','stone_tiles','gothic_shrines', ...[0,1,2].flatMap(z=>['backdrop_'+z])
  ];
  let pixelAssetsReady = 0;
  for (const id of spritesToLoad) {
    const im = new Image();
    PIXEL_ART[id] = im;
    im.onload = () => {pixelAssetsReady++;};
    im.onerror = () => {im.loadFailed = true;console.warn('Sprite no disponible:',id);};
    im.src = 'assets/'+id+(id.startsWith('backdrop_')?'.jpg':'.png');
  }
  const artReady = id => PIXEL_ART[id] && PIXEL_ART[id].complete && PIXEL_ART[id].naturalWidth > 0;
  function pixelSheet(id, frame, sw, sh, x, bottom, dw, dh, facing=1, alpha=1) {
    if(!artReady(id)) return false;
    const im=PIXEL_ART[id];
    const count=Math.max(1,Math.floor(im.naturalWidth/sw));
    const index=Math.abs(Math.floor(frame))%count;
    ctx.save(); ctx.imageSmoothingEnabled=false;
    ctx.globalAlpha*=alpha;
    const cx=x+dw/2, top=bottom-dh;
    ctx.translate(cx,top);ctx.scale(facing,1);
    if(id.endsWith('_windup')){ctx.translate(0,dh);ctx.rotate(-.055*Math.sin(index/Math.max(1,count-1)*Math.PI/2));ctx.translate(0,-dh);}
    ctx.drawImage(im,index*sw,0,sw,sh,-Math.round(dw/2),0,Math.round(dw),Math.round(dh));
    ctx.restore();return true;
  }
  // Frame timing never changes the underlying hitboxes. Attack anim matches the .28s strike window.
  function combatSprite(id,row,f,x,bottom,w,h,facing,alpha=1){
    if(!artReady(id))return false;const im=PIXEL_ART[id],sw=im.naturalWidth/8,sh=im.naturalHeight/3;
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.globalAlpha*=alpha;ctx.translate(x,bottom);ctx.scale(id==='hero_combat'?facing:-facing,1);const bands=id==='hero_combat'?[[0,.295],[.333,.298],[.666,.299]]:[[0,.30],[.333,.29],[.666,.315]];ctx.drawImage(im,Math.min(7,Math.max(0,f))*sw,im.naturalHeight*bands[row][0],sw,im.naturalHeight*bands[row][1],-w/2,-h,w,h);ctx.restore();return true;
  }
  function cinemaFrame(id,row,rows,f,x,bottom,w,h,facing=1,alpha=1){
    if(!artReady(id))return false;const im=PIXEL_ART[id],sw=im.naturalWidth/8,sh=im.naturalHeight/rows;ctx.save();ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=true;ctx.translate(x,bottom);ctx.scale(facing,1);const bands=id==='hero_movement_v2'?[[0,.445],[.48,.47]]:id==='hero_locomotion_v2'?[[0,.327],[.333,.328],[.666,.328]]:id==='hero_combat_v2'?[[0,.327],[.333,.323],[.666,.325]]:id==='hero_actions_v2'?[[0,.33],[.333,.33],[.666,.32]]:id==='hero_cinema'?[[0,.313],[.333,.325],[.666,.33]]:id==='variant_walk'?[[0,.315],[.333,.306],[.666,.31]]:id==='creature_walk'?[[0,.55],[.68,.235]]:id==='creature_attack'?[[0,.50],[.59,.25]]:id==='variant_attack'?[[0,.30],[.327,.306],[.65,.324]]:id==='warden_entry'?[[.32,.50]]:Array.from({length:rows},(_,i)=>[i/rows,.94/rows]);const band=bands[row];let sy=band[0]*im.naturalHeight,ch=band[1]*im.naturalHeight;if(id==='warden_entry'&&f<1){sy=0;ch=im.naturalHeight*.82;}if(id==='warden_entry'&&Math.floor(f)===6){ctx.beginPath();ctx.rect(-w/2,-h,w,h);ctx.rect(w*.24,-h*.77,w*.3,h*.22);ctx.clip('evenodd');}ctx.drawImage(im,Math.max(0,Math.min(7,Math.floor(f)))*sw,sy,sw,ch,-w/2,-h,w,h);ctx.restore();return true;
  }
  function drawEnemyReaction(e){
    ctx.save();const p=(e.reaction||0)/(e.reactionMax||1),sign=e.hitDir||1;
    if(p>0){const wave=Math.sin(p*Math.PI),pivot=e.x+15;ctx.translate(pivot,550);ctx.rotate(sign*wave*(e.reactionKind==='heavyArmor'?.015:e.reactionKind==='armor'?.025:e.reactionKind==='ash'?.065:e.reactionKind==='robe'?.08:e.reactionKind==='duelist'?.12:.10));ctx.translate(-pivot,-550-(e.reactionKind==='beast'?wave*11:0));ctx.filter='brightness('+(1+p*.8)+')';}
    drawEnemy(e);ctx.restore();
  }
  function playerAttackFrame(){const age=player.attackDuration-player.attack,w=attackWindow();return age<w[0]?Math.min(2,Math.floor(age/w[0]*3)):age<w[1]?3+Math.min(2,Math.floor((age-w[0])/(w[1]-w[0])*3)):6+Math.min(1,Math.floor((age-w[1])/(player.attackDuration-w[1])*2));}
  function drawKnight(x,y,facing,alpha=1) {
    const xx=x+14,feet=y+player.h,w=142,h=128;
    if(player.hp<=0){cinemaFrame('hero_actions_v2',1,3,Math.min(7,(time-(player.deathAt||time))*11),xx,feet,w,h,facing,alpha);return;}
    if(entrance>0){const age=3.4-entrance;cinemaFrame('hero_cinema',0,3,Math.min(7,Math.floor(Math.max(0,age-.45)/2.95*8)),xx,feet,w,h,facing,alpha*Math.min(1,age/.65));return;}
    if(player.hurt>0){cinemaFrame('hero_actions_v2',0,3,(1-player.hurt/.24)*8,xx,feet,w,h,facing,alpha);return;}
    if(player.dodge>0){cinemaFrame(player.dashAir?'hero_actions_v2':'hero_cinema',player.dashAir?2:1,3,(1-player.dodge/(player.dodgeDuration||.23))*8,xx,feet,w,h,player.dashDir||facing,alpha);return;}
    if(player.attack>0){cinemaFrame(player.runningStrike?'hero_cinema':'hero_combat_v2',player.runningStrike?2:player.attackType==='heavy'||player.attackType==='dive'?2:player.combo||0,3,playerAttackFrame(),xx,feet,w,h,player.swingSide,alpha);return;}
    if(!player.grounded){const f=player.vy<0?1+Math.min(2,Math.floor((1-Math.min(1,-player.vy/730))*3)):4+Math.min(2,Math.floor(player.vy/350));cinemaFrame('hero_movement_v2',1,2,f,xx,feet,w,h,facing,alpha);return;}
    if(player.landTimer>0&&Math.abs(player.vx)<70){cinemaFrame('hero_movement_v2',1,2,7,xx,feet,w,h,facing,alpha);return;}
    if(Math.abs(player.vx)>35)cinemaFrame('hero_movement_v2',0,2,Math.floor(player.runningTime)%8,xx,feet,w,h,facing,alpha);else cinemaFrame('hero_locomotion_v2',0,3,Math.floor(time*4)%8,xx,feet,w,h,facing,alpha);
  }
  function actorFrame(row,frame,x,bottom,w,h,facing,alpha=1){
    if(!artReady('actors_motion'))return false;const im=PIXEL_ART.actors_motion,sw=im.naturalWidth/8,sh=im.naturalHeight/3;
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.globalAlpha*=alpha;ctx.translate(x,bottom);ctx.scale(-facing,1);const bands=[[0,.260],[.28,.294],[.59,.362]];const extra=frame===4?sw*.16:0;const cut=frame===3?sw*.16:0;ctx.drawImage(im,frame*sw-extra,im.naturalHeight*bands[row][0],sw+extra-cut,im.naturalHeight*bands[row][1],-w/2-extra/sw*w,-h,w*(sw+extra-cut)/sw,h);ctx.restore();return true;
  }
  function drawWalk(row,phase,x,bottom,w,h,facing,alpha=1){
    if(!artReady('walk_cycles'))return false;const im=PIXEL_ART.walk_cycles,sw=im.naturalWidth/8,sh=im.naturalHeight/3;
    ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x,bottom);ctx.scale(-facing,1);ctx.imageSmoothingEnabled=true;const band=[[0,.313],[.333,.316],[.668,.332]][row];ctx.drawImage(im,((Math.floor(phase)%8)+8)%8*sw,im.naturalHeight*band[0],sw,im.naturalHeight*band[1],-w/2,-h,w,h);ctx.restore();return true;
  }
  function drawAttackSequence(e,id,row,rows,w,h){
    let frame=-1;const cast=e.kind==='cantor';
    if(['windup','cast'].includes(e.mode)){const t=clamp(1-e.timer/(cast?1.05:e.windupLength||.7),0,1);frame=Math.min(3,Math.floor(t*4));glow(e.x+15+e.facing*35,480,16+t*20,'#d5ad8230');}
    else if(e.mode==='lunge')frame=4+Math.min(1,Math.floor((1-e.timer/(e.kind==='hound'?.26:.15))*2));
    else if(e.mode==='recover'){const elapsed=(cast?1.8:e.variant==='duelista'?.28:e.kind==='sentinel'?.85:.64)-e.timer;if(elapsed<.30)frame=cast?4+Math.min(3,Math.floor(elapsed/.30*4)):6+Math.min(1,Math.floor(elapsed/.20*2));}
    return frame>=0&&cinemaFrame(id,row,rows,frame,e.x+15,550,w,h,-e.facing);
  }
  function drawVariant(e){
    if(e.dead&&e.deathClock<=0||!artReady('enemy_variants'))return;
    const row=['duelista','salmodista','verdugo'].indexOf(e.variant),im=PIXEL_ART.enemy_variants,sw=im.naturalWidth/8,sh=im.naturalHeight/3;
    const wind=['windup','cast'].includes(e.mode),moving=(['patrol','chase'].includes(e.mode)&&e.kind!=='cantor')||e.reposition;
    if(!e.dead&&!e.reposition&&drawAttackSequence(e,'variant_attack',row,3,row===2?170:145,row===2?159:148))return;
    const f=e.dead?7:wind?3:e.mode==='lunge'?4:e.mode==='stagger'?5:e.mode==='recover'?6:moving?1+Math.floor(e.walkPhase)%2:0;
    if(moving&&cinemaFrame('variant_walk',row,3,(e.walkPhase%8),e.x+15,550,row===2?170:145,row===2?159:148,-e.facing))return;
    const bob=moving?Math.sin(e.walkPhase*Math.PI)*1.1:0,lean=wind?-.035*Math.sin(Math.min(1,1-e.timer/(e.windupLength||1.05))*Math.PI/2):e.mode==='lunge'?.045:0;
    const w=row===2?170:145,h=row===2?159:148;
    ctx.save();ctx.translate(e.x+15,550+bob);ctx.scale(-e.facing,1);ctx.rotate(lean);ctx.imageSmoothingEnabled=true;ctx.globalAlpha=e.dead?Math.min(1,e.deathClock/.24):1;const band=[[0,.294],[.327,.298],[.64,.329]][row],extra=f===4?sw*.30:0;ctx.drawImage(im,f*sw-extra,im.naturalHeight*band[0],sw+extra,im.naturalHeight*band[1],-w/2-extra/sw*w,-h,w*(1+extra/sw),h);ctx.restore();
    if(wind){const pct=1-e.timer/(e.windupLength||1.05);glow(e.x+15+e.facing*32,486,18+pct*15,'#ecc08d40');line(e.x+15,546,e.x+15+e.facing*(e.attackStyle==='sweep'?95:75),546,'#ba806a',2);}
  }
  function drawCreature(e){
    const im=PIXEL_ART.new_enemies;if(!artReady('new_enemies'))return;
    const row=e.kind==='cantor'?0:1,sw=im.naturalWidth/8,sh=im.naturalHeight/2;
    const f=e.dead?7:e.mode==='stagger'?5:['cast','windup'].includes(e.mode)?3:e.mode==='lunge'?4:e.mode==='recover'?6:e.mode==='patrol'||e.mode==='chase'?1+Math.floor(e.walkPhase||0)%2:0;
    const w=row?155:132,h=row?91:151;
    if(!e.dead&&!e.reposition&&drawAttackSequence(e,'creature_attack',row,2,w,h))return;
    if(!e.dead&&(['patrol','chase'].includes(e.mode)||e.reposition)&&cinemaFrame('creature_walk',row,2,e.walkPhase%8,e.x+15,550,w,h,-e.facing))return;
    const sy=im.naturalHeight*(row?.60:0),ch=im.naturalHeight*(row?.305:.515);
    ctx.save();ctx.translate(e.x+15,550);ctx.scale(-e.facing,1);ctx.globalAlpha=e.dead?Math.min(1,e.deathClock/.24):1;ctx.drawImage(im,f*sw,sy,sw,ch,-w/2,-h,w,h);ctx.restore();
    if(e.mode==='cast'){glow(e.x+15,e.y+15,45,'#df977c35');ctx.fillStyle='#edd3a4';ctx.font='11px Georgia';ctx.textAlign='center';}
  }
  function drawEnemy(e) {
    if(['duelista','salmodista','verdugo'].includes(e.variant)){drawVariant(e);return;}
    if(e.kind==='cantor'||e.kind==='hound'){if(!e.dead||e.deathClock>0)drawCreature(e);return;}
    if(e.dead && e.deathClock<=0)return;
    const mode=e.dead?'dead':e.mode==='chase'?'patrol':e.mode==='lunge'?'attack':e.mode==='stagger'?'hurt':e.mode==='recover'?'idle':e.mode;
    const frame=mode==='windup'?Math.min(5,Math.floor((1-e.timer/Math.max(.1,e.windupLength))*6))
      :mode==='attack'?Math.min(5,Math.floor((.15-e.timer)/.15*6))
      :mode==='hurt'?Math.min(4,Math.floor((.24-e.timer)/.24*5))
      :mode==='dead'?Math.min(5,Math.floor((.49-e.deathClock)/.49*6))
      :Math.floor(time*(mode==='patrol'?9:5.5)+e.id*2);
    const a=e.dead?Math.min(1,e.deathClock/.24):1;
    const ew=e.kind==='sentinel'?120:113, eh=142;
    const pose=mode==='dead'?7:mode==='hurt'?5:mode==='windup'?3:mode==='attack'?4:mode==='patrol'?(Math.floor(time*7+e.id)%2)+1:0;
    const hasSequence=['windup','lunge','recover'].includes(e.mode)&&['sweep','thrust','cut'].includes(e.attackStyle);
    const sequence=e.mode==='windup'?Math.min(2,Math.floor((1-e.timer/e.windupLength)*3)):e.mode==='lunge'?3+Math.min(2,Math.floor((1-e.timer/.15)*3)):6+Math.min(1,Math.floor((1-e.timer/(e.kind==='sentinel'?.85:.64))*2));
    if(hasSequence)combatSprite('enemy_combat',e.kind==='sentinel'?1:0,sequence,e.x+15,550,156,155,e.facing,a);
    else if(mode==='patrol'&&drawWalk(e.kind==='sentinel'?1:0,e.walkPhase,e.x+e.w/2,550,130,146,e.facing,a)){}
    else if(!actorFrame(e.kind==='sentinel'?1:0,pose,e.x+e.w/2,550,130,146,e.facing,a))drawEnemyFallback(e);
    // Telegraph shows remaining anticipation time, even with sprites disabled.
    if(!e.dead && e.mode==='windup') {
      const pct=1-e.timer/Math.max(e.windupLength,.1);
      ctx.font='10px Georgia';ctx.textAlign='center';ctx.fillStyle='#efd0a3';
      const indicatorX=e.x+e.w/2, y=e.y+e.h+8;
      glow(indicatorX+e.facing*43,e.y+15,14+22*pct,'#d8b48d35');
    }

  }
  // V0.8 brickwork: tile atlas is 8 columns x 2 rows (upper cap / inner masonry).
  // Tile decoration remains purely visual; original collision rectangles are untouched.
  function drawPlatform(p) {
    if (!artReady('stone_tiles')) { drawPlatformFallback(p); return; }
    const tile=PIXEL_ART.masonry;
    if(!artReady('masonry')){drawPlatformFallback(p);return;}
    const ts=256;
    ctx.save();ctx.beginPath();ctx.rect(p.x,p.y,p.w,p.h);ctx.clip();ctx.imageSmoothingEnabled=true;
    const start=Math.max(0,Math.floor((cameraX-p.x)/ts));
    for(let col=start;col<Math.ceil(p.w/ts)&&p.x+col*ts<cameraX+VIEW.w;col++){
      for(let row=0;row<Math.ceil(Math.min(p.h,VIEW.h)/ts);row++)ctx.drawImage(tile,p.x+col*ts,p.y+row*ts,ts,ts);
    }
    ctx.fillStyle=zoneAt(p.x)===1?'#263c431f':zoneAt(p.x)===2?'#541f2920':'#222c4215';ctx.fillRect(p.x,p.y,p.w,p.h);
    ctx.restore();ctx.save();
    // Baked stone variation: subdued damp patches, chipped mortar and shaded depth.
    const shade=ctx.createLinearGradient(0,p.y,0,p.y+Math.min(p.h,190));shade.addColorStop(0,'#05091000');shade.addColorStop(1,'#050910a0');rect(p.x,p.y,p.w,p.h,shade);
    for(let i=Math.max(0,Math.floor((cameraX-p.x)/48));i<p.w/48&&p.x+i*48<cameraX+VIEW.w+48;i++){
      const xx=p.x+i*48,n=hash(i*31+p.x);
      if(n>.45){rect(xx+7,p.y+5,10+n*17,2,'#74776845');rect(xx+12,p.y+7,8+n*11,2,'#414f4650');}
      if(n>.7&&p.h>50){line(xx+19,p.y+11,xx+16,p.y+31,'#121820',1);line(xx+16,p.y+31,xx+23,p.y+43,'#121820',1);}
    }
    // Hand-chipped coping stones; thin top line indicates collision surface.
    rect(p.x,p.y-3,p.w,3,'#675961');rect(p.x,p.y-3,p.w,1,'#ae927a');
    rect(p.x,p.y+3,p.w,2,'#1b1923');
    for(let i=0;i<Math.floor(p.w/134)+1;i++){
      const xx=p.x+i*134+Math.sin(i*24.1+p.x)*14;
      if(xx<cameraX-35 || xx>cameraX+VIEW.w+35)continue;
      const crackY=p.y+38+(i%3)*18;
      line(xx,crackY,xx+4,crackY+10,'#161922',1);
      line(xx+4,crackY+10,xx+1,crackY+17,'#151721',1);
    }
    // A thicker edge at openings makes platform boundaries legible.
    rect(p.x,p.y,4,Math.min(p.h,70),'#6a5d61');
    rect(p.x+p.w-4,p.y,4,Math.min(p.h,70),'#24232f');
    ctx.restore();
  }
  function drawPixelBackdrop(t) {
    const zone=zoneAt(player.x),key='vista_'+zone;
    if(!artReady(key)) {drawBackdropFallback(t);return;}
    const image=PIXEL_ART[key];
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    // Exactly ONE painted environment per chapter. Previous far/near skylines
    // and semi-transparent chapter collages are intentionally not drawn.
    const drift=Math.sin(t*.10)*2-cameraX*.018;
    ctx.drawImage(image,0,0,image.naturalWidth,image.naturalHeight,drift-12,-12,VIEW.w+150,VIEW.h+24);
    for(const [boundary,from,to] of [[2150,0,1],[4350,1,2]]){
      if(Math.abs(player.x-boundary)<180&&artReady('vista_'+from)&&artReady('vista_'+to)){
        const a=PIXEL_ART['vista_'+from],b=PIXEL_ART['vista_'+to];
        ctx.globalAlpha=1;ctx.drawImage(a,drift-12,-12,VIEW.w+150,VIEW.h+24);
        ctx.globalAlpha=clamp((player.x-boundary+180)/360,0,1);ctx.drawImage(b,drift-12,-12,VIEW.w+150,VIEW.h+24);ctx.globalAlpha=1;
      }
    }
    if(!lowFX){ctx.save();ctx.globalAlpha=.32;ctx.globalCompositeOperation='screen';
      for(let i=0;i<3;i++){const xx=220+i*440-cameraX*.025;const beam=ctx.createLinearGradient(xx,90,xx-110,550);beam.addColorStop(0,zone===2?'#a9605d12':'#b3c3d312');beam.addColorStop(1,'#b3c3d300');poly([[xx,80],[xx+40,80],[xx-90,550],[xx-190,550]],beam);}
      ctx.restore();
    }
    const mist=ctx.createLinearGradient(0,VIEW.h*.42,0,VIEW.h);
    mist.addColorStop(0,'#080b1200');mist.addColorStop(.8,'#080b123b');mist.addColorStop(1,'#080b126b');
    ctx.fillStyle=mist;ctx.fillRect(0,0,VIEW.w,VIEW.h);
    const distance=Math.min(Math.abs(player.x-2150),Math.abs(player.x-4350));
    if(distance<90){ctx.fillStyle='rgba(8,10,18,'+((1-distance/90)*.30)+')';ctx.fillRect(0,0,VIEW.w,VIEW.h);}
    ctx.restore();
    if(!lowFX) {
      for(let i=0;i<22;i++){
        const x=((i*157-cameraX*.10+Math.sin(t*.25+i)*9)%1340+1340)%1340;
        const y=((i*103-t*(4+i%4))%760+760)%760;
        rect(Math.round(x),Math.round(y),i%4===0?3:2,2,i%6===0?'#d99e815d':'#b18f9745');
      }
    }
  }
  // Render helpers
  function poly(points,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();ctx.fill()}
  function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  function ellipse(x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);ctx.fill()}
  /* V0.3 ART DIRECTION — All graphics below are painted directly in Canvas.
   * No fonts, images, networks, shaders or additional dependencies are required. */
  const palette = [
    {sky:'#111525',stone:'#41414c',warm:'#cfa67b'},
    {sky:'#151322',stone:'#42404b',warm:'#cb7681'},
    {sky:'#1b101c',stone:'#53404a',warm:'#efb887'}
  ];
  const hash = v => {const n=Math.sin(v*127.1+74.7)*43758.5453;return n-Math.floor(n)};
  const zoneAt = x => x<2150?0:x<4350?1:2;
  const zoneNames=['I  ·  THE FORGOTTEN GATE','II  ·  THE HOLLOW KEEP','III  ·  THE ASHEN THRONE'];
  let currentZone = -1, zoneTransition=0;
  function path(points,fill,stroke=null,lw=1){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}}
  function line(x,y,x2,y2,col,w=1){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();}
  function glow(x,y,r,col){if(lowFX)return;const grad=ctx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,col);grad.addColorStop(1,'#00000000');rect(x-r,y-r,r*2,r*2,grad)}
  function gothicWindow(x,y,w,h,lit=false){
    ctx.fillStyle=lit?'#87504a':'#0e1521';ctx.beginPath();ctx.moveTo(x,y+h);ctx.lineTo(x,y+w*.6);ctx.quadraticCurveTo(x+w*.05,y+w*.04,x+w/2,y);ctx.quadraticCurveTo(x+w*.95,y+w*.04,x+w,y+w*.6);ctx.lineTo(x+w,y+h);ctx.closePath();ctx.fill();
    line(x+w/2,y+6,x+w/2,y+h-3,lit?'#df987653':'#9b9caf20');line(x+2,y+h*.57,x+w-2,y+h*.57,lit?'#df987653':'#9b9caf20');
    if(lit){glow(x+w/2,y+h*.55,w*2,'#d8684633')}
  }
  function castleSpire(x,y,w,h,color,lit=false){
    rect(x,y-h,w,h,color);path([[x-6,y-h],[x+w/2,y-h-45],[x+w+6,y-h]],color);rect(x+w*.36,y-h-54,w*.28,18,color);
    for(let j=0;j<2;j++)gothicWindow(x+w*.22,y-h+22+j*58,w*.56,32,lit&&j===1);
    for(let i=0;i<3;i++)rect(x+i*w/3,y-h-8,w/4,11,color);
  }
  function drawBackdropFallback(t){
    const g=ctx.createLinearGradient(0,-30,0,VIEW.h);g.addColorStop(0,'#050814');g.addColorStop(.39,'#151725');g.addColorStop(.74,'#382a39');g.addColorStop(1,'#59414a');rect(0,0,VIEW.w,VIEW.h,g);
    // A moving sky with tiny stars gives a cinematic feeling instead of empty gradients.
    for(let i=0;i<(lowFX?35:80);i++){const sx=hash(i*9+4)*VIEW.w,sy=hash(i*3+9)*375;const tw=.23+Math.sin(t*.7+i*2.2)*.18;
      ellipse(sx,sy,hash(i+3)> .91?1.4:.7,.7,`rgba(228,211,202,${Math.max(.08,tw)})`);}
    const mx=835-cameraX*.055,my=180-cameraY*.027;
    glow(mx,my,315,'#ae52512e');glow(mx,my,155,'#b9555340');
    ellipse(mx,my,113,113,'#4e2938');ellipse(mx-2,my-3,105,105,'#a65460');
    ctx.save();ctx.beginPath();ctx.arc(mx-2,my-3,105,0,TAU);ctx.clip();
    for(let j=0;j<12;j++){let qx=mx+(hash(j+41)-.5)*185,qy=my+(hash(j+21)-.5)*170;ellipse(qx,qy,8+hash(j+13)*30,5+hash(j+17)*19,'#7d3d4d51');}
    const mg=ctx.createLinearGradient(mx-100,my-100,mx+100,my+100);mg.addColorStop(0,'#ffe1bd25');mg.addColorStop(1,'#110a2260');rect(mx-115,my-115,230,230,mg);ctx.restore();
    ctx.strokeStyle='#e0afa120';ctx.lineWidth=1;ctx.beginPath();ctx.arc(mx,my,130,t*.025,t*.025+TAU*.65);ctx.stroke();
    // Flying cloud bands, translucent and offset by parallax.
    ctx.save();ctx.translate(-cameraX*.08+Math.sin(t*.06)*30,0);
    for(let i=-2;i<6;i++){const x=i*350+(hash(i+27)*100),y=145+i%3*77;
      path([[x-200,y+18],[x-120,y+3],[x,y+8],[x+100,y-5],[x+225,y+13],[x+90,y+36],[x-170,y+40]],'#0d10172a');}
    ctx.restore();
    // Distant three-layer mountain silhouettes.
    for(let layer=0;layer<3;layer++){
      const factor=[.11,.19,.30][layer],base=[475,533,585][layer],col=['#1a1d2c','#191b2a','#1a1a28'][layer];
      ctx.save();ctx.translate(-((cameraX*factor)%610),-cameraY*.07*(layer+1));
      for(let n=-1;n<4;n++){const x=n*610;path([[x-100,760],[x-100,base+30],[x+40,base-40],[x+148,base-178+layer*23],[x+271,base-54],[x+395,base-135],[x+520,base-12],[x+710,base+90],[x+710,760]],col)}ctx.restore();
    }
    // Rich, layered fortress skyline: towers, flying buttresses and lit gothic windows.
    for(let layer=0;layer<2;layer++){
      const factor=layer===0?.21:.41,base=layer===0?508:585,stone=layer===0?'#212131':'#24232f';
      ctx.save();ctx.translate(-((cameraX*factor)%860),-cameraY*.08*(layer+1));
      for(let i=-1;i<3;i++){
        const x=i*860+45;
        rect(x+60,base-125,680,140,stone);
        for(let k=0;k<8;k++){const xx=x+80+k*86;rect(xx,base-136,64,17,stone);gothicWindow(xx+21,base-101,24,74,layer===0&&hash(i*8+k)>.78)}
        castleSpire(x+98,base,92,215+layer*25,stone,layer===0);
        castleSpire(x+530,base,81,240+layer*26,stone,layer===0);
        castleSpire(x+345,base,54,150+layer*18,stone,false);
        for(let k=0;k<4;k++){const ax=x+200+k*100;path([[ax,base-135],[ax+50,base-220],[ax+101,base-135],[ax+89,base-135],[ax+50,base-198],[ax+12,base-135]],stone)}
      }ctx.restore();
    }
    const haze=ctx.createLinearGradient(0,310,0,710);haze.addColorStop(0,'#c7a0b000');haze.addColorStop(.7,'#af8b9940');haze.addColorStop(1,'#211e2900');rect(0,310,VIEW.w,400,haze);
    for(let i=0;i<(lowFX?24:65);i++){
      const depth=.15+(i%5)*.15;const x=((i*189.09-cameraX*depth*.28+Math.sin(t*.22+i)*26)%1440+1440)%1440-55;
      const y=((i*81.1-t*(5+i%9))%800+800)%800;
      ellipse(x,y,1.0+(i%4)*.25,1.2+(i%3)*.55,i%11===0?'#ffe1c38f':'#d8b3a54e');
    }
  }
  function drawPlatformFallback(p){
    // Chipped obsidian/limestone in two stone layers and engraved highlights.
    rect(p.x,p.y,p.w,p.h,'#131622');
    const edge=ctx.createLinearGradient(0,p.y,0,p.y+80);edge.addColorStop(0,'#55515b');edge.addColorStop(.12,'#302d3a');edge.addColorStop(1,'#131622');rect(p.x,p.y,p.w,82,edge);
    rect(p.x,p.y-5,p.w,8,'#66616b');rect(p.x,p.y-5,p.w,2,'#c4aa9caa');rect(p.x,p.y+3,p.w,5,'#25232f');
    for(let x=p.x+11;x<p.x+p.w;x+=47){const id=Math.floor(x*1.22);const len=18+hash(id+2)*24;
      line(x,p.y+9,x-3+hash(id+6)*6,p.y+len,'#9d849231');line(x,p.y+len,x+10,p.y+len+hash(id+8)*11,'#0c101a88');
      if(hash(id+17)>.58)rect(x+9,p.y-4,13,1,'#e2b1a35e');
      if(hash(id+5)>.76){path([[x,p.y-6],[x+9,p.y-6],[x+4,p.y-12]],'#4b4956');}
    }
    rect(p.x,p.y+52,p.w,2,'#0c112076');
    for(let x=p.x+18;x<p.x+p.w-8;x+=91){const size=hash(x+1)*7+4;path([[x,p.y+75],[x+size,p.y+75+size*2],[x-3,p.y+108]],'#0c111bb8')}
    for(let x=p.x+21;x<p.x+p.w;x+=34){if(hash(x)>.48){const h=3+hash(x*3)*6;line(x,p.y-5,x-2,p.y-5-h,'#787064');line(x,p.y-5,x+3,p.y-5-h*.7,'#6d6668')}}
  }
  function drawTorch(x,y,phase=0){
    const pulse=1+Math.sin(time*5+phase)*.15,fy=y-6;
    line(x,y+30,x,y-3,'#6c6264',4);rect(x-9,y+1,18,5,'#a59382');rect(x-7,y+4,14,11,'#382e37');
    glow(x,fy-13,100*pulse,'#fbb26b40');glow(x,fy-13,40*pulse,'#f7b16c55');
    path([[x-10,fy+2],[x-7,fy-15],[x+2,fy-34*pulse],[x+10,fy-11],[x+6,fy+3]],'#d46c4d');
    path([[x-5,fy+2],[x,fy-15*pulse],[x+5,fy-19*pulse],[x+4,fy+3]],'#ffe0a5');
    for(let i=0;i<3;i++){let a=(time*30+i*37+phase*16)%45;ellipse(x+Math.sin(i*2+time)*8,fy-a,1.5,1.5,'#fac48e9a');}
  }
  function ruinedArchitecture(){
    const start=Math.max(0,Math.floor((cameraX-260)/260)),end=Math.min(22,Math.ceil((cameraX+VIEW.w+250)/260));
    for(let i=start;i<=end;i++){
      const x=110+i*260;const p=platforms.find(q=>q.y===550&&x>=q.x&&x<q.x+q.w-10);if(!p)continue;
      const h=142+(i%4)*21,arch=i%3===2;
      // Cast shadows behind the traversable scene; the geometry is decorative.
      rect(x-9,550-h,34,h,'#302f3b');rect(x-12,550-h+5,40,h-7,'#292732');
      rect(x-20,550-h-12,55,10,'#56505b');rect(x-15,550-h-18,45,6,'#77707a');rect(x-19,546,54,8,'#504750');
      rect(x-2,550-h+2,7,h-7,'#82717a4c');rect(x+12,550-h+12,4,h-20,'#141b26');
      for(let k=0;k<6;k++)line(x+1,550-h+20+k*21,x+18,550-h+17+k*21,'#9d849629');
      if(arch){path([[x-15,550-h-18],[x+65,550-h-76],[x+155,550-h-20],[x+155,550-h-6],[x+65,550-h-56],[x+32,550-h-27]],'#393440');}
      if(i%2===0){drawTorch(x+50,550-h+28,i)}
      if(i%5===1){
        line(x+16,550-h-19,x+16,550-h-62,'#544955',2);
        path([[x-4,550-h-63],[x+16,550-h-91],[x+35,550-h-65]],'#6b343f');
        rect(x+6,550-h-66,19,3,'#b28b7755');
      }
    }
    // In-world carved runestones at chapter thresholds, visible while exploring.
    for(const x of [1600,3170]){
      const y=550;rect(x-10,y-90,20,90,'#35303b');rect(x-15,y-94,30,8,'#68606b');
      rect(x-8,y-115,16,28,'#4b3d4a');glow(x,y-109,55,'#dd9d7b3b');ellipse(x,y-104,3,8,'#e7b78e');
    }
  }
  // V0.6: foreground architecture accent pass. Visual-only decorations; no collisions.
  // Pixel-aligned geometry, deterministic locations and aggressive camera culling.
  function carvedWorldDetails(){
    // Sparse masonry remnants use the same material as the playable platforms.
    if(!artReady('masonry'))return;
    const tile=PIXEL_ART.masonry;
    for(const x of [400,1330,2060,2740,3650,4490]){
      if(x<cameraX-100||x>cameraX+VIEW.w+100)continue;
      const ground=platforms.find(p=>p.y===550&&x>p.x+65&&x<p.x+p.w-80);
      if(!ground)continue;
      ctx.save();ctx.globalAlpha=.55;ctx.imageSmoothingEnabled=true;
      ctx.drawImage(tile,160,180,340,170,x-24,532,48,18);
      ctx.drawImage(tile,650,430,220,140,x+10,540,30,10);
      rect(x-24,532,48,1,'#a99a8050');
      ctx.restore();
    }
    // Chapter names occupy existing safe ground, with no additional collision bodies.
    for(const [x,label] of [[2230,'II · THE HOLLOW KEEP'],[4410,'III · THE ASHEN THRONE']]){
      if(x<cameraX-130||x>cameraX+VIEW.w+130)continue;
      ctx.save();ctx.font='11px Georgia';ctx.textAlign='center';ctx.fillStyle='#bba58a';ctx.fillText(label,x,382);ctx.restore();
    }
  }
  function drawProp(cell,x,bottom,w,h){
    if(!artReady('reliquaries'))return false;const im=PIXEL_ART.reliquaries,sw=im.naturalWidth/4;
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(im,cell*sw,0,sw,im.naturalHeight,x-w/2,bottom-h,w,h);ctx.restore();return true;
  }
  function drawRelic(r,i){
    if(r.collected)return;
    const bob=Math.sin(time*2.2+i*1.5)*5,y=r.y+bob;
    glow(r.x,y,75,'#f7c38a2b');
    ctx.save();ctx.translate(r.x,y);ctx.rotate(Math.sin(time*1.4+i)*.055);drawProp(i+1,0,24,64,80);ctx.restore();
    ellipse(r.x,y+28,16,3,'#e2b99a20');
    for(let j=0;j<3;j++){const a=time*.9+j*TAU/3;rect(r.x+Math.cos(a)*23,y+Math.sin(a)*13,2,2,'#e5c69e80');}
    const near=Math.hypot(r.x-(player.x+player.w/2),r.y-(player.y+player.h/2))<82;
    if(near){ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillStyle='#f3dcba';ctx.fillText('F  ·  RECOGER',r.x,r.y-43);}
  }
  function drawCheckpoint(p,i){
    const active=i<=checkpoint;const f=1+Math.sin(time*2.5+i)*.09;
    drawProp(0,p.x,p.y+5,100,142);
    if(active){glow(p.x,p.y-76,80*f,'#efad5940');glow(p.x,p.y-76,25*f,'#ffe3ae35');}
    else{ctx.save();ctx.globalAlpha=.5;ellipse(p.x,p.y-75,9,10,'#11121c');ctx.restore();}
    if(active)for(let j=0;j<6;j++){const t=(time*12+j*12)%62;rect(p.x+Math.sin(j+time)*12,p.y-50-t,1,2,'#eecb9780');}
  }

  function drawKnightFallback(x,y,facing,alpha=1){
    ctx.save();ctx.translate(x+player.w/2,y);ctx.scale(facing,1);ctx.globalAlpha=alpha;
    const running=Math.min(1,Math.abs(player.vx)/200),gait=player.grounded?Math.sin(player.runningTime)*running:0;
    const wind=Math.sin(time*4.5)*3-player.vx*facing*.017,attack=player.attack>0;
    if(player.dodge>0){glow(0,30,55,'#e5d8c442')}
    // Long articulated cloak with split shadow fabric and a hem moving with velocity.
    path([[-8,19],[-23+wind,29],[-30+wind*1.6,57],[-15+wind,59],[-9,51],[0,31]],'#252331');
    path([[-7,24],[-14+wind*.8,34],[-18+wind*1.2,57],[-9+wind,53],[-1,34]],'#75414e');
    path([[-13,31],[-14+wind*.7,49],[-17+wind,59]],null,'#b46d6c66',1.6);
    // Leg plates with animation, plus metallic greaves and boots.
    ctx.lineCap='round';line(-6,43,-8+gait*6,60,'#151925',10);line(5,43,7-gait*6,61,'#171b27',10);
    line(-6,49,-8+gait*6,58,'#716b77',4);line(5,49,7-gait*6,58,'#6d6571',4);
    line(-8+gait*6,62,-2+gait*6,63,'#827681',5);line(7-gait*6,62,14-gait*6,63,'#827681',5);
    // breastplate layers and reflective armoured edges.
    path([[-11,19],[2,16],[12,21],[11,42],[4,49],[-8,44],[-13,33]],'#4e4e5c');
    path([[-9,21],[7,20],[8,36],[-8,39]],'#90909b');
    path([[-9,21],[2,23],[1,39],[-8,39]],'#666771');
    line(-8,29,6,32,'#ddd0c13e',1);rect(-9,40,18,4,'#b09b84');rect(-3,39,6,5,'#e6c998');
    ellipse(-11,22,8,7,'#b1a3a7');ellipse(10,23,8,6,'#8c8795');ellipse(-11,20,6,2,'#d5beb3');
    line(9,29,11,39,'#383743',8);line(10,30,12,38,'#b0a5ac',3);
    // Helmet: tall angular silhouette, gold trim and tiny glowing visor slit.
    path([[-11,1],[-6,-7],[1,-13],[10,-4],[12,5],[9,18],[0,23],[-9,18]],'#b1a9b3');
    path([[-11,2],[-4,-8],[0,-9],[2,3],[11,7],[8,13],[-9,12]],'#6f707f');
    path([[-10,8],[9,7],[7,14],[-9,14]],'#111826');rect(-8,9,13,2,'#241c27');
    rect(1,10,7,2,'#f7d2a6');glow(6,11,17,'#f4b47a45');
    path([[-10,5],[-8,-3],[-3,-7]],null,'#f3dbca70',2);
    // Sigil centered on helmet.
    path([[0,-11],[3,-4],[0,1],[-3,-4]],'#c4a38e');
    // Sword drawn in hand; blade flashes during the attack animation.
    ctx.save();ctx.translate(15,30);ctx.rotate(attack?-2.4+(1-player.attack/.28)*3.2:.36+gait*.05);
    const blade=ctx.createLinearGradient(-3,0,4,0);blade.addColorStop(0,'#716c7c');blade.addColorStop(.5,'#fff1df');blade.addColorStop(1,'#8a96a7');rect(-3,-11,7,48,blade);
    path([[-3,37],[.5,48],[4,37]],'#e8e3dd');rect(-12,-12,24,4,'#d7ae7c');rect(-2,-24,5,13,'#493a4c');ellipse(.5,-25,3,3,'#e4c49c');
    if(attack)glow(0,27,31,'#f9dfb853');ctx.restore();ctx.restore();
  }
  function drawEnemyFallback(e){
    if(e.dead)return;ctx.save();ctx.translate(e.x+e.w/2,e.y);ctx.scale(e.facing,1);
    const heavy=e.kind==='sentinel',walking=Math.sin(time*(heavy?4.4:6)+e.id)*2;
    path([[-13,16],[-23+walking,42],[-18,53],[13,51],[17,23]],heavy?'#403440':'#302b3b');
    path([[-12,27],[-16+walking,47],[-4,50],[2,25]],heavy?'#694850':'#593744');
    rect(-10,21,20,29,heavy?'#615763':'#464652');
    for(let k=0;k<2;k++){const q=k?8:-8;line(q,44,q+walking*(k?1:-1),52,'#252431',heavy?11:8)}
    path([[-13,17],[-7,12],[9,12],[15,20],[9,27],[-12,25]],heavy?'#82747c':'#62636e');
    ellipse(-12,22,heavy?10:7,7,heavy?'#a68a8f':'#7a7381');
    path([[-13,5],[-4,-4],[7,-4],[15,6],[13,19],[-12,19]],heavy?'#85838f':'#656775');
    path([[-10,10],[12,10],[10,16],[-10,16]],'#161724');rect(2,11,8,2,e.mode==='windup'?'#fff1cb':'#ee6670');
    if(e.mode==='windup'){glow(7,12,40,'#f35b5d57');}
    ctx.save();ctx.translate(15,28+walking);ctx.rotate(e.mode==='windup'?-1.15:e.mode==='lunge'?1.15:.22);
    rect(-3,heavy?-41:-33,heavy?7:5,heavy?45:38,heavy?'#b7a4aa':'#9c95a1');
    rect(-10,2,21,5,'#ac8079');ctx.restore();ctx.restore();
  }
  function ribbon(x,y,dir,p,kind,r,color){
    ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.lineCap='round';ctx.lineJoin='round';ctx.globalAlpha=Math.min(1,(1.5-p)*2);
    if(kind==='thrust'){const tip=20+r*Math.min(1,p*1.8);for(let i=0;i<3;i++){ctx.strokeStyle=i===2?'#fff0da':color;ctx.globalAlpha*=.75;ctx.lineWidth=8-i*3;ctx.beginPath();ctx.moveTo(Math.max(8,tip-85),i*2-2);ctx.lineTo(tip,0);ctx.stroke();}}
    else{const reverse=kind==='rise',flat=kind==='sweep',heavy=kind==='heavy'||kind==='finish';const head=-1.5+Math.min(1,p)*2.9,tail=Math.max(-1.5,head-1.15);
      for(let i=0;i<16;i++){const a=tail+(head-tail)*i/16,b=tail+(head-tail)*(i+1)/16;ctx.globalAlpha=Math.min(1,(1.5-p)*2)*(i+1)/18;ctx.strokeStyle=i>12?'#fff0da':color;ctx.lineWidth=(heavy?12:7)*(i+1)/16;ctx.beginPath();ctx.moveTo(16+Math.cos(a)*r,Math.sin(a)*r*(reverse?-1:1)*(flat?.28:heavy?1:.65));ctx.lineTo(16+Math.cos(b)*r,Math.sin(b)*r*(reverse?-1:1)*(flat?.28:heavy?1:.65));ctx.stroke();}}
    ctx.restore();
  }
  function drawCombatEffects(){
    for(const s of slashes){
      if(s.id!==player.attackId||player.hurt>0)continue;
      const lo=s.window[0],hi=s.window[1],p=(s.age-lo)/(hi-lo);
      if(p<0||p>1.5)continue;
      ribbon(player.x+14,player.y+29,s.dir,p,s.heavy?'heavy':s.combo===2?'finish':s.reverse?'rise':'cut',s.heavy?105:78,'#e7c99a');
    }
    for(const e of enemies){if(e.dead)continue;const duration=e.kind==='hound'?.26:.15,recovery=e.kind==='sentinel'?.85:.64;
      const p=e.mode==='lunge'?1-e.timer/duration:e.mode==='recover'?1+(recovery-e.timer)/.12:-1;
      if(p>=0&&p<1.5)ribbon(e.x+15,e.attackStyle==='sweep'?531:e.y+24,e.facing,p,e.attackStyle==='thrust'?'thrust':e.attackStyle==='sweep'?'sweep':'cut',e.attackStyle==='thrust'?125:85,'#d57f81');
    }
    if(boss.active&&!boss.dead){if(boss.flash>0)ribbon(boss.x+32,465,boss.facing,1-boss.flash/.22,'heavy',162,'#cc98ce');
      if(boss.mode==='charge')ribbon(boss.x+32,500,boss.facing,1-boss.timer/.36,'thrust',150,'#cc98ce');}
    ctx.save();ctx.font='bold 18px Georgia, serif';ctx.textAlign='center';
    for(const d of damageTexts){ctx.globalAlpha=Math.min(1,d.life/.25);ctx.fillStyle='#1b111a';ctx.fillText(d.n,d.x+2,d.y+2);ctx.fillStyle=d.color;ctx.fillText(d.n,d.x,d.y)}ctx.restore();
  }
  function drawZoneDetails(){
    if(!artReady('decor_realista'))return;
    const im=PIXEL_ART.decor_realista,sw=im.naturalWidth/3;
    for(const [rawX,kind] of [[350,0],[1320,0],[1860,1],[2730,1],[3500,2],[4330,2],[5700,2],[6290,2]]){
      const x=expandX(rawX);if(x<cameraX-140||x>cameraX+VIEW.w+140)continue;
      const h=kind===0?88:157,w=h*sw/(im.naturalHeight*.965);
      ctx.save();ctx.imageSmoothingEnabled=true;ctx.globalAlpha=.94;
      ctx.drawImage(im,kind*sw,0,sw,im.naturalHeight*.94,x-w/2,551-h,w,h);ctx.restore();
    }
  }
  function drawGoal(){const x=WORLD.end+45;drawProp(0,x,557,170,240);glow(x,420,120,'#e6a56535');ctx.font='14px Georgia';ctx.textAlign='center';ctx.fillStyle='#dbc6a1';ctx.fillText('EL FARO DE LAS CENIZAS',x,300);}

  function render(){ctx.setTransform(canvas.width/VIEW.w,0,0,canvas.height/VIEW.h,0,0);ctx.imageSmoothingEnabled=false;ctx.globalAlpha=1;ctx.fillStyle='#080b12';ctx.fillRect(0,0,VIEW.w,VIEW.h);drawPixelBackdrop(time);
    ctx.save();ctx.translate(-cameraX+(shake>0?Math.sin(time*160)*shake*11:0),-cameraY+(shake>0?Math.cos(time*155)*shake*8:0));
    drawZoneDetails();
    for(const p of platforms)if(p.x+p.w>=cameraX-70&&p.x<=cameraX+VIEW.w+70)drawPlatform(p);
    carvedWorldDetails();
    // Contact shadows tie the feet to collision surfaces without covering the sprites.
    if(player.grounded)ellipse(player.x+14,player.y+player.h+1,22,3,'#06080b70');
    for(const e of enemies)if(!e.dead&&e.x>cameraX-50&&e.x<cameraX+VIEW.w+50)ellipse(e.x+15,550,21,3,'#06080b60');
    for(let i=0;i<CHECKPOINTS.length;i++)if(CHECKPOINTS[i].x>=cameraX-150&&CHECKPOINTS[i].x<=cameraX+VIEW.w+150)drawCheckpoint(CHECKPOINTS[i],i);
    for(let i=0;i<relics.length;i++)if(relics[i].x>=cameraX-100&&relics[i].x<=cameraX+VIEW.w+100)drawRelic(relics[i],i);
    if(WORLD.end>=cameraX-150&&WORLD.end<=cameraX+VIEW.w+150)drawGoal();
    drawBoss();
    for(const e of enemies)if(e.x>=cameraX-80&&e.x<=cameraX+VIEW.w+80)drawEnemyReaction(e);
    for(const a of afterimages)drawKnight(a.x,a.y,a.facing,a.life/.28*.19);
    if(player.hp<=0 || player.dodge>0 || entrance>0 || player.invuln<=0 || Math.floor(time*18)%2===0)drawKnight(player.x,player.y,player.facing,player.hurt>0?.65:1);
    drawCombatEffects();
    for(const b of bolts){glow(b.x,b.y,25,'#e09b7240');ellipse(b.x,b.y,7,4,'#e1aa82');ellipse(b.x,b.y,3,2,'#fff0c5');}
    for(const p of landBursts){ctx.globalAlpha=Math.min(1,p.life/.4);line(p.x,p.y,p.x-p.vx*.018,p.y-p.vy*.018,p.color,Math.max(1,p.r*.45))}ctx.globalAlpha=1;
    ctx.restore();
    // V0.3 atmospheric post-pass, a vignetted rose haze and drifting strips of fog.
    const z=zoneAt(player.x);
    const atmospheric=ctx.createLinearGradient(0,490,0,VIEW.h);
    atmospheric.addColorStop(0,'#4c3d4a00');atmospheric.addColorStop(1,z===2?'#46192247':'#2520325b');
    rect(0,490,VIEW.w,230,atmospheric);
    for(let i=0;i<(lowFX?0:4);i++){
      const xx=((time*(9+i*3)+i*253-cameraX*(.10+i*.015))%1900+1900)%1900-310;
      const yy=550+i*23+Math.sin(time*.45+i)*11;
      const gg=ctx.createRadialGradient(xx,yy,0,xx,yy,240+i*12);
      gg.addColorStop(0,i%2?'#bea3b019':'#a7a0b012');gg.addColorStop(1,'#00000000');
      rect(xx-285,yy-130,570,260,gg);
    }
    if(screenFlash>0){rect(0,0,VIEW.w,VIEW.h,`rgba(241,196,180,${Math.min(.18,screenFlash*.5)})`);}
    if(zoneTransition>0){const h=Math.sin(Math.PI*zoneTransition/1.2)*28;rect(0,0,VIEW.w,h,'#080b12cc');rect(0,VIEW.h-h,VIEW.w,h,'#080b12cc');}
    if(entrance>0||boss.mode==='intro'){rect(0,0,VIEW.w,34,'#050609df');rect(0,VIEW.h-34,VIEW.w,34,'#050609df');}
    // Designer border frame: unobtrusive, with small ornament marks.
    ctx.strokeStyle='#dec09e30';ctx.lineWidth=1;
    line(30,100,30,122,'#d4ba9660');line(30,100,49,100,'#d4ba9660');
    line(VIEW.w-30,100,VIEW.w-30,122,'#d4ba9660');line(VIEW.w-30,100,VIEW.w-49,100,'#d4ba9660');
  }
  let last=0, fpsUpdate=0, fpsCount=0;
  function frame(stamp){if(!last)last=stamp;const dt=Math.min((stamp-last)/1000,.033);last=stamp;update(dt);render();fpsUpdate+=dt;fpsCount++;if(fpsUpdate>=.6){bestFPS=Math.round(fpsCount/fpsUpdate);$('fps').textContent=bestFPS+' FPS';fpsCount=0;fpsUpdate=0;}requestAnimationFrame(frame)}
  // Small read-only regression probe: never used for gameplay decisions.
  Object.defineProperty(window,'__ashenDiagnostics',{value:()=>({state,x:player.x,y:player.y,hp:player.hp,checkpoint,relics:relicCount(),kills:player.kills,enemyHP:enemies.map(e=>e.hp),imagesLoaded:pixelAssetsReady,imagesExpected:spritesToLoad.length,artPass:'DEMO',muted,lowFX,elapsed,boss:{hp:boss.hp,maxHp:boss.maxHp,phase:boss.phase,mode:boss.mode,active:boss.active,dead:boss.dead},fps:bestFPS})});
  // The scene is deliberately rendered even while at the main menu.
  reset(false);refreshContinue();requestAnimationFrame(frame);
})();






