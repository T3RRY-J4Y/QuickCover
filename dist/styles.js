const settings=document.getElementById('settings');
const modeKey='quick-cover-style';
let realistic=false,windowEntry=31;
try{realistic=localStorage.getItem(modeKey)==='realistic'}catch{}
document.documentElement.classList.toggle('realistic',realistic);
function avatar(type){
  return realistic?'art/partner-'+type+'.webp':'art/face-'+type+'0.webp';
}
function partnerPortrait(look){
  if(!realistic)return makeWalker(look,true);
  const img=new Image();
  img.alt='Your partner';
  img.src=avatar(look[0]);
  return img;
}
const photoCache=new Map();
function photoURL(look){
  return 'art/'+(reducedMotion.matches?'ex-':'walk-')+look+'.webp';
}
function preloadLook(look){
  if(!realistic){faceFor(look);return}
  const url=photoURL(look);
  if(photoCache.has(url))return;
  const img=new Image();
  img.src=url;
  photoCache.set(url,img);
  if(photoCache.size>10)photoCache.delete(photoCache.keys().next().value);
}
// Hand positions, measured as percentages of the full-height sprite box.
const grips={
  f:[[82,54],[27,47],[13,54],[18,52],[80,51],[26,50],[21,53],[77,53]],
  m:[[58,40],[66,43],[86,53],[80,56],[75,51],[78,54],[78,54],[22,53]],
  n:[[66,39],[30,45],[22,52],[18,52],[20,52],[22,51],[78,52],[79,52]]
};
function actorArt(look,beer){
  if(!realistic){
    const art=makeWalker(look);
    art.carrying=beer;
    drawWalker(art,look,.45);
    return art;
  }
  const art=document.createElement('div');
  art.className='photoActor';
  art.carrying=beer;
  const img=new Image();
  img.alt='';img.draggable=false;
  img.src=photoURL(look);
  art.append(img);
  if(beer){
    const [x,y]=grips[look[0]][look[1]];
    const prop=document.createElement('i');
    prop.className='beerProp';
    prop.style.cssText='left:'+x+'%;top:'+y+'%;rotate:'+(x>50?12:-12)+'deg';
    art.append(prop);
  }
  return art;
}
const styleCards=[...settings.querySelectorAll('[data-style]')];
function selectStyle(card){
  for(const option of styleCards)option.setAttribute('aria-pressed',String(option===card));
}
for(const card of styleCards)card.onclick=()=>selectStyle(card);
document.getElementById('settingsButton').onclick=()=>{
  const current=styleCards[Number(realistic)];
  selectStyle(current);
  settings.showModal();
  current.focus();
};
document.getElementById('dismiss').onclick=()=>settings.close();
settings.onclose=()=>{
  lastFrame=performance.now();
  if(running && active.length)active[0].b.focus({preventScroll:true});
};
document.getElementById('applyStyle').onclick=()=>{
  const mode=settings.querySelector('[aria-pressed=true]').dataset.style;
  try{localStorage.setItem(modeKey,mode)}catch{
    document.getElementById('storageNote').textContent='Your choice lasts for this session.';
  }
  if(realistic!==(mode==='realistic')){
    realistic=mode==='realistic';
    document.documentElement.classList.toggle('realistic',realistic);
    document.querySelectorAll('#options img').forEach((img,i)=>img.src=avatar(types[i]));
    const portrait=document.querySelector('#overlay .partner');
    if(portrait){
      const replacement=partnerPortrait(partner);
      replacement.className='partner';
      replacement.setAttribute('aria-label','Your partner');
      portrait.replaceWith(replacement);
    }
    for(const actor of active){
      const next=actorArt(actor.b.dataset.look,actor.image.carrying);
      actor.image.replaceWith(next);
      actor.image=next;
      actor.lastStep=null;
    }
    for(let i=spawned;i<preloadIndex && i<arrivals.length;i++)preloadLook(arrivals[i].look);
  }
  settings.close();
};
new ResizeObserver(([entry])=>{
  const {width,height}=entry.contentRect;
  document.getElementById("game").classList.toggle("narrow",width<height*1.28);
  windowEntry=width/height>=1.28?42:31;
}).observe(document.getElementById('room'));
