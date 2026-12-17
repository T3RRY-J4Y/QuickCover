'use strict';
const el=id=>document.getElementById(id);
const types=['f','m','n'], colours=['#edb18c','#9fc0b8','#c4a2d5','#b0ffea'];
const pick=items=>items[Math.floor(Math.random()*items.length)];
let player='f', partner='m', pool=types, month=1, caught=0, missed=0, history=[], active=[], elapsed=0, spawned=0, lastFrame=0, arrivals=[], running=false, sound=true, audio, musicGain, masterGain;
let castRotation=[], previousLook=null;
function nextLook(){
  if(castRotation.length===0){
    castRotation=pool.flatMap(type=>[0,1,2,3,4,5,6,7].map(index=>type+index));
    for(let i=castRotation.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [castRotation[i],castRotation[j]]=[castRotation[j],castRotation[i]];
    }
    const first=castRotation.length-1;
    if(castRotation[first]===previousLook){
      [castRotation[0],castRotation[first]]=[castRotation[first],castRotation[0]];
    }
  }
  previousLook=castRotation.pop();
  return previousLook;
}
const format=n=>String(n).padStart(2,'0');
function tone(freq,length=.1){
  if(!sound || !audio)return;
  const oscillator=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime;
  oscillator.type='sine';oscillator.frequency.setValueAtTime(freq,t);
  gain.gain.setValueAtTime(.055,t);gain.gain.exponentialRampToValueAtTime(.001,t+length);
  oscillator.connect(gain);gain.connect(masterGain);oscillator.start();oscillator.stop(t+length);
}
function updateMix(){
  if(!audio)return;
  masterGain.gain.setTargetAtTime(sound?1:0,audio.currentTime,.008);
  musicGain.gain.setTargetAtTime(running ? .16 : .075,audio.currentTime,.12);
}
function enableAudio(){
  if(!sound||document.hidden)return;
  try{
    if(!audio){
      const ctx=new (window.AudioContext||window.webkitAudioContext)();
      const track=ctx.createBufferSource();
      track.buffer=arcadeTrack(ctx);
      track.loop=true;
      masterGain=ctx.createGain();
      musicGain=ctx.createGain();
      musicGain.gain.value=0;
      track.connect(musicGain);
      musicGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      audio=ctx;
      updateMix();
      track.start();
    }
    if(audio.state!=='running')audio.resume().catch(()=>{});
  }catch{ /* Gameplay stays available without Web Audio. */ }
}
el('sound').onclick=()=>{
  sound=!sound;
  el('sound').innerHTML='<span>♪</span> Sound '+(sound?'on':'off');
  el('sound').setAttribute('aria-label',sound?'Mute music and sound effects':'Enable music and sound effects');
  enableAudio();updateMix();tone(550);
};
document.addEventListener('visibilitychange',()=>{
  if(!audio)return;
  if(document.hidden)audio.suspend().catch(()=>{});
  else enableAudio();
});
function choices(second=false){
  el('setup').hidden=false;el('game').hidden=true;
  el('setup').classList.toggle('second',second);el('step').textContent='QUESTION '+(second?'02':'01')+' / 02';
  el('prompt').textContent=second?'My partner in this game will be…':'I want to play as a…';
  el('options').replaceChildren();el('back').hidden=!second;
  const labels=['Female','Male','Non-binary'];
  if(second)labels.push('Everyone');
  labels.forEach((label,i)=>{
    const b=document.createElement('button');b.className='choice';b.setAttribute('aria-label',label);
    b.innerHTML='<span class="thumb" style="--t:'+colours[i]+'">'+(types[i]?'<img alt="" src="'+avatar(types[i])+'">':'♥')+'</span>'+label+'<i class="ring"></i>';
    b.onclick=()=>{enableAudio();tone(430);if(!second){player=types[i];choices(true)}else{pool=types[i]?[types[i]]:types;partner=pick(pool)+pick([0,1,2,3,4,5,6,7]);intro()}};
    el('options').append(b);
  });
  el('options').firstElementChild.focus({preventScroll:true});
}
el('back').onclick=()=>{
  choices();
  el('options').children[types.indexOf(player)].focus({preventScroll:true});
};
function panel(label,title,copy,action,fn,portrait=false){
  el('overlay').innerHTML=
  '<section class="panel"><div class="eyebrow">'+label+'</div><h2>'+title+'</h2>'+copy+'<button class="primary">'+action+'</button></section>';
  if(portrait){
    const face=partnerPortrait(partner);
    face.className='partner';
    face.setAttribute('aria-label','Your partner');
    el('overlay').prepend(face);
  }
  const b=el('overlay').querySelector('button');b.onclick=()=>{tone(450);fn()};b.focus({preventScroll:true});
}
function intro(){
  castRotation=[];previousLook=null;
  el('game').classList.remove('clinic');month=1;history=[];el('game').hidden=false;el('setup').hidden=true;el('feet').src='art/socks.svg';
  panel('YOUR PARTNER','“I want us to use a condom.”','<p>Let’s keep our exes’ STIs out of bed.</p>','OK!',instructions,true);
}
function instructions(){
  panel('HOW TO PLAY','Catch your exes','<img class="demo" src="art/latex.webp" alt="A translucent condom with a rolled rim"><p>Watch the door and window. Pull down on an ex and release before they reach the bed.</p><p><strong>Beer bottle? Swipe twice.</strong> First remove the bottle, then catch the ex.</p><p class="keytip">That’s a game rule. In real life, use only one condom at a time.</p><p class="keytip">Keyboard: focus an ex, then press ↓ and release.</p>','Open the door',start);
}
const ROUND_MS=30000;
function stats(){
  const vals=[month,format(Math.ceil((ROUND_MS-elapsed)/1000))+'s',caught,missed];
  el('hud').querySelectorAll('b').forEach((n,i)=>{if(n.textContent!==String(vals[i]))n.textContent=vals[i]});
}
// Leave room for the last wave to finish, including a bottle pause.
const rounds = [
  {waves:8, group:2, fastest:2050, variation:900, stagger:495, swerve:4},
  {waves:8, group:3, fastest:1650, variation:750, stagger:355, swerve:7},
  {waves:8, group:4, fastest:1900, variation:700, stagger:420, swerve:6}
];
function planArrivals(round){
  const times=[];
  const four=round.group===4;
  // Randomise which waves use the window while keeping most arrivals at the door.
  const windowWaves=new Set();
  const count=2+Math.floor(Math.random()*3);
  const candidates=Array.from({length:round.waves},(_,i)=>i);
  while(windowWaves.size<count){
    const index=Math.floor(Math.random()*candidates.length);
    windowWaves.add(candidates.splice(index,1)[0]);
  }
  for(let wave=0;wave<round.waves;wave++){
    const start=450+wave*(four?3350:3450)+Math.random()*480;
    const direction=Math.random()<.5?-1:1;
    const windowIndex=windowWaves.has(wave)?(direction>0?round.group-1:0):-1;
    const bottleIndex=wave===0?0:Math.random()<.2*round.group?Math.floor(Math.random()*round.group):-1;
    for(let i=0;i<round.group;i++){
      const lane=direction*((i+.5)/round.group-.5)*(four?96:70);
      const beer=i===bottleIndex;
      const scheduled=start+i*round.stagger+Math.random()*160;
      const time=beer && i>0 ? scheduled-.2*(scheduled-times[times.length-1].time) : scheduled;
      times.push({time,lane,hop:i===windowIndex,beer});
    }
  }
  return times;
}
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let preloadIndex=0;
function prepareWalkers(){
  while(preloadIndex<arrivals.length && arrivals[preloadIndex].time<elapsed+4500){
    const arrival=arrivals[preloadIndex++];
    arrival.look=nextLook();
    preloadLook(arrival.look);
    arrival.animated=!reducedMotion.matches;

  }
}
function walk(actor,age,tuck){
  if(realistic||!actor.animated)return;
  const step=Math.floor(age*36/actor.cycle+actor.startFrame)%36;
  if(step===actor.lastStep && !tuck && !actor.image.pose[1])return;
  actor.lastStep=step;
  drawWalker(actor.image,actor.b.dataset.look,step*Math.PI/18,tuck);
}
function start(){
  caught=missed=elapsed=spawned=0;active=[];lastFrame=performance.now();running=true;enableAudio();updateMix();arrivals=planArrivals(rounds[month-1]);
  preloadIndex=0;
  prepareWalkers();
  el('overlay').replaceChildren();el('actors').replaceChildren();el('hud').hidden=false;
  el('hud').innerHTML=['MONTH','TIME','CAUGHT','IN BED'].map(v=>'<div class="stat"><small>'+v+'</small><b></b></div>').join('');
  stats();requestAnimationFrame(frame);
}
const lines=['We were on holiday','Wonderful one-night stand','Remember me?','It’s been a while!'];
function spawn(arrival){
  const round=rounds[month-1];
  const b=document.createElement('button');
  const {look,animated,beer,hop}=arrival;
  const image=actorArt(look,beer);
  b.dataset.look=look;
  b.className='ex';
  b.setAttribute('aria-label',beer?'Ex with beer bottle, two swipes':'Ex');
  b.append(image);
  b.insertAdjacentHTML('beforeend','<i class="cover"></i>');
  if(round.group===4)b.classList.add("quartet");
  if(beer)b.insertAdjacentHTML('beforeend','<strong class="count">×2</strong>');
  else if(!hop&&Math.random()<.3){const say=document.createElement('span');say.textContent=pick(lines);b.append(say)}
  const a={b,hop,paused:0,freezeUntil:0,born:arrival.time,travel:(hop?320:0)+(beer?350:0)+round.fastest+Math.random()*round.variation,
    dx:arrival.lane+(Math.random()-.5)*6,wave:Math.random()*Math.PI*2,
    swerve:beer ? round.swerve*.5 : round.swerve,entry:arrival.lane*.105,id:null,down:0,distance:0,done:false};
  a.image=image;
  a.animated=animated;
  a.cycle=490+.18*a.travel;
  a.startFrame=pick([0,18]);
  const need=()=>Math.max(34,Math.min(92,b.offsetHeight*.34));
  function engage(y,id){if(settings.open||a.done||a.id!==null)return false;a.id=id;a.down=y;a.distance=need();b.classList.add('pulling');return true}
  function release(ok){
    if(a.id===null)return;a.id=null;b.classList.remove('pulling');b.style.removeProperty('--roll');
    if(settings.open||!ok||a.done||!running)return;
    if(a.image.carrying){
      a.image.carrying=false;
      if(realistic)a.image.querySelector(".beerProp").remove();
      else drawWalker(a.image,look,...a.image.pose);
      a.paused=420;a.freezeUntil=elapsed+a.paused;
      b.setAttribute('aria-label','Bottle gone, one more swipe');
      b.querySelector('.count').textContent='×1';
      b.classList.add('disarmed');setTimeout(()=>b.classList.remove('disarmed'),260);
      tone(980,.12);
      return;
    }
    a.done=true;caught++;b.disabled=true;b.classList.add('caught');b.style.setProperty('--roll','94%');tone(720,.16);stats();
    setTimeout(()=>b.remove(),450);
  }
  b.onpointerdown=e=>{if(e.button===0&&engage(e.clientY,e.pointerId)){b.setPointerCapture(e.pointerId);e.preventDefault()}};
  b.onpointermove=e=>{if(e.pointerId===a.id)b.style.setProperty('--roll',Math.min(94,10+84*Math.max(0,e.clientY-a.down)/a.distance)+'%')};
  b.onpointerup=e=>{if(e.pointerId===a.id)release(e.clientY-a.down>=a.distance)};
  b.onpointercancel=b.onlostpointercapture=e=>{if(e.pointerId===a.id)release(false)};
  b.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();if(engage(0,'key'))b.style.setProperty('--roll','94%')}};
  b.onkeyup=e=>{if(e.key==='ArrowDown'&&a.id==='key'){e.preventDefault();release(true)}};
  b.onblur=()=>{if(a.id==='key')release(false)};
  active.push(a);el('actors').append(b);
  if(document.activeElement===document.body)b.focus({preventScroll:true});
}
function frame(now){
  if(!running)return;
  if(settings.open){lastFrame=now;requestAnimationFrame(frame);return}
  const previousSecond=Math.ceil((ROUND_MS-elapsed)/1000);
  const dt=document.hidden?0:Math.max(0,now-lastFrame);lastFrame=now;elapsed=Math.min(ROUND_MS,elapsed+dt);
  prepareWalkers();
  while(spawned<arrivals.length && elapsed>=arrivals[spawned].time){
    spawn(arrivals[spawned++]);
  }
  for(const a of active){
    if(a.done)continue;
    const age=elapsed-a.born-a.paused+Math.max(0,a.freezeUntil-elapsed);
    const jump=a.hop?560:0;
    const t=Math.max(0,Math.min(1,(age-jump)/(a.travel-jump)));
    if(t===1){
      a.done=true;
      a.id=null;
      a.b.remove();
      missed++;
      stats();
      tone(150,.13);
      continue;
    }
    const four=month===3;
    // Step through the open doorway, then fan out into the swipe lanes.
    const emerge=Math.min(1,age/360);
    const spread=emerge*emerge*(3-2*emerge);
    const landing=14;
    // Clear the jamb before moving sideways. The window arc also ends on the rug.
    const fan=Math.min(1,Math.max(0,(age-240)/510));
    const lateral=fan*fan*(3-2*fan);
    const entry=a.hop?landing:a.entry*.4+(.57*a.dx-a.entry*.4)*lateral;
    const flight=jump?Math.min(1,age/jump):1;
    const arc=a.animated?Math.sin(Math.PI*flight):0;
    walk(a,age,arc);
    a.b.classList.toggle('airborne',flight<1);
    const depth=.58*t+.42*t*t;
    const dodge=Math.sin(t*8+a.wave)*Math.sin(t*Math.PI)*a.swerve*lateral;
    const left=50+entry*(1-depth)+a.dx*depth+dodge+((realistic?windowEntry:31)-landing)*(1-flight);
    const rise=a.hop?1-flight:1-spread;
    // The floor ends at the duvet. Keep the full catch duration on that floor.
    const floor=realistic?74:75;
    const bedside=realistic?85:87;
    const feetY=floor+(bedside-floor)*depth-(floor-(a.hop?55:68))*rise-5*arc;
    const height=Math.min(feetY-16,55+15*depth-(a.hop?16:3)*rise);
    const widthLimit=74+20*depth-(a.hop?11:4)*rise;
    const edge=four?'min('+height*.2+'cqh, '+widthLimit*.2+'cqw)':height*.2+'cqh';
    a.b.style.left='clamp('+edge+', '+left+'%, calc(100% - '+edge+'))';
    // Fade in each arrival and reveal the jumper above the sill.
    const reveal=Math.min(1,age/125);
    a.b.style.opacity=reveal<1?String(reveal):'';
    a.b.style.clipPath=a.hop&&reveal<1?'inset(0 0 '+(1-reveal)*73+'% 0)':'';
    a.b.style.top=feetY+'%';
    a.b.style.height=four?'min('+height+'%, '+widthLimit+'cqw)':height+'%';
    a.b.style.zIndex=Math.round(10+90*t);
  }
  active=active.filter(a=>!a.done);
  if(active.length && document.activeElement===document.body)active[0].b.focus({preventScroll:true});
  if(previousSecond!==Math.ceil((ROUND_MS-elapsed)/1000))stats();
  if(elapsed>=ROUND_MS)end();else requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{lastFrame=performance.now()});
