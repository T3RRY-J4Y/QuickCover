// 16 bars at 128 BPM. Render once so the loop needs no timers during gameplay.
function composeArcade(){
  const rate=24000, step=rate*30/256, tau=Math.PI*2;
  const out=new Float32Array(rate*30);
  let seed=42;
  function note(at,length,key,voice,volume){
    const start=Math.round(at*step), n=Math.round(length*step);
    const hz=440*Math.pow(2,(key-69)/12);
    let low=0;
    for(let i=0;i<n;i++){
      const t=i/rate, p=t*hz*tau;
      const envelope=Math.min(1,i/85,(n-i)/310);
      let sample;
      if(voice==='kick'){
        sample=Math.sin(tau*(53*t+2.5*(1-Math.exp(-55*t))))*Math.exp(-17*t);
      }else if(voice==='hat'||voice==='snare'){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const noise=seed/2147483648-1;
        low+=.45*(noise-low);
        sample=voice==='hat'?(noise-low)*Math.exp(-48*t):
          (noise+.55*Math.sin(p)*Math.exp(-20*t))*Math.exp(-21*t);
      }else if(voice==='bass'){
        sample=(Math.sin(p)+.42*Math.sin(2*p)+.15*Math.sin(3*p))*Math.exp(-3*t);
      }else if(voice==='keys'){
        sample=(Math.sin(p)+.33*Math.sin(2.004*p))*Math.exp(-10*t);
      }else{
        // Rounded square wave with a plucky attack.
        sample=(Math.sin(p)+.3*Math.sin(3*p)+.16*Math.sin(5*p)+.08*Math.sin(7*p))*Math.exp(-5*t);
      }
      out[(start+i)%out.length]+=volume*sample*envelope;
    }
  }
  const chords=[
    [38,53,57,60,64], [34,53,57,62,65],
    [41,53,57,60,64], [36,52,55,60,62]
  ];
  const hooks=[
    [69,72,74,77,76,74,72], [69,65,69,72,74,72,69],
    [72,76,77,81,79,77,76], [74,72,67,64,67,72,76],
    [77,76,74,69,72,74,77], [77,74,72,69,65,69,72],
    [69,72,77,76,72,69,67], [67,72,74,76,74,72,69]
  ];
  for(let bar=0;bar<16;bar++){
    const base=bar*16, [root,...chord]=chords[bar%4];
    const hook=hooks[bar%8];
    for(const pos of [0,4,8,12])note(base+pos,2,0,'kick',.34);
    for(const pos of [4,12])note(base+pos,1.6,54,'snare',.15);
    for(let pos=0;pos<16;pos+=2)note(base+pos,.72,0,'hat',pos%4?.115:.045);
    if(bar%4===3)for(const pos of [13,14,15])note(base+pos,.8,54,'snare',.06+(pos-13)*.03);
    for(const [pos,pitch] of [[0,0],[3,12],[6,7],[8,0],[10,12],[14,7]]){
      note(base+pos,1.72,root+pitch,'bass',.225);
    }
    for(const pos of [2,6,10,14])for(const key of chord)note(base+pos,1.5,key,'keys',.057);
    const rhythm=bar%2?[0,2,3,6,8,11,14]:[0,3,4,6,9,10,12];
    rhythm.forEach((pos,i)=>{
      if(bar>=8 && bar<10 && i%2)return;
      const len=Math.min(2.6,(rhythm[i+1]??16)-pos-.18);
      note(base+pos,len,hook[i],'lead',.157);
      note(base+pos+3,len,hook[i],'keys',.046);
    });
    if(bar>=8)for(let i=0;i<8;i++)note(base+i*2+1,.83,chord[i%4]+12,'keys',.067);
  }
  return {out,rate};
}

// Prepare the samples while the player is reading the menu.
let arcadeSamples;
function arcadeTrack(ctx){
  const {out,rate}=arcadeSamples??composeArcade();
  const buffer=ctx.createBuffer(1,out.length,rate);
  buffer.getChannelData(0).set(out);
  arcadeSamples=null;
  return buffer;
}
window.addEventListener('load',()=>{
  const prepare=()=>{if(arcadeSamples===undefined)arcadeSamples=composeArcade()};
  if(window.requestIdleCallback)window.requestIdleCallback(prepare);
  else setTimeout(prepare,50);
},{once:true});
