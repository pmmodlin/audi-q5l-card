// Keep native button activation for a tap, keyboard or assistive technology.
// A hold (or a cancelled drag) can still be followed by a browser click.
export function bindPress(button,tap,hold,drag,allowVerticalTouch){
 let down,timer,consume=false,dragging=false
 function clear(){
  clearTimeout(timer)
  down=null
  dragging=false
 }
 function cancel(){
  if(down)consume=true
  clear()
 }
 function moved(e){
  return Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>10
 }
 button.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0){cancel();return}
  clear()
  consume=false
  down=e
  // Keep the release on the original control if the layout moves under it.
  // Touch has implicit capture. Scrolling still sends pointercancel.
  if(e.isTrusted&&e.pointerType==='mouse')button.setPointerCapture(e.pointerId)
  timer=setTimeout(()=>{
   consume=true
   clear()
   if(button.isConnected&&!button.ownerDocument.hidden)hold()
  },500)
 })
 button.addEventListener('pointermove',e=>{
  // WebKit can also deliver hover updates while the pointer is captured.
  if(e.pointerType==='mouse'&&!(e.buttons&1))return
  if(down?.pointerId!==e.pointerId)return
  if(!dragging){
   if(!moved(e))return
   if(!drag)return cancel()
   // Some WebViews deliver a move before cancelling a native page scroll.
   if(e.pointerType==='touch'&&!allowVerticalTouch?.()&&
     Math.abs(e.clientY-down.clientY)>Math.abs(e.clientX-down.clientX))return cancel()
   clearTimeout(timer)
   consume=dragging=true
  }
  drag(e.clientX-down.clientX,e.clientY-down.clientY)
  down=e
 })
 button.addEventListener('pointerup',e=>{
  if(down?.pointerId!==e.pointerId)return
  if(moved(e))consume=true
  clear()
 })
 for(const name of ['pointercancel','pointerleave','lostpointercapture']){
  button.addEventListener(name,e=>{if(down?.pointerId===e.pointerId)cancel()})
 }
 button.addEventListener('contextmenu',e=>{if(down||consume)e.preventDefault()})
 button.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return
  consume=false
  if(e.shiftKey){
   e.preventDefault()
   if(!e.repeat)hold()
  }
 })
 button.addEventListener('click',e=>{
  if(consume){consume=false;e.preventDefault();e.stopPropagation();return}
  tap()
 })
 return cancel
}
