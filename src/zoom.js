// The crop is expressed in fractions of the unzoomed frame. Keep the point
// under the fingers fixed even if their midpoint also moves.
export function zoomFrame(view,factor,x,y,dx=0,dy=0){
 const prev=view||{scale:1,x:0,y:0}
 const scale=Math.min(4,Math.max(.7,prev.scale*factor))
 if(Math.abs(scale-1)<.00001)return null
 const limit=1-1/scale
 const offset=(old,pos,shift)=>limit<0?limit/2:Math.min(limit,Math.max(0,
  old+(pos-shift)/prev.scale-pos/scale))
 return {scale,x:offset(prev.x,x,dx),y:offset(prev.y,y,dy)}
}

export function bindZoom(button,zoom){
 const touches=new Map()
 let pair,gesture
 function measure(){
  if(touches.size!==2)return
  const [a,b]=touches.values()
  return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,
   span:Math.max(8,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
 }
 button.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch')return
  touches.set(e.pointerId,e)
  pair=measure()
 })
 button.addEventListener('pointermove',e=>{
  if(!touches.has(e.pointerId))return
  touches.set(e.pointerId,e)
  if(!pair)return
  const prev=pair
  pair=measure()
  zoom(pair.span/prev.span,pair.x,pair.y,pair.x-prev.x,pair.y-prev.y)
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture','pointerleave']){
  button.addEventListener(type,e=>{if(touches.delete(e.pointerId))pair=measure()})
 }
 button.addEventListener('touchmove',e=>{
  if(e.touches.length>1&&e.cancelable)e.preventDefault()
 },{passive:false})
 // Desktop WebKit reports trackpad pinch as a gesture instead of ctrl+wheel.
 button.addEventListener('gesturestart',e=>{
  e.preventDefault()
  gesture=e.scale||1
 })
 button.addEventListener('gesturechange',e=>{
  e.preventDefault()
  if(!pair&&gesture&&e.scale>0)zoom(e.scale/gesture,e.clientX,e.clientY)
  gesture=e.scale
 })
 button.addEventListener('gestureend',()=>{gesture=null})
 button.addEventListener('wheel',e=>{
  if(!e.deltaY||e.shiftKey)return
  e.preventDefault()
  if(pair||gesture)return
  const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?button.clientHeight:1)
  zoom(Math.exp(-Math.max(-.55,Math.min(.55,pixels*(e.ctrlKey ? .01 : .002)))),e.clientX,e.clientY)
 },{passive:false})
 button.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||!['+','=','-','0'].includes(e.key))return
  e.preventDefault()
  zoom(e.key==='0'?0:e.key==='-' ? .8 : 1.25)
 })
 return ()=>{touches.clear();pair=gesture=null}
}
