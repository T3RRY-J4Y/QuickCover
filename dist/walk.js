const faces=new Map();
const outfits=['#f9685b','#239ba3','#ffb733','#9458c6','#277bba','#dd427e','#51875e','#e17734'];
const denim=['#353153','#363c57','#234960','#472f4a','#395b70'];
const complexions=['#a34b26','#d98542','#99431f','#d7793a','#934123','#e19e60','#b95e2d','#d78b46','#8f431f','#b45727','#ae5428','#cf7336','#a4481c','#f2b889','#904322','#ba592b','#da813d','#d48747','#ad5126','#d37a40','#974728','#bc6129','#93451e','#cd7840'];
function faceFor(look){
  if(!faces.has(look)){
    const img=new Image();
    img.src='art/face-'+look+'.webp';
    faces.set(look,img);
  }
  return faces.get(look);
}
function drawWalker(canvas,look,phase,tuck=0){
  canvas.pose=[phase,tuck];
  const beer=canvas.carrying;
  const ctx=canvas.getContext('2d');
  const id='fmn'.indexOf(look[0])*8+Number(look[1]);
  const shirt=outfits[(id*3+Math.floor(id/8))%8],skin=complexions[id],pants=denim[id%5];
  const ink='#271834',cream='#fff3d6';
  const sway=Math.cos(phase),lift=Math.sin(phase),bob=3*Math.cos(phase*2);
  const lean=beer ? sway*.5 : sway;
  const waist=99+5*lean,shoulder=99+2*lean;
  const width=[34,31,37,32,39][id%5];
  ctx.setTransform(canvas.width/200,0,0,canvas.width/200,0,0);
  ctx.clearRect(0,0,200,460);
  ctx.lineCap='round';ctx.lineJoin='round';
  function stroke(points,size,color){
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(const p of points.slice(1))ctx.lineTo(...p);
    ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke();
  }
  function limb(points,size,color){
    stroke(points,size+5,ink);stroke(points,size,color);
  }
  function shape(path,color){
    const p=new Path2D(path);ctx.fillStyle=color;ctx.fill(p);ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.stroke(p);
  }
  // Keep the supporting shoe planted while the other foot swings forward.
  const ankleLift=side=>35*Math.max(0,-side*sway)+43*Math.max(0,-side*lift);
  const support=Math.min(ankleLift(-1),ankleLift(1));
  function leg(side){
    const z=side*sway,raised=Math.max(0,-side*lift);
    const hip=[waist+side*17,241+bob];
    const knee=[99+side*(19+6*raised),323-13*raised+4*z+bob];
    const foot=[99+side*(16+4*raised-2*z),426+support-ankleLift(side)];
    knee[0]+=side*14*tuck;
    knee[1]-=42*tuck;
    foot[0]+=side*11*tuck;
    foot[1]-=69*tuck;
    limb([hip,knee,foot],width-7,pants);
    stroke([[knee[0]-6,knee[1]+5],[foot[0]-6,foot[1]-8]],3,'#ffffff28');
    ctx.save();ctx.translate(...foot);ctx.scale(side*(1+.09*z),1+.09*z);
    ctx.rotate(.16*raised);
    shape('M-14 -8 Q-2 -12 10 -8 L19 1 Q32 5 29 17 Q17 22 -15 18 Z',cream);
    stroke([[-12,13],[24,13]],3,shirt);
    stroke([[4,-4],[1,2]],2,ink);stroke([[10,-1],[7,4]],2,ink);
    ctx.restore();
  }
  function arm(side){
    const forward=-side*sway;
    const top=[shoulder+side*(width-3),147+bob];
    const elbow=[shoulder+side*(width+17+5*forward),195+bob-7*forward];
    const hand=[shoulder+side*(width+9-15*forward),226+bob-26*forward-8*Math.max(0,forward)];
    if(beer && side===1){
      hand[0]=158+3*forward;
      hand[1]=192+bob-9*forward-12*tuck;
      elbow[1]+=10;
    }else{
      hand[0]+=side*14*tuck;
      hand[1]-=92*tuck;
      elbow[0]+=side*17*tuck;
      elbow[1]-=28*tuck;
    }
    limb([top,elbow,hand],18+forward*2,skin);
    limb([top,[(top[0]+elbow[0])*.5,(top[1]+elbow[1])*.5]],26,shirt);
    if(beer && side===1){
      ctx.save();ctx.translate(...hand);ctx.rotate(.19+.0475*forward);
      shape('M-7 -58 H7 V-35 Q16 -29 16 -19 V28 Q16 34 10 34 H-10 Q-16 34 -16 28 V-19 Q-16 -29 -7 -35 Z','#8e401c');
      shape('M-9 -62 H9 V-55 H-9 Z','#ffce4b');
      stroke([[-3,-51],[-3,-37],[-10,-26]],3,'#ffb44d');
      shape('M-16 -23 Q0 -27 16 -23 V17 Q0 22 -16 17 Z','#ffcf49');
      shape('M0 -21 L4 -15 L11 -14 L6 -9 L7 -2 L0 -6 L-7 -2 L-6 -9 L-11 -14 L-4 -15 Z','#ed6943');
      ctx.restore();
    }
    limb([hand,[hand[0]-side*2,hand[1]+5]],20+forward*2,skin);
    stroke([[hand[0]-side*5,hand[1]-3],[hand[0]-side*8,hand[1]]],2,'#622d3c');
  }
  const front=sway>0?1:-1;
  leg(-front);leg(front);arm(beer?-1:front);
  ctx.save();ctx.translate(waist,130+bob);ctx.rotate(.037*lean);
  shape('M-'+width+' 22 Q-'+width+' -2 0 -6 Q'+width+' -2 '+width+' 22 L'+(width+2)+' 116 Q0 125 -'+(width+2)+' 116 Z',shirt);
  stroke([[-width+3,110],[0,114],[width-3,110]],4,'#27183433');
  if(id%3===0){
    stroke([[-width+3,58],[width-3,58]],9,cream);
    stroke([[-width+3,70],[width-3,70]],3,cream);
  }else if(id%3===1){
    shape('M5 43 H26 V63 L16 68 L5 63 Z',cream);
  }else{
    stroke([[0,9],[0,115]],3,ink);stroke([[-20,10],[-14,31]],3,cream);stroke([[20,10],[14,31]],3,cream);
  }
  limb([[0,-14],[0,6]],24,skin);
  ctx.restore();arm(beer?1:-front);
  const face=faceFor(look);
  if(face.naturalWidth){
    ctx.save();ctx.translate(99+3*lean,77+bob);ctx.rotate(.045*lean);
    const w=124*face.naturalWidth/face.naturalHeight;
    ctx.drawImage(face,-w/2,-66,w,124);ctx.restore();
  }
}
function makeWalker(look,portrait=false){
  const canvas=document.createElement('canvas');
  canvas.width=portrait?560:320;canvas.height=portrait?632:736;
  const face=faceFor(look);
  drawWalker(canvas,look,.45);
  if(!face.complete)face.addEventListener('load',()=>drawWalker(canvas,look,...canvas.pose),{once:true});
  return canvas;
}
