// Only the foreground screen handles navigation. Keep the sound toggle available.
function controls(){
  if(settings.open)return [...settings.querySelectorAll('button')];
  const root=running?el('actors'):el('setup').hidden?el('overlay'):el('setup');
  const buttons=[...root.querySelectorAll('button:enabled')].filter(b=>!b.hidden);
  return [...buttons,el('settingsButton'),el('sound')];
}
function moveFocus(direction){
  const buttons=controls();
  const current=buttons.indexOf(document.activeElement);
  const next=current<0?0:(current+direction+buttons.length)%buttons.length;
  buttons[next].focus();
}
function backToPlayer(){
  if(settings.open){settings.close();return}
  if(!el('setup').hidden && !el('back').hidden)el('back').click();
}
document.addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.key==='Escape'){event.preventDefault();backToPlayer();return}
  if(!settings.open&&running&&event.key==='ArrowDown')return;
  if(['ArrowUp','ArrowLeft','ArrowRight','ArrowDown','Tab'].includes(event.key)){
    event.preventDefault();
    moveFocus(event.shiftKey||['ArrowUp','ArrowLeft'].includes(event.key)?-1:1);
  }
});
let previousButtons=[],heldTarget=null;
function pollController(){
  const device=Array.from(navigator.getGamepads()).find(Boolean);
  if(!device){previousButtons=[];heldTarget=null;return}
  const pressed=device.buttons.map(button=>button.pressed);
  pressed[12] ||= device.axes[1]<-.6;
  pressed[13] ||= device.axes[1]>.6;
  pressed[14] ||= device.axes[0]<-.6;
  pressed[15] ||= device.axes[0]>.6;
  const tapped=i=>pressed[i]&&!previousButtons[i];
  if(tapped(12)||tapped(14))moveFocus(-1);
  if(tapped(13)||tapped(15))moveFocus(1);
  if(tapped(1))backToPlayer();
  if(tapped(0)){
    const focused=document.activeElement;
    if(focused.classList.contains('ex')){
      heldTarget=focused;
      focused.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown'}));
    }else if(controls().includes(focused))focused.click();
  }
  if(!pressed[0]&&heldTarget){
    heldTarget.dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowDown'}));
    heldTarget=null;
  }
  previousButtons=pressed;
  requestAnimationFrame(pollController);
}
window.addEventListener('gamepadconnected',()=>{if(!previousButtons.length)pollController()});