function end(){
  missed+=active.filter(a=>!a.done).length;
  running=false;updateMix();arrivals=[];active=[];el('actors').replaceChildren();el('hud').hidden=true;history.push({caught,missed});
  const score='<p class="scoreline"><span>'+caught+' caught</span><span>'+missed+' in bed</span></p>';
  panel('END OF MONTH '+month,missed?'Some exes got through.':'You caught every ex!',score+'<p>'+ (missed?'Condoms work best when used correctly every time.':'You kept every ex out of bed this month.')+'</p>',month<3?'Take the mini quiz':'Continue',()=>{if(month<3){showQuiz(0)}else panel('YOUR PARTNER','“Let’s get tested together.”','<p>We’ve used condoms for three months. Let’s talk to a doctor before deciding what comes next.</p>','Go to the doctor',results,true)});
}
const quizzes = [
  [
    {
      question: 'The condom packet is past its expiry date. What do you do?',
      options: ['Use it if the packet is sealed', 'Get a new, unexpired condom', 'Use two expired condoms together'],
      answer: 1,
      feedback: 'Check the expiry date before opening the packet. Replace an expired condom with a fresh one.'
    },
    {
      question: 'What should you do with the tip before rolling a condom down?',
      options: ['Pinch the air out', 'Fill it with air', 'Pull it completely flat'],
      answer: 0,
      feedback: 'Gently pinch the tip as you roll the condom down. This keeps air out and leaves space for semen.'
    }
  ],
  [
    {
      question: 'Which lubricant is suitable for a latex condom?',
      options: ['Body lotion', 'Baby oil', 'Water-based lubricant'],
      answer: 2,
      feedback: 'Choose a water-based or silicone-based lubricant. Oils can weaken latex and make it more likely to tear.'
    },
    {
      question: 'A condom breaks during sex. What should happen before continuing?',
      options: ['Carry on with the same condom', 'Stop and replace the broken condom', 'Put another condom over it'],
      answer: 1,
      feedback: 'Stop, withdraw and remove the broken condom. Put on a new one before continuing.'
    }
  ]
];
function showQuiz(index){
  const questions=quizzes[month-1];
  const item=questions[index];
  const label='MINI QUIZ · '+(index+1)+' OF '+questions.length;
  const overlay=el('overlay');
  overlay.innerHTML='<section class="panel"><div class="eyebrow">'+label+'</div><h2 tabindex="-1">'+item.question+'</h2><div class="quiz-options"></div></section>';
  const options=overlay.querySelector('.quiz-options');
  item.options.forEach((option,choice)=>{
    const button=document.createElement('button');
    button.textContent=option;
    button.onclick=()=>{
      const correct=choice===item.answer;
      const last=index+1===questions.length;
      tone(correct?600:330);
      panel(label,correct?'That’s right.':'The answer is “'+item.options[item.answer]+'”.',
        '<p>'+item.feedback+'</p>',last?'Start month '+(month+1):'Next question',()=>{
          if(last){month++;start()}else{showQuiz(index+1)}
        });
    };
    options.append(button);
  });
  options.firstElementChild.focus({preventScroll:true});
}
function results(){
  const total=history.reduce((sum,r)=>sum+r.missed,0);
  el('game').classList.add('clinic');
  const summary='<div class="scores">'+history.map((r,i)=>'<div>Month '+(i+1)+'<b>'+r.missed+' missed</b></div>').join('')+'</div>';
  const story=total?'In this game, '+total+' ex'+(total===1?' made':'es made')+' it into bed, and one partner tested positive for an STI. The doctor talks you through treatment and follow-up testing.':'You kept every ex out of bed. In this game, both partners tested negative. You talk with the doctor about your next steps.';
  panel('THE DOCTOR READS YOUR SCORE','Your three months',summary+'<p>'+story+'</p>',total?'Start treatment game':'Play again',total?careGame:()=>choices());
}
choices();

