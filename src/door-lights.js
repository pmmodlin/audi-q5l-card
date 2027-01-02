// Local coordinates measured on the door cards, in FL, RL, FR, RR order.
export const hinges=[-58,-56,58,56].map(angle=>angle*Math.PI/180)
const clamp=x=>Math.min(1,Math.max(0,x))
function ramp(x){
 const t=clamp(x)
 return t*t*(3-2*t)
}

// Two monochrome slides share a single texture. Both read from outside the car.
export function slides(T){
 const canvas=document.createElement('canvas')
 canvas.width=640;canvas.height=896
 const c=canvas.getContext('2d')
 c.fillStyle='#000';c.fillRect(0,0,640,896)
 c.fillStyle=c.strokeStyle='#fff'
 c.lineJoin=c.lineCap='round'
 function rings(x,y,r){
  c.lineWidth=r*.208
  for(let i=0;i<4;i++){
   c.beginPath();c.arc(x+i*r*1.54,y,r,0,Math.PI*2);c.stroke()
  }
 }
 rings(147,224,75)
 c.translate(88,515)
 rings(215,92,37)
 // Rear slide: a curved tail, a broad neck and four splayed feet.
 c.fill(new Path2D('M38 81 Q32 60 51 60 Q82 60 94 105 C133 131 147 189 200 209 C236 224 279 195 312 226 S364 276 401 212 C383 266 349 274 314 242 C278 205 232 247 175 225 Q129 211 81 119 Q45 115 38 81Z'))
 for(const [x,y,a,b,u,v,angle] of [
  [99,131,139,145,145,114,-.34],[95,135,80,170,56,143,-.94],
  [164,194,148,160,197,173,-.30],[182,219,165,271,195,271,2.88]
 ]){
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineTo(u,v);c.lineWidth=13;c.stroke()
  for(let k=-2;k<=2;k++){
   const t=angle+k*.62,tx=u+16*Math.sin(t),ty=v-16*Math.cos(t)
   c.beginPath();c.moveTo(u,v);c.lineTo(tx,ty);c.lineWidth=4;c.stroke()
   c.beginPath();c.arc(tx,ty,3.8,0,Math.PI*2);c.fill()
  }
 }
 const map=new T.CanvasTexture(canvas)
 map.anisotropy=4
 return map
}

// Apply the light in the existing road pass, including over puddles and tyre shadows.
// dx and dy are derivatives outside the conditional so angled views retain filtering.
export const roadLighting=`
uniform sampler2D doorSlides;
uniform vec4 doorBeams[4];
vec3 doorLight(vec2 ground,float day,float grain){
 vec2 dx=dFdx(ground),dy=dFdy(ground);
 vec3 light=vec3(0.);
 if(abs(ground.x)>.78 && abs(ground.x)<2. && abs(ground.y)<1.36){
  for(int i=0;i<4;i++){
   vec4 lamp=doorBeams[i];
   vec2 delta=ground-lamp.xy;
   if(lamp.w<=0. || dot(delta,delta)>.26)continue;
   float s=sin(lamp.z),c=cos(lamp.z);
   mat2 frame=mat2(-s,-c,-c,s);
   vec2 local=frame*delta;
   vec2 uv=local*vec2(1./.68,1./.952)+vec2(.5,i%2==0?.75:.25);
   vec2 edge=abs(local)/vec2(.338,.236);
   float mask=1.-smoothstep(.88,1.,max(edge.x,edge.y));
   float ink=textureGrad(doorSlides,uv,frame*dx/vec2(.68,.952),frame*dy/vec2(.68,.952)).r*mask;
   vec2 spot=local/vec2(.32,.23);
   float pool=exp(-2.*dot(spot,spot));
   light+=lamp.w*(vec3(.90,.96,1.)*ink*(1.12-.65*day)+vec3(.57,.72,1.)*pool*(.33-.25*day));
  }
 }
 return light*(.91+.24*grain);
}
`

// Aim past the lower trim in door coordinates so the footprint and the
// long axis of the slide turn together. The two sides face one another.
export function setBeam(buffer,i,door,source,angle){
 const j=i*4,side=i<2?1:-1
 const power=ramp(angle/.14)
 buffer[j+3]=0
 if(power===0)return 0
 source.x-=side*(i%2 ? .325 : .245)
 source.z-=i%2 ? .34 : .185
 door.localToWorld(source)
 buffer[j]=source.x
 buffer[j+1]=source.z
 buffer[j+2]=door.rotation.y+(side>0?Math.PI:0)
 // The sill masks the light when the door is almost closed.
 buffer[j+3]=power*ramp((Math.abs(buffer[j])-.91)/.18)
 return power
}

export function doorLamps(T,doors,glow,beams){
 const casing=new T.BoxGeometry(.031,.01,.067)
 const lens=new T.BoxGeometry(.024,.005,.057)
 const trim=new T.MeshStandardMaterial({color:0x50565c,roughness:.36,metalness:.45})
 const source=new T.Vector3()
 const fixtures=doors.map((door,i)=>{
  const rear=i%2,side=i<2?1:-1
  const housing=new T.Mesh(casing,trim)
  housing.position.set(side*(rear?-.11:-.142),rear?-.372:-.36,rear?-.37:-.55)
  housing.rotation.z=rear?0:-side*.18
  housing.rotation.x=rear ? .08 : 0
  door.add(housing)
  const glass=new T.Mesh(lens,new T.MeshStandardMaterial({color:0xafb9c3,emissive:0xe9f3ff,roughness:.24}))
  glass.position.y=-.006
  housing.add(glass)
  function halo(color,size){
   const spot=new T.Sprite(new T.SpriteMaterial({map:glow,color,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}))
   spot.scale.set(size,size,1);spot.renderOrder=4;door.add(spot)
   return spot
  }
  const white=halo(0xc9dfff,.115),red=halo(0xff0610,.155)
  white.position.copy(housing.position);white.position.y-=.014
  red.position.set(side*(rear?-.133:-.157),rear?-.107:-.178,rear?-.708:-.95)
  return {door,housing,glass,red,white}
 })
 return (angles,day)=>{
  for(let i=0;i<4;i++){
   const {door,housing,glass,red,white}=fixtures[i]
   door.rotation.y=hinges[i]*angles[i]
   const power=setBeam(beams,i,door,source.copy(housing.position),angles[i])
   housing.visible=red.visible=white.visible=power>0
   glass.material.emissiveIntensity=power*4
   red.material.opacity=power*(.98-.43*day)
   white.material.opacity=power*(.65-.38*day)
  }
 }
}