const careCards=[
  ['Treatment','What treatment do I need, and how should I take it?','<path fill="#f86f72" d="M8 24 24 8a9 9 0 0 1 13 13L21 37A9 9 0 0 1 8 24Z"/><path fill="#fff1ce" d="M8 24 16 16 29 29 21 37A9 9 0 0 1 8 24Z"/>'],
  ['Partners','Which partners should I tell, and can the clinic help?','<path fill="#58d2ba" d="M15 15h26v19h-4v7l-9-7H15Z"/><path fill="#b0ffea" d="M4 5h28v20H17l-9 7v-7H4Z"/><path d="M11 13h14M11 18h8"/>'],
  ['Follow-up','When should I come back for a check-up or another test?','<rect fill="#fff3d8" x="4" y="9" width="37" height="31" rx="5"/><path fill="#ed7273" d="M4 18V9h37v9Z"/><path d="M13 5v8m19-8v8M15 28l5 5 10-10"/>']
];
function careGame(){
  const deck=[0,1,2,0,1,2];
  for(let i=5;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  const overlay=el('overlay');
  overlay.innerHTML='<section class="panel care"><div class="eyebrow">CLINIC · TREATMENT GAME</div><h2>Pair up your care</h2><p>Flip two cards at a time. Find all three pairs to build your clinic checklist.</p><div class="meter"></div><div class="deck"></div><p class="hint" role="status">Each match unlocks a question to ask at the clinic.</p><button class="primary" hidden>See my checklist</button></section>';
  const grid=overlay.querySelector('.deck'),hint=overlay.querySelector('.hint'),next=overlay.querySelector('.primary');
  let first=null,busy=false,matches=0,turns=0;
  function meter(){overlay.querySelector('.meter').textContent=matches+' / 3 PAIRS   ·   '+turns+(turns===1?' TURN':' TURNS')}
  meter();
  const cards=deck.map((id,i)=>{
    const [name,question,icon]=careCards[id];
    const b=document.createElement('button');
    b.innerHTML='<span>?</span><div><svg aria-hidden="true" viewBox="0 0 46 46" stroke="#291739" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" fill="none">'+icon+'</svg>'+name+'</div>';
    function hide(){b.classList.remove('up');b.setAttribute('aria-label','Hidden card '+(i+1))}
    hide();
    b.onclick=()=>{
      if(busy||b.disabled||first?.b===b)return;
      b.classList.add('up');b.setAttribute('aria-label',name+' card '+(i+1));
      if(!first){tone(420);first={b,id,hide};return}
      const other=first;first=null;turns++;
      if(other.id===id){
        matches++;tone(700,.22);
        b.disabled=other.b.disabled=true;
        hint.textContent='Ask the clinic “'+question+'”';
        if(matches===3){next.hidden=false;next.focus()}
        else cards.find(card=>!card.disabled).focus({preventScroll:true});
      }else{
        busy=true;tone(235);
        hint.textContent='Different cards. Remember their places and try again.';
        setTimeout(()=>{hide();other.hide();busy=false},950);
      }
      meter();
    };
    grid.append(b);return b;
  });
  next.onclick=()=>panel('3 PAIRS · '+turns+' TURNS','Your clinic checklist',
    '<ul class="checklist">'+careCards.map(([label,question])=>'<li><strong>'+label+'</strong><br>'+question+'</li>').join('')+'</ul><p class="keytip">Completing the game doesn’t treat an STI. Follow your clinician’s care plan.</p>','Play again',()=>choices());
  cards[0].focus({preventScroll:true});
}
