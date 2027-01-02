import {modelDigest,modelSize,unpackModel} from './model.js'
import {aluminium} from './aluminium.js'
import {interiorLights} from './interior-lights.js'
import {bindZoom,zoomFrame} from './zoom.js'
import {doorLamps, slides, roadLighting} from './door-lights.js'
import { rearLights } from './oled.js'
import { bindPress } from './press.js'
import { cameras, resolveConfig, mappedStates, configureClimate, defaultConfig, diagnostics } from './config.js'
import mini from './mini.webp'
import './map.js'
import './journal.js'
import './editor.js'
import './diagnostics.js'

// Audi Q5L FY • Ddiaz Design / Racing Master, GM25 • adapted rig and materials CC BY-NC-SA 4.0
const {min,max,sin,cos,PI}=Math, rad=PI/180
const fixedAzimuth={9:0,10:180,11:90,12:-90}
const testCameras=[...cameras,[6,'Мотор'],[7,'Багажник'],[8,'Колесо']]
// Camera eye in metres, then heading and pitch in degrees and horizontal half-FOV tangent.
const seats={
 5:[0,1.30,-.165,0,-21.06,1.2],
 13:[.365,1.28,.025,-9,-17,1.08],
 14:[-.365,1.28,.025,12,-16,1.08],
 15:[0,1.31,-1.055,0,-13,1.23]
}
function exteriorAngles(mode,top,rear,side){
 if(mode in fixedAzimuth)return [fixedAzimuth[mode],5]
 return [(37.5+102.5*rear)*(1-top)+90*top,(3.28+1.24*rear+3*side)*(1-top)+90*top]
}
// Cache a single verified, unpacked GLB. The expected digest is also the
// revision check. The fixed, private key bounds storage across updates.
let pending,spare
const url=name=>new URL(name,import.meta.url).href
const vendor=url('q5l-fy6-three.js?v=2')
async function getModel(){
 const key=url('q5l-device.glb')
 async function valid(data){
  if(data.byteLength!==modelSize)return false
  if(!globalThis.crypto?.subtle)return !cache
  const sha=await crypto.subtle.digest('SHA-256',data)
  return btoa(String.fromCharCode(...new Uint8Array(sha)))===modelDigest
 }
 let cache
 try{
  if(globalThis.crypto?.subtle)cache=await caches.open('audi-q5l-model')
  const hit=await cache?.match(key)
  if(hit){
   const data=await hit.arrayBuffer()
   if(await valid(data))return data
   await cache.delete(key)
  }
 }catch{}
 const options={cache:'force-cache'}
 async function save(data){
  if(!await valid(data))throw Error('Повреждён файл 3D-модели')
  // Parsing can overlap the disk write. A quota error must not block WebGL.
  try{cache?.put(key,new Response(data)).catch(()=>{})}catch{}
  return data
 }
 const r=await fetch(url('q5l-s21.bin'),options)
 if(!r.ok)throw Error('Модель · HTTP '+r.status)
 const data=typeof DecompressionStream!=='undefined'
   ?await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
   :(await import(vendor)).gunzipSync(new Uint8Array(await r.arrayBuffer())).buffer
 return save(unpackModel(data))
}
async function engine(canvas,signal,initialLighting){
 const lib=import(vendor)
 // A detached card must not cancel a shared download for another view.
 const bytes=pending??=getModel().finally(()=>pending=null)

 // Fetch the road texture while the rendering module is still in flight.
 const road=new Image()
 road.crossOrigin='anonymous'
 road.src=url('q5l-v6-asphalt.jpg')
 const [T,{scene:car}]=await Promise.all([lib,
  Promise.all([lib,bytes]).then(([t,bytes])=>{signal.throwIfAborted();return new t.GLTFLoader().parseAsync(bytes,'')}),
  road.decode()])
 const asphalt=new T.Texture(road);asphalt.needsUpdate=true
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(18,1.64,.018,138)
 scene.add(car)
 let renderer,env,releaseFx
 function release(root){
  const done=new Set()
  const drop=o=>{if(o&&!done.has(o)){done.add(o);o.dispose?.()}}
  root.traverse(o=>{drop(o.geometry);if(o.material){
   for(let tex of Object.values(o.material))if(tex?.isTexture){tex.image?.close?.();drop(tex)}
   drop(o.material)
  }})
 }
 function dispose(){scene.traverse(o=>o.shadow?.dispose());release(scene);releaseFx?.();env?.dispose();renderer?.dispose()}
 try{
 signal.throwIfAborted()
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'default'})
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.09
 // Clean Asphalt (Poly Haven, CC0) supplies small-scale surface grain only.

 asphalt.colorSpace=T.SRGBColorSpace
 const loadHeight=.014
 const climate={winter:{value:0},qSeason:{value:0},qTravel:{value:0},qLight:{value:1},qAmber:{value:0},qClock:{value:0},qDolly:{value:0},qDrift:{value:0},qDrive:{value:0},qSnow:{value:0}}
 function uniforms(s){Object.assign(s.uniforms,climate)}
 const noise=`
 float qHash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
 }
 float qN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(qHash(i),qHash(i+vec2(1,0)),f.x),mix(qHash(i+vec2(0,1)),qHash(i+1.),f.x),f.y);}
 `
 const air=`
 vec3 qAir(){
  vec3 color=qSeason<.5?vec3(.62,.752,.89):qSeason<1.5?vec3(.67,.815,.9):qSeason<2.5?vec3(.78,.854,.912):vec3(.59,.58,.555);
  return mix(vec3(.012,.026,.067),color,qLight)+qAmber*vec3(.46,.129,.023);
 }
 `
 const distant=` // Project every feature onto the same vertical section at the far bank.
 // The bank is fixed in world coordinates, only the water ripples over time.
 vec3 shoreHills(vec3 dir,vec3 base,float travel){
   float t=(88.+cameraPosition.x)/max(.21,-dir.x);
   float h=cameraPosition.y-${loadHeight}+t*dir.y;
   if(h < -2.5 || h > 34.)return base;
   float x=cameraPosition.z+dir.z*t+travel;
   float mass=qN(vec2(x*.033,2.1));
   float ridge=7.+7.5*qN(vec2(x*.014,7.))+1.9*mass;
   float bank=.32+.29*mass+.25*qN(vec2(.27*x,3.8));
   float needles=qN(vec2(x*1.52,2.6));
   float crown=2.7+3.1*mass+1.9*qN(vec2(x*.17,1.))+.97*needles+.43*qN(vec2(x*4.9,.2));
   vec3 tint=mix(vec3(.03,.065,.132),vec3(.95,1.,1.),qLight)+qAmber*vec3(.45,.12,0.);
   vec3 hills=mix(base,vec3(.183,.344,.386)*tint,1.-smoothstep(ridge-.52,ridge+.42,h));
   float detail=.45*needles+.36*qN(vec2(x*.54,h*.18))+.19*qN(vec2(x*2.,h*1.9));
   vec3 leaf=mix(vec3(.018,.075,.062),vec3(.13,.25,.128),detail);
   leaf*=.7+.44*smoothstep(.35,crown,h);
   vec3 woods=mix(hills,leaf*tint,1.-smoothstep(crown-.32,crown+.23,h));
   vec3 earth=vec3(.20,.163,.093)*(.71+.56*detail)*tint;
   vec3 land=mix(earth,woods,smoothstep(bank-.17,bank+.15,h));
   return mix(base,land,smoothstep(-.081,.082,h));
 }
`
 const dome=new T.Mesh(new T.SphereGeometry(122,64,32),new T.MeshBasicMaterial({side:T.BackSide,depthWrite:false,toneMapped:false}))
 dome.material.onBeforeCompile=s=>{
  uniforms(s)
  s.vertexShader='varying vec3 qDir;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nqDir=position;')
  s.fragmentShader='uniform float qSeason,qLight,qAmber,qTravel;varying vec3 qDir;\n'+noise+air+distant+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 dir=normalize(qDir);
   float summer=1.-step(.25,abs(qSeason-2.));
   vec3 top=mix(vec3(.215,.416,.66),vec3(.075,.35,.728),summer);
   if(qSeason>2.5)top=vec3(.235,.271,.32);
   vec3 sky=mix(qAir(),mix(vec3(.002,.006,.02),top,qLight),smoothstep(.0,.215,dir.y));
   float cloud=qN(dir.xz*9.+dir.y*22.)*.64+.36*qN(dir.xz*21.-dir.y*49.);
   sky+=qLight*vec3(.14)*smoothstep(.32,.84,cloud);
   float sunGap=distance(dir,normalize(vec3(-.72,.064,-.69)));
   float sunGlow=.07/(.055+sunGap)+.85*exp(-47.*sunGap)+.5*(1.-smoothstep(.01,.013,sunGap));
   vec3 sunTint=qSeason==1.?vec3(.75,.91,1.):vec3(1.,.823,.47);
   sky+=sunGlow*sunTint*(qLight+qAmber)*(qSeason==3.?.065:.78);
   if(summer>.5){
     sky=mix(vec3(.19,.525,.88),vec3(.027,.242,.654),smoothstep(.0,.14,dir.y))*qLight+vec3(.006,.011,.029);
     vec3 sunDir=normalize(vec3(-.727,.061,-.685));
     float dSun=length(dir-sunDir);
     sky+=vec3(.99,.78,.42)*(.021/(.016+dSun)+.83*(1.-smoothstep(.009,.011,dSun)))*qLight;
     sky+=qAmber*vec3(.61,.19,.037);
     if(dir.y<0.)sky=mix(vec3(.022,.104,.096),vec3(.081,.171,.187),.54)*(.105+.895*qLight)+qAmber*vec3(.059,.017,.005);
     sky=shoreHills(dir,sky,qTravel);
    }
    diffuseColor.rgb=sky;
  `)
 }
 // Draw opaque car parts first so depth testing can skip covered sky and road pixels.
 dome.renderOrder=2;scene.add(dome)
 // The woodland is generated locally. A repeatable botanical atlas provides
 // detail below the pixel scale, while perspective and motion are in metres.
 function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 }
 function forestAtlas(k){
  const c=document.createElement('canvas');c.width=1536;c.height=1024
  const g=c.getContext('2d'),rnd=random(6551+k),R=(a,b)=>a+(b-a)*rnd()
  function line(x,y,u,v,r,col){
   g.beginPath();g.strokeStyle=col;g.lineWidth=r;g.moveTo(x,y);g.lineTo(u,v);g.stroke()
  }
  function tuft(x,y,w,h,colors,count=28){
   for(let j=0;j<count;j++){
    const t=rnd()*6.283,r=Math.sqrt(rnd()),a=x+cos(t)*w*r,b=y+sin(t)*h*r
    const l=R(1.2,4.7)
    g.fillStyle=colors[Math.floor(rnd()*colors.length)]
    g.fillRect(a,b,l*1.25,l)
   }
  }
  const palettes=[
    ['#152732','#283940','#3a5059','#415966','#526879'],
    ['#46502d','#686c3d','#91854a','#aab75c','#b9be77'],
    ['#132d26','#1f4031','#31583a','#51763d','#84974d'],
    ['#682314','#ae3911','#d6600c','#eb8917','#ffbb2c']]
  const ice=['#90a5bb','#c6d6e5','#f5fbff','#e1eef7']
  for(let m=0;m<8;m++){
   g.save();g.translate((m%4)*384,Math.floor(m/4)*512)
   g.beginPath();g.rect(6,5,372,500);g.clip();g.lineCap='round'
   const col=k===3&&m%2?['#64160d','#962211','#c5330f','#eb5519','#ff8435']:palettes[k]
   const bark=k===0?'#38414a':'#40372c'
   const pine=m<2||k===0&&m===5
   if(pine){
    const dark=k===0?col:['#122423','#193932','#274939','#375944','#466946']
    const tilt=R(-18,18),low=R(377,492)
    line(192,510,192+tilt,33,9,bark);line(195,507,193+tilt,38,2,'#817865')
    for(let i=0;i<165;i++){
     const y=low-i*(low-16)/165,x=192+tilt*(1-y/505),s=i%2?1:-1
     const w=(.3*y+14)*R(.24,1.12),drop=w*R(.12,.53)
     const ex=x+w*s,ey=y+drop
     line(x,y,ex,ey,1.7,dark[0])
     for(let j=0;j<9;j++){
      const l=j/9,xx=x+(ex-x)*l,yy=y+drop*l+sin(l*PI)*6
      const len=R(7,25)*(1.13-.37*l)
      line(xx,yy,xx+s*len*.8,yy+len,1.7,dark[1])
      tuft(xx,yy+5,12,10,dark,15)
      if(!k&&i%3!==0)tuft(xx,yy-3,11,4,ice,9)
     }
    }
   }else if(m<6){
    const birch=m===2
    const wood=birch?'#848786':bark
    function branch(x,y,a,len,w,depth){
     const u=x+len*sin(a),v=y-len*cos(a)
     line(x,y,u,v,w,depth>3?wood:bark)
     if(w>3){
      line(x-w*.27,y,u-w*.27,v,w*.25,'#23222799')
      for(let j=0;j<12;j++){
       const l=rnd(),b=x+(u-x)*l,d=y+(v-y)*l
       line(b-w*.36,d,b+w*R(-.2,.43),d+R(-2,3),R(.45,2.4),'#201d1ba3')
      }
     }
     if(!depth){
      if(k===0){if(rnd()<.42)tuft(u,v,8,2,ice,5)}
      else if(k!==1||rnd()<.44)tuft(u,v,k===1?10:17,k===1?6:14,col,k===1?12:46)
      return
     }
     for(const s of [-1,1])branch(u,v,a*.71+s*R(.17,.79),len*R(.61,.78),w*.66,depth-1)
     if(depth===3)branch(u,v,a*.56,len*.81,w*.62,depth-1)
    }
    const tx=192+R(-16,16)
    branch(192,509,(tx-192)/145,146,14,7)
    for(let j=0;j<13;j++){
     let y=R(166,442),s=j%2?1:-1
     if(y<337)continue
     branch(192+(tx-192)*(509-y)/146,y,s*R(.65,1.2),R(27,61),R(1.8,4.2),4)
    }
   }else{
    for(let i=0;i<76;i++){
     const x=R(34,342),y=485-R(40,315)*sin(PI*x/384)
     const stem=x+R(-22,22)
     line(x,509,stem,y,R(1,3),bark)
     for(let j=0;j<6;j++){
      let a=stem+R(-34,34),b=y+R(-65,8)
      line(stem,y+26,a,b,1.6,bark)
      if(k!==0||m===6)tuft(a,b,24,16,col,43)
      if(!k)tuft(a,b-6,21,6,ice,20)
     }
    }
   }
   g.restore()
  }
  const atlas=new T.CanvasTexture(c);atlas.colorSpace=T.SRGBColorSpace
  return atlas
 }
 // Indirect light and body reflections use the same tree silhouettes as the scene.
 function sky(k,atlas){
  const p=document.createElement('canvas');p.width=1024;p.height=512
  const g=p.getContext('2d'),rnd=random(771),mid=256
  const grad=g.createLinearGradient(0,0,0,512)
  grad.addColorStop(0,['#6589b1','#87acc7','#4584c9','#8392a1'][k])
  grad.addColorStop(.46,['#eff8ff','#e9f8ff','#fff8dc','#d6d2c8'][k])
  grad.addColorStop(.51,['#586271','#394046','#314955','#403d39'][k])
  grad.addColorStop(1,['#171d26','#131719','#352820','#171619'][k])
  g.fillStyle=grad;g.fillRect(0,0,1024,512)
  for(let j=0;j<104;j++){
   const h=(k===2?24:72)+rnd()*(k===2?54:114),u=j*10,idx=Math.floor(rnd()*6)
   for(let dx of [0,-1024])g.drawImage(atlas.image,idx%4*384,Math.floor(idx/4)*512,384,512,u+dx,mid-h,h*.59,h)
  }
  const skyTex=new T.CanvasTexture(p);skyTex.colorSpace=T.SRGBColorSpace;skyTex.mapping=T.EquirectangularReflectionMapping
  const pm=new T.PMREMGenerator(renderer)
  try{return {skyTex,baked:pm.fromEquirectangular(skyTex)}}finally{pm.dispose()}
 }
 function grove(){
  const g=new T.PlaneGeometry(1,1),Attr=g.attributes.position.constructor
  const points=[],tex=[],ids=[],attr=[],rnd=random(239)
  function tree(x,z,h,i,aspect,mode){
   const b=points.length/3,shade=.64+rnd()*.6
   for(let j=0;j<4;j++){
    points.push(x,h,z);tex.push(j%2,j>>1);attr.push(i,aspect,shade,mode)
   }
   ids.push(b,b+1,b+2,b+2,b+1,b+3)
  }
  // Wrap beyond the far haze, never at the visible edge of a shot.
  for(const [offset,n,size,kind] of [[65,83,10,0],[48,119,10,0],[36,159,9,0],[24,89,12,1],[15,71,9,1],[9,54,10,1],[5.7,26,10,1],[5,150,1.54,2],[3.65,330,.52,3]]){
   for(const side of [-1,1]){
    for(let j=0;j<n;j++){
     let z=208*((j+rnd()*.92)/n-.5)
     let x=offset*(.87+.28*rnd())
     if(side>0&&kind===1)x+=7.5
     if(side>0&&kind>1)continue
     let m=kind>=2?6+(rnd()>.43?1:0):Math.floor(rnd()*6)
     tree(side*x,z,size*(.54+.81*rnd()),m,kind>=2?1.36+rnd():.39+.31*rnd(),kind)
    }
   }
  }
  g.setAttribute('position',new Attr(new Float32Array(points),3));g.deleteAttribute('normal')
  g.setAttribute('uv',new Attr(new Float32Array(tex),2));g.setAttribute('spec',new Attr(new Float32Array(attr),4));g.setIndex(ids)
  const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false})
  mat.onBeforeCompile=s=>{
   uniforms(s)
   const common='uniform float qSeason,qTravel,qLight,qAmber,qDrive; varying vec2 treeUV; varying vec4 mist;varying vec3 qRay;\n'
   s.vertexShader=common+'attribute vec4 spec;\n'+s.vertexShader.replace('#include <project_vertex>',`
    float layer=spec.w;
    float height=position.y;
    float dx=position.x;
    float z=mod(position.z-qTravel+104.,208.)-104.;
    float dist=length(vec2(dx,z)-cameraPosition.xz);
    // Keep roadside billboards behind the car as the camera crosses the verge.
    vec2 eye=cameraPosition.xz;
    float along=dot(vec2(dx,z),eye)/max(1.,length(eye));
    float fade=smoothstep(3.,7.,length(eye))*smoothstep(-2.,1.,along);
    // Every vertex of a tree has the same centre. Cull fully faded quads
    // before sampling the atlas, including trees between camera and car.
    float haze=mix(dist,100.,fade);
    if(haze>=94.){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec3 base=vec3(dx,-.033-height*.022,z);
    vec2 side=normalize(vec2(cameraPosition.z-z,dx-cameraPosition.x));
    base.xz+=side*(uv.x-.5)*height*spec.y;
    base.y+=uv.y*height;
    qRay=base-cameraPosition;vec4 mvPosition=viewMatrix*vec4(base,1.);
    gl_Position=projectionMatrix*mvPosition;
    treeUV=(vec2(mod(spec.x,4.),floor(spec.x/4.))+vec2(uv.x,1.-uv.y))/vec2(4.,2.);
    treeUV.y=1.-treeUV.y;
    mist=vec4(haze,spec.z,uv.y,layer);
   `)
   s.fragmentShader=common+air+s.fragmentShader.replace('#include <map_fragment>',`
    float farT=smoothstep(12.,77.,mist.x);
    vec2 dd=vec2(1536.,1024.);
    float footprint=max(length(dFdx(treeUV)*dd),length(dFdy(treeUV)*dd));
    float level=clamp(log2(max(footprint,1.))+.94+qDrive*.88,1.34,4.35);
    vec4 texel=textureLod(map,treeUV,level);
    if(mist.w<=1.5){
     vec2 b=vec2(.00075,.00048)*(1.+qDrive*.56);
     texel=.42*texel+.145*(textureLod(map,treeUV+b,level)+textureLod(map,treeUV-b,level)+textureLod(map,treeUV+vec2(b.x,-b.y),level)+textureLod(map,treeUV+vec2(-b.x,b.y),level));
    }
    if(texel.a<.025)discard;
    vec3 light=mix(vec3(.048,.076,.148),vec3(1.11,1.11,1.08),qLight)+qAmber*vec3(.62,.19,.04);
    vec3 treeColor=texel.rgb*light*mist.y*(.63+.58*smoothstep(0.,.42,mist.z));
    float fog=1.-exp(-.000176*mist.x*mist.x);
    if(mist.w>1.5)fog*=.29;
    float weight=.7+.3*smoothstep(.02,.18,mist.z);
    if(qSeason==1.){
     float beam=distance(normalize(qRay),normalize(vec3(-.727,.05,-.685)));
     vec3 cool=vec3(.77,.905,1.);
     treeColor=mix(treeColor,cool*qLight,.055);
     treeColor+=cool*qLight*(.32*exp(-beam*12.)+.69*exp(-beam*70.));
    }
    diffuseColor.rgb=mix(treeColor*weight,qAir(),fog*.93);
    diffuseColor.a=texel.a*(1.-smoothstep(80.,94.,mist.x));
   `)
  }
  const group=new T.Mesh(g,mat);group.name='Woodland';group.frustumCulled=false;group.renderOrder=-5;scene.add(group)
  return group
 }
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 const sun=new T.DirectionalLight(0xfff4e3,2.7);sun.position.set(3.2,6,3.8);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-3.65,right:3.65,top:3.65,bottom:-3.65,near:.6,far:16});sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=5.1;sun.shadow.normalBias=.007;sun.shadow.bias=-.00032
 const skyFill=new T.HemisphereLight(0xddeaff,0x939090,.64)
 const rim=new T.DirectionalLight(0xaccfff,1.4);rim.position.set(-4,3,-4)
 scene.add(sun,skyFill,rim)
 asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;asphalt.anisotropy=4;asphalt.repeat.set(3.5,26)
 // Frontmost vertices of both projector lenses, in car coordinates (metres).
 const optics=[[.625,.794,2.106],[.753,.810,1.986]]
 const emitters=optics.map(p=>'vec3('+p.join(',')+')')
 const headlights={value:0}
 const projectorCode=`
 uniform float beamPower;
 const vec3 innerLens=${emitters[0]};
 const vec3 outerLens=${emitters[1]};
 `
 const roadBeam=projectorCode+`
 float lightOnRoad(vec2 ground,vec3 source,float spread){
   vec2 offset=ground-source.xz;
   float d=offset.y;
   float dy=source.y-${loadHeight};
   float width=.11+spread*max(d,0.);
   float crossSlope=(offset.x-.028*d)/width;
   float nearCut=smoothstep(.42,1.92,d/dy);
   float falloff=1./(1.+.055*d*d);
   return nearCut*exp(-crossSlope*crossSlope)*falloff;
 }
 `

 const woods=grove()
 const beams=new Float32Array(16),slideMap=slides(T)
 const street=new T.Mesh(new T.PlaneGeometry(244,244),new T.MeshStandardMaterial({map:asphalt,roughness:.89,color:0xebebeb}))
 street.renderOrder=1
 asphalt.repeat.set(244/3,244/3)
 street.rotation.x=-PI/2;street.position.y=loadHeight-.00012;street.receiveShadow=true;scene.add(street)
 street.material.onBeforeCompile=s=>{
  uniforms(s)
  s.vertexShader='varying vec2 qr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nqr=position.xy;')
  s.uniforms.beamPower=headlights
  s.uniforms.doorSlides={value:slideMap}
  s.uniforms.doorBeams={value:beams}
  s.fragmentShader=roadLighting+roadBeam+'uniform float qSeason,qClock,qTravel,qLight,qAmber; varying vec2 qr;\n'+noise+air+distant+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 k=vec2(qr.x,qr.y-qTravel);
   float ax=abs(k.x),p=qN(k*3.),swirl=qN(k*vec2(14.,2.8));
   float track=abs(ax-.811+.07*(p-.5)+.055*(swirl-.5));
   float grooves=1.-smoothstep(.09,.24,track);
   float grain=diffuseColor.r;
   float grit=qN(k*vec2(54.,13.))-.5;
   float broad=qN(k*.74);
   float trackside=smoothstep(2.16,3.54,ax+.48*broad+.23*p);
   float water=0.,pool=0.;
   float dist=length(vec2(qr.x,-qr.y)-cameraPosition.xz);
   vec3 ray=normalize(vec3(qr.x,${loadHeight},-qr.y)-cameraPosition);
   vec3 reflectCol=qAir();
   if(qSeason<.5){
    float slab=clamp(.36+.14*p+.18*swirl+grain*.34+grit*.11-.12*smoothstep(1.3,3.1,ax),.28,.96);
    float rut=grooves*(.39+.054*cos(k.x*146.+p*2.7)+.31*grit+.23*swirl)+.09*(1.-smoothstep(.15,.4,track));
    diffuseColor.rgb=mix(vec3(.8,.895,1.)*slab,diffuseColor.rgb*.61,clamp(rut,0.,.94));
   }else if(qSeason<1.5){
    float hollows=.52*qN(k*vec2(1.58,.89)+.32)+.33*qN(k*vec2(3.1,1.63))+.15*qN(k*10.);
    pool=smoothstep(.554,.603,hollows+.075*grooves+.031*grain)*(1.-trackside);
    vec3 soil=vec3(.13,.129,.123)*(.33+1.5*grain+.3*swirl+grit*.22);
    diffuseColor.rgb=mix(soil,vec3(.135,.16,.062)*(.28+grain+p),trackside);
    float twigs=qN(vec2(k.x*3.,k.y*1.3))*.22+qN(vec2(ray.x*48.,ray.z*17.));
    reflectCol=mix(vec3(.12,.17,.185),vec3(.59,.73,.85),smoothstep(.19,.62,twigs));
    float spec=pow(max(0.,dot(ray,normalize(vec3(-.74,-.13,-.65)))),94.);
    reflectCol=(reflectCol*(.55-.38*abs(ray.y))+spec*.46)*(.15+.85*qLight);
   }else if(qSeason<2.5){
    float tide=3.28+.52*qN(vec2(k.y*.24,1.2))+.12*qN(vec2(k.y*1.08,4.4))+.03*grain;
    float shore=-k.x-tide;
    water=smoothstep(-.067,.07,shore);
    float chips=texture2D(map,vMapUv*2.).g;
    vec2 grid=mat2(.8,-.6,.6,.8)*k*24.;
    float seed=qHash(floor(grid));
    vec2 rock=fract(grid)-.5+.26*(vec2(seed,qHash(floor(grid)+7.))-.5);
    float stone=1.-smoothstep(.19,.41,length(rock));
    float aggregate=.32+1.3*chips+.6*grain+.27*grit+.18*(broad-.5);
    aggregate+=stone*(seed-.4)*.68*(1.-smoothstep(4.,12.,dist));
    vec3 gravel=vec3(.305,.17,.086)*aggregate*(1.-.2*grooves);
    diffuseColor.rgb=gravel*(1.-.43*smoothstep(-.84,.01,shore));
    float ripple=qN(k*vec2(8.,1.4)+vec2(qClock*.43,.0));
    float chop=qN(k*vec2(21.,2.5)+vec2(qClock*.69,.47));
    float glint=pow(max(0.,dot(ray,normalize(vec3(-.72,-.074,-.69)))),70.);
    float glitter=smoothstep(.71,.95,ripple*.48+chop*.52);
    vec3 lake=mix(vec3(.038,.197,.26),vec3(.061,.244,.438),smoothstep(0.,9.,shore));
    lake=mix(lake,vec3(.022,.104,.096),smoothstep(13.,35.,shore+3.*ripple));
    lake+=vec3(.64,.842,1.)*(ripple*.089+chop*.055+glitter*.32);
    lake+=vec3(1.,.876,.548)*glint*(.16+glitter*1.29);
    reflectCol=lake*mix(vec3(.045,.078,.152),vec3(1.),qLight)+qAmber*vec3(.39,.096,.025)*(.14+glint);
   }else{
    float gravel=texture2D(map,vMapUv*2.).g;
    vec2 cell=k*46.,f=fract(cell)-.5;
    float stones=smoothstep(.27,.44,length(f))*qHash(floor(cell));
    vec3 rock=vec3(.283,.224,.19)*(.35+1.25*gravel+.4*grain+.35*grit-.28*stones);
    diffuseColor.rgb=mix(rock,vec3(.143,.065,.016)*(.38+grain+swirl),trackside);
    vec2 unit=mat2(.82,-.57,.57,.82)*k*5.45,grid=floor(unit);
    float seed=qHash(grid),a=seed*31.4;
    vec2 u=mat2(cos(a),-sin(a),sin(a),cos(a))*(fract(unit)-.5+.43*(vec2(qHash(grid+3.),qHash(grid-3.))-.5));
    float leaf=length(u*vec2(1.7,1.))-.26-.05*cos(5.*atan(u.y,u.x));
    float mixL=(1.-smoothstep(-.027,.023,leaf))*step(.89-.64*trackside-.095*broad+.06*grooves,seed);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.6,.047,.003),vec3(.91,.42,.029),fract(seed*18.2)),mixL);
   }
   float canopy=qN(vec2(k.y*.61-k.x*.35,k.x*.38));
   float dappling=1.-smoothstep(.24,.57,canopy*.74+.26*broad);
   float shade=(.1+.36*trackside+.2*dappling)*step(.5,ax);
   if(qSeason==2.)shade=.025+.09*dappling;
   diffuseColor.rgb*=1.-shade*smoothstep(.4,4.,ax);
   `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor-=qSeason<.5?.22:qSeason<1.5?.24:qSeason>2.5?.17:0.;
   `).replace('#include <colorspace_fragment>',`
    gl_FragColor.rgb=mix(gl_FragColor.rgb,reflectCol,max(water,pool*.91));
    float mist=smoothstep(16.,87.,dist);
    if(qSeason==2.)mist=0.;
    gl_FragColor.rgb=mix(gl_FragColor.rgb,qAir(),mist);
    if(qSeason==2.&&dist>12.)gl_FragColor.rgb=shoreHills(ray,gl_FragColor.rgb,qTravel);
    if(beamPower>.001&&qr.y < -2.35&&qr.y > -22.){
     vec2 ground=vec2(abs(qr.x),-qr.y);
     float pair=lightOnRoad(ground,innerLens,.245)+lightOnRoad(ground,outerLens,.36);
     float both=lightOnRoad(vec2(-ground.x,ground.y),innerLens,.245)+lightOnRoad(vec2(-ground.x,ground.y),outerLens,.36);
     float shine=(pair+both)*beamPower*(1.-smoothstep(13.,22.,ground.y));
     gl_FragColor.rgb+=vec3(.84,.923,1.)*shine*(.19+.64*(1.-qLight))*(.55+.6*diffuseColor.g);
    }
    #include <colorspace_fragment>
    // Contact darkening in the ground pass avoids coplanar depth loss in WebKit.
    if(ax<2.1&&abs(qr.y)<3.6){
     vec2 overhang=max(abs(qr)-vec2(.61,1.9),vec2(0.));
     vec2 tyre=vec2((ax-(qr.y<0.?.808:.8045))/.145,min(abs(qr.y+1.475),abs(qr.y-1.432))/.162);
     float radius2=dot(tyre,tyre);
     float trans=(1.-.82*exp(-3.85*dot(overhang,overhang)))*(1.-.98*exp(-radius2*radius2))*(1.-.59*exp(-radius2*.34));
     gl_FragColor.rgb*=mix(1.,trans,.88+.09*qLight);
    }
    gl_FragColor.rgb+=doorLight(vec2(qr.x,-qr.y),qLight,grain);
   `)
 }
 function texture(n,draw){
  let c=document.createElement('canvas');c.width=c.height=n;let ctx=c.getContext('2d')
  draw(ctx,n);let tex=new T.CanvasTexture(c);tex.anisotropy=4;return tex
 }
 const wall=texture(1024,(c,n)=>{
  c.fillStyle='#acacac';c.fillRect(0,0,n,n);c.translate(n/2,n/2)
  for(let r of [369,385,390,458,462,467]){
   c.beginPath();c.arc(0,0,r,0,2*PI);c.strokeStyle=r%2?'#555':'#dadada';c.lineWidth=2;c.stroke()
  }
  for(let [label,ang,fs,step] of [['SCORPION',0,37,.078],['PIRELLI',1.57,32,.055],['255/45 R20',PI,29,.048],['PIRELLI',-1.57,32,.055],['105 W  XL',2.4,17,.03],['RADIAL',-.97,15,.029]]){
   c.save();c.rotate(ang-(label.length-1)*step/2);c.font='italic 900 '+fs+'px Arial';c.textAlign='center'
   for(let ch of label){c.fillStyle='#e2e2e2';c.fillText(ch,1,-412);c.fillStyle='#393939';c.fillText(ch,0,-414);c.rotate(step)}
   c.restore()
  }
 })
 function finish(m,body,more=''){
  m.customProgramCacheKey=()=>m.name+'fy6'
  m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 qp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n qp=position;')
   s.fragmentShader='varying vec3 qp;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+body).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+more)
  }
 }
 const grain=`vec3 qg=fract(floor(qp*1150.)*vec3(.1031,.103,.0973));qg+=dot(qg,qg.yzx+33.33);float dust=fract((qg.x+qg.y)*qg.z);`
 const fabric=`diffuseColor.rgb*=.39+1.12*dust;float pile=sin(1670.*qp.x+qp.z*710.)*sin(qp.z*1800.);diffuseColor.rgb*=1.+pile*.2;`
 const siping=`
  float along=atan(qp.y,qp.x)*15.278875;
  float ax=abs(qp.z);
  float tile=along+(ax>.074?abs(ax-.095)*7.:qp.z<-.022?abs(ax-.033)*21.:qp.z*10.);
  float line=abs(fract(tile)-.5);
  float mask=1.-smoothstep(.032,.132,line);
  float grooved=1.-smoothstep(.36,.3685,length(qp.xy));
  diffuseColor.rgb*=(.73+.32*dust)*(1.-mask*.89)*(1.-grooved*.68);
 `
 const noiseNormal='normal=normalize(normal+vec3(dust-.5,fract(dust*6.)-.5,fract(dust*7.)-.5)*.24);'
 let shadowPose=''
 const find=n=>{const o=car.getObjectByName(n);if(!o)throw Error(n);return o}
 const doors=['FL','RL','FR','RR'].map(s=>find('Door_'+s)),hood=find('Hood'),gate=find('Tailgate')
 const wheels=['FL','RL','FR','RR'].map(s=>{let o=find('Wheel_'+s);return [o,o.quaternion.clone()]})
 const xAxis=new T.Vector3(1,0,0),mats={}
 const lightLevel={value:0},rearPower={value:new Float32Array(26)}
 // The two primitives of each pane share vertices. Shade their continuous
 // surface with a ceramic border defined in metres, independent of topology.
 let roofPane
 car.traverse(o=>{
  if(o.material?.name==='Dark_glass')roofPane=o
  // The GLB splits the headliner at triangle boundaries around the opening.
  // Restore only the fabric faces, leaving the glass and plastic frame intact.
  if(o.material?.name==='Int_cloth'){
   for(const p of o.parent.children){
    if(p.material?.name==='Panorama seal' && p.geometry.attributes.position===o.geometry.attributes.position)p.material=o.material
   }
  }
 })
 if(roofPane){
  const windowMat=roofPane.material
  for(const p of roofPane.parent.children){
   if(p.material?.name==='Panorama seal')p.material=windowMat
  }
  finish(windowMat,`
   vec2 panel=vec2(qp.x,qp.z+.588);
   vec2 delta=abs(panel)-vec2(.364-.05,.617-.05);
   float edge=length(max(delta,vec2(0.)))+min(max(delta.x,delta.y),0.)-.05;
   float aa=clamp(fwidth(edge)*.67,.0006,.006);
   float ceramic=smoothstep(-aa,aa,edge);
   diffuseColor.a=mix(opacity,1.,ceramic);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.003,.004,.005),ceramic);
  `)
 }
 const modified=new Set()
 car.traverse(o=>{
  const m=o.material;if(!m)return
  mats[m.name]=m
  const glass=['Windows','Dark_glass','Glass_Light','Int_Transp'].includes(m.name)
  if(glass){m.depthWrite=false;m.forceSinglePass=true;o.renderOrder=m.name==='Glass_Light'?1:2}
  else if(m.transparent){m.transparent=false;m.alphaTest=.37}
  o.castShadow=!glass&&m.name!=='Azure';o.receiveShadow=!glass
  if(modified.has(m))return
  modified.add(m)
  if(m.name==='Light_Map'){
   m.onBeforeCompile=s=>{
    s.uniforms.rearPower=rearPower
    s.vertexShader='varying vec2 rearXY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrearXY=vec2(abs(position.x),position.y+modelMatrix[3].y);')
    s.fragmentShader='varying vec2 rearXY;uniform float rearPower[26];\n'+s.fragmentShader.replace('#include <tonemapping_fragment>',`
     float x=rearXY.x,y=rearXY.y,u=vMapUv.x*512.,v=vMapUv.y*512.;
     float p=0.;
     if(y<.74){
       if(v>163.&&v<209.||v>236.&&v<304.&&x<.48||v>390.&&v<429.&&u<221.)p=rearPower[4];
     }else if(v>108.&&v<158.&&u<424.&&x>.738){
       p=u<284.?rearPower[0]:rearPower[5];
     }else if(v>45.&&v<72.&&y>.965&&y<.99){
       p=rearPower[7]*smoothstep(x-.015,x+.015,rearPower[6]);
     }else if(x>.465&&x<.729&&y>.996&&y<1.028){
       int j=x>.66?8:x>.56?14:20;
       float l=j==8?.666:j==14?.571:.468;
       float h=j==8?.727:j==14?.652:.555;
       float f=(x-l)/(h-l);
       float t=y+(j==20?.004-.05*(x-.477):0.);
       if(v>77.&&v<191.&&u<136.){
        int k=f<.1?2:f>.91?1:t>1.013?0:f>.52?3:4;
        p=rearPower[j+k];
       }else if(v>498.&&f>.06&&f<.95&&t>1.007&&t<1.018){
        p=rearPower[j+5];
       }
     }
     #include <tonemapping_fragment>
     gl_FragColor.rgb+=vec3(1.16,.0015,.008)*p;
    `)
   }
  }
  if(m.name==='Paint'){m.envMapIntensity=1.55;m.clearcoatRoughness=.094;m.roughness=.15}
  if(m.name==='Windows'||m.name==='Dark_glass'){m.opacity=m.name==='Windows'?.46:.39;m.color.setRGB(.009,.015,.022);m.envMapIntensity=.8}
  if(m.name==='Headlamp'){
   m.color.setRGB(.46,.51,.57)
   m.customProgramCacheKey=()=>'Q5L-projectors-13'
   m.onBeforeCompile=s=>{
    s.uniforms.beamPower=headlights
    s.vertexShader='varying vec3 lampWorld;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lampWorld=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader=projectorCode+'varying vec3 lampWorld;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
     vec3 lampPoint=vec3(abs(lampWorld.x),lampWorld.yz);
     vec3 pA=(lampPoint-innerLens)/vec3(.033,.026,.015);
     vec3 pB=(lampPoint-outerLens)/vec3(.032,.025,.015);
     float r2=min(dot(pA,pA),dot(pB,pB));
     float lens=(1.-smoothstep(.72,1.16,r2))*(.58+19.*exp(-r2*5.));
     vec3 viewLamp=normalize(cameraPosition-lampWorld);
     float facing=smoothstep(.12,.95,viewLamp.z);
     // Keep the factory light signature in the original atlas separate from the projectors.
     float upper=smoothstep(.821,.836,lampPoint.y-.105*(lampPoint.x-.62));
     vec3 signatureLED=texture2D(emissiveMap,vEmissiveMapUv).rgb;
     float stripe=smoothstep(.08,.57,dot(signatureLED,vec3(.23,.66,.11)));
     totalEmissiveRadiance=beamPower*(vec3(.96,1.04,1.13)*lens*(.14+.86*facing)
       +upper*stripe*vec3(1.03,1.28,1.57));
    `)
   }
  }

  if(m.name==='Azure'){
   m.toneMapped=false;m.color.setRGB(.001,.002,.006);m.emissive.setRGB(.002,.063,1);m.envMapIntensity=0;m.metalness=.96
   // The front door and tunnel fibres sit below the main reflection.
   m.onBeforeCompile=shader=>{
    shader.vertexShader='varying float fibre;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     fibre=abs(modelMatrix[3].z)>.5?.055:position.y>.65&&position.y<.8?.08:1.;
    `)
    shader.fragmentShader='varying float fibre;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     totalEmissiveRadiance*=fibre;
    `)
   }
  }
  if(m.name==='Rubber'){m.map=wall;m.color.setRGB(.031,.033,.036);m.roughness=.71
   finish(m,'diffuseColor.rgb=diffuse*texture2D(map,qp.xy/.75+.5).rgb;')}
  if(m.name==='Tread')finish(m,grain+siping,noiseNormal+'normal=normalize(normal+vec3(.21,-.19,.12)*mask);')
  if(m.name==='Int_cloth'){
   // Headliner and pillar trims share an atlas with other fabric surfaces.
   // Preserve the original material below the belt line and spare the mats.
   m.customProgramCacheKey=()=> 'q5l-black-headliner-111'
   m.onBeforeCompile=shader=>{
    shader.uniforms.trimDay=climate.qLight
    shader.vertexShader='varying vec3 trimPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n trimPosition=position;')
    shader.fragmentShader='uniform float trimDay;varying vec3 trimPosition;\n'+shader.fragmentShader
     .replace('#include <map_fragment>',`#include <map_fragment>
      float blackTrim=smoothstep(1.025,1.08,trimPosition.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0065,.0067,.007),blackTrim);
     `)
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.97,blackTrim);
     `)
     .replace('#include <opaque_fragment>',`
      float illumination=dot(totalDiffuse+totalSpecular*.12,vec3(.2126,.7152,.0722));
      float blackValue=.0025+.014*illumination/(illumination+.012);
      blackValue+=.010*trimDay*smoothstep(1.40,1.52,trimPosition.y);
      outgoingLight=mix(outgoingLight,blackValue*vec3(.96,.98,1.),blackTrim);
      #include <opaque_fragment>`)
   }
  }
  if(['Velour','Piping'].includes(m.name))finish(m,grain+fabric,noiseNormal)
  if(['Leather','Int_Leather','Int_Metal','carbon','Perforation'].includes(m.name)){
   m.envMapIntensity=.34;m.roughness=m.name==='carbon'?.32:.59
   finish(m,grain+`diffuseColor.rgb*=.74+.28*dust;`+(m.name==='Perforation'?`vec2 h=vec2(qp.y*220.,(qp.x+.8*qp.z)*195.);h.x+=.5*mod(floor(h.y),2.);diffuseColor.rgb*=.18+.82*smoothstep(.15,.31,length(fract(h)-.5));`:''),noiseNormal)
  }
  aluminium(m,climate.qLight,lightLevel)
  if(['carbon','Leather','Int_Leather','Velour','S chrome'].includes(m.name)){
   const orig=m.onBeforeCompile
   if(m.name==='S chrome'){
    m.envMapIntensity=.78;m.roughness=.115
    m.customProgramCacheKey=()=>m.name+'cab'
    m.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ref=reflect(-normalize(vViewPosition),normal);
      float band=.5+.5*sin(ref.y*10.+ref.x*2.7);
      float line=pow(max(0.,cos(ref.y*8.-.68*ref.x)),9.);
      outgoingLight=outgoingLight*(.32+.54*band)+vec3(.38,.41,.46)*(.11+.65*line);
      #include <opaque_fragment>`)
    }
   }else{
    m.onBeforeCompile=shader=>{
     orig(shader);shader.uniforms.qInside=lightLevel
     if(m.name==='Int_Leather'){
      // Reuse the red pixels on each door. The static trim shares this material.
      shader.vertexShader='varying float edgeLamp;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       edgeLamp=smoothstep(.0,.135,abs(modelMatrix[2].x));
      `)
      shader.fragmentShader='varying float edgeLamp;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
       #include <emissivemap_fragment>
       vec3 loc=vec3(abs(qp.x),qp.y,qp.z);
       float warn=step(length(loc-vec3(.157,-.178,-.942)),.039)+step(length(loc-vec3(.133,-.107,-.700)),.032);
       float lensRed=smoothstep(.015,.095,diffuseColor.r-1.42*max(diffuseColor.g,diffuseColor.b));
       float redLevel=edgeLamp*warn*lensRed;
       totalEmissiveRadiance+=vec3(1.,.001,.003)*redLevel;
      `).replace('#include <colorspace_fragment>',`
       #include <colorspace_fragment>
       gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.046,.078),redLevel);
      `)
     }
     shader.fragmentShader='uniform float qInside;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float dash=exp(-abs(qp.y-.95)*82.)*smoothstep(.38,.50,qp.z)*(1.-smoothstep(.66,.78,qp.z));
      float feet=exp(-length(vec3(abs(qp.x)-.38,qp.y-.43,qp.z-.72))*6.);
      totalEmissiveRadiance+=qInside*vec3(.0005,.012,.29)*(.64*dash+.24*feet);`)
    }
   }
  }
 })
 const illuminateInterior=interiorLights(mats,lightLevel)
 const glowTexture=(falloff)=>{
  let c=document.createElement('canvas');c.width=c.height=256
  let ctx=c.getContext('2d'),g=ctx.createRadialGradient(128,128,0,128,128,128)
  falloff.forEach(([r,v])=>g.addColorStop(r,'rgba(255,255,255,'+v+')'))
  ctx.fillStyle=g;ctx.fillRect(0,0,256,256);return new T.CanvasTexture(c)
 }
 const shade=glowTexture([[0,1],[.5,.9],[.75,.48],[1,0]])
 const glow=glowTexture([[0,1],[.1,.76],[.32,.2],[.62,.06],[1,0]])
 const illuminateDoors=doorLamps(T,doors,glow,beams)
 function plane(w,h,x,z,map,col,opacity){
  let p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,color:col,opacity,transparent:true,depthWrite:false,toneMapped:false}))
  p.rotation.x=-PI/2;p.position.set(x,loadHeight+.002,z);p.renderOrder=-2;scene.add(p);return p
 }
 const vapor=texture(192,(c,n)=>{
  let img=c.createImageData(n,n),pix=img.data
  let f=(x,y)=>sin(7*x+y)*cos(8*y-1.3*x)+.51*sin(19*x+2*y)*cos(16*y)+.23*sin(37*y+12*x)*cos(25*x)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   let x=2*i/n-1,y=2*j/n-1,k=(j*n+i)*4
   pix[k]=pix[k+1]=pix[k+2]=255;pix[k+3]=max(0,1-x*x-y*y)**1.64*(158+74*f(x,y))
  }c.putImageData(img,0,0)
 })

 function sprite(map,color,add=false){
  let mat=new T.SpriteMaterial({map,color,depthWrite:false,transparent:true,toneMapped:false})
  if(add)mat.blending=T.AdditiveBlending
  let p=new T.Sprite(mat);p.renderOrder=4;scene.add(p);return p
 }
 let lamps=[]
 for(let side of [-1,1]){
  const pair=optics.map(([x,y,z])=>{
   const halo=sprite(glow,0xc0e2ff,true)
   halo.position.set(x*side,y,z+.004)
   halo.material.depthTest=side<0
   halo.scale.set(.425,.35,1)
   return halo
  })
  const tail=[[.77,.45],[.71,.51],[.62,.58],[.514,.64]].map(([x,z])=>{
   const spot=sprite(glow,0xff021a,true)
   spot.scale.set(.30,.21,1)
   gate.add(spot)
   spot.position.set(x*side,-.57,-z)
   return spot
  })
  const stop=plane(.99,1.5,.63*side,-2.62,shade,0xe40c0b,0);stop.material.blending=T.AdditiveBlending
  const lower=sprite(glow,0xff1210,true)
  lower.scale.set(.62,.23,1)
  lower.position.set(.62*side,.59,-2.31)
  lamps.push([pair,tail,stop,lower])
 }
 // Recover sharp environment detail lost to the low-resolution roughness atlas.
 const sharp={value:null}
 let currentSky=null
 env={dispose(){slideMap.dispose();currentSky?.baked.dispose();currentSky?.skyTex.dispose()}}
 for(const m of [mats.Paint,mats.Windows]){
  const paint=m===mats.Paint
  m.customProgramCacheKey=()=>paint?'lacquer7':'tint7'
  m.onBeforeCompile=s=>{
   uniforms(s);s.uniforms.sharpEnv=sharp
   s.fragmentShader='uniform sampler2D sharpEnv;uniform float winter,qLight,qAmber,qTravel;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    vec2 suv=vec2(fract(atan(R.z,R.x)*.15915494+.5+mix(.624,.641,winter)),clamp(.507+asin(clamp(R.y,-1.,1.))*.31830989,.002,.998));
    suv.x=fract(suv.x+qTravel*.0056);vec3 forest=texture2D(sharpEnv,suv,.27).rgb;
    float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    vec3 envTint=mix(vec3(.39,.55,.88),vec3(.93,.96,1.),qLight)+qAmber*vec3(.64,.16,-.21);
    float strip=exp(-abs(R.y-.19)*9.)*.017+exp(-abs(R.y+.48)*13.)*.008;
    vec3 gloss=(forest*(.048+.12*grazing)+strip)*envTint;
    outgoingLight*=${paint?'.68':'.92'};outgoingLight+=gloss*.71*${paint?'1.':'1.38'};
    ${paint?'outgoingLight*=1.+.38*(1.-qLight);':''}
    #include <opaque_fragment>`)
  }
 }
 // The tyre rotates in local space. Solve contact in axle-centred world
 // coordinates, then transform the displacement back to the loaded mesh.
 const rubberLoad=`
 vec3 loadedTyre(vec3 p){
   float sag=.36875-sqrt(max(.01,.36875*.36875-p.z*p.z));
   float delta=${loadHeight}-sag;
   float blend=max(0.,.005-abs(delta));
   float lift=max(0.,delta)+blend*blend/.02;
   float r=length(p.yz);
   float side=smoothstep(.259,.315,r)*(1.-smoothstep(.336,.36875,r));
   float footprint=1.-smoothstep(.025,.149,abs(p.z));
   p.x+=sign(p.x)*.006*side*footprint*smoothstep(.092,.119,abs(p.x));
   p.y+=lift*smoothstep(.262,.363,-p.y);
   return p;
 }
 `
 for(const m of [mats.Rubber,mats.Tread]){
  const base=m.onBeforeCompile
  m.customProgramCacheKey=()=>m.name+'-load11'
  m.onBeforeCompile=s=>{
   base(s)
   s.vertexShader=rubberLoad+'varying vec3 axlePos;\n'+s.vertexShader
    .replace('#include <defaultnormal_vertex>',`
     mat3 Q=mat3(modelMatrix);
     vec3 tyre=Q*position;
     axlePos=tyre;
     if(tyre.y<-.247&&abs(tyre.z)<.15){
       vec3 n=normalize(Q*objectNormal);
       vec3 t=normalize(cross(n,vec3(0.,0.,1.)));
       vec3 b=cross(n,t);
       vec3 dt=loadedTyre(tyre+.0005*t)-loadedTyre(tyre-.0005*t);
       vec3 db=loadedTyre(tyre+.0005*b)-loadedTyre(tyre-.0005*b);
       objectNormal=normalize(cross(dt,db))*Q;
       axlePos=loadedTyre(tyre);
     }
     #include <defaultnormal_vertex>
    `).replace('#include <begin_vertex>',`
     #include <begin_vertex>
     transformed+=(axlePos-tyre)*Q;
    `)
   s.fragmentShader='varying vec3 axlePos;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float underWing=smoothstep(.126,.355,axlePos.y);
    float sidewall=smoothstep(.107,.126,abs(axlePos.x));
    float touching=1.-smoothstep(.0,.046,axlePos.y+.36875-${loadHeight});
    outgoingLight*=(1.-underWing*(.85-.44*sidewall))*(1.-.55*touching);
    #include <opaque_fragment>`)
  }
 }
 // The front liner shares its material with the suspension. The rear
 // liner shares exterior black trim. Only attenuate inside the wheel wells.
 for(const m of [mats.Suspension,mats['Black optics'],mats.Paint]){
  const base=m.onBeforeCompile,paint=m===mats.Paint
  m.customProgramCacheKey=()=>m.name+'-inner11'
  m.onBeforeCompile=s=>{
   base(s)
   s.vertexShader='varying vec3 wellPosition;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    wellPosition=(modelMatrix*vec4(position,1.)).xyz;
   `)
   s.fragmentShader='varying vec3 wellPosition;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 wp=wellPosition;
    float dz=min(abs(wp.z-1.475),abs(wp.z+1.432));
    float radius=length(vec2(wp.y-.36875,dz));
    float pocket=smoothstep(.41,.545,abs(wp.x))*(1.-smoothstep(.44,.49,radius));
    float occlusion=pocket*(.65+.35*smoothstep(.19,.62,wp.y));
    ${paint?`
    float lip=(1.-smoothstep(.435,.465,radius))*(1.-smoothstep(.924,.946,abs(wp.x)));
    outgoingLight*=1.-occlusion*lip*.87;
    `:`
    vec3 felt=vec3(.0012,.0014,.0018)+min(outgoingLight*.055,vec3(.003,.0036,.0045));
    outgoingLight=mix(outgoingLight,felt,occlusion);
    `}
    #include <opaque_fragment>`)
  }
 }

 // Break up the shoulder with two low, wind-sculpted snow banks.
 const undertray=new T.Mesh(new T.BoxGeometry(1.45,.065,1.22),new T.MeshStandardMaterial({color:0x15171a,roughness:.84}))
 undertray.position.set(0,.35,1.52);undertray.receiveShadow=true;car.add(undertray)
 const banks=[]
 for(const side of [-1,1]){
  const g=new T.PlaneGeometry(3.1,70,24,370),a=g.attributes.position
  for(let i=0;i<a.count;i++){
   let x=a.getX(i),z=a.getY(i),f=side
   let base=.17+.045*sin(z*1.6)+.052*sin(z*.56+side)+.022*cos(z*4.+x*3.)
   let peak=x+.15*sin(z*1.17)+.055*cos(z*3.)
   let y=base*Math.exp(-peak*peak*1.88)+.013*sin(z*5.+x*9.)+.009*sin(13*x-6*z)+.01*cos(z*13.)-.036
   let fade=Math.min(1,(35-Math.abs(z))*.67)
   y=(y+.025)*fade*fade*(3-2*fade)-.025
   a.setXYZ(i,side*(3.92+x),y,z)
  }
  g.computeVertexNormals()
  const b=new T.Mesh(g,new T.MeshStandardMaterial({color:0xa0b2c7,roughness:.98,side:T.DoubleSide}))
  b.material.transparent=true;b.material.depthWrite=false;b.renderOrder=-4
  b.material.onBeforeCompile=s=>{
   s.vertexShader='varying float bankY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bankY=position.y;')
   s.fragmentShader='varying float bankY;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.a*=smoothstep(.0,.092,bankY);')
  }
  b.position.y=loadHeight;b.receiveShadow=true;for(let i=-1;i<2;i++){let chunk=i?b.clone():b;chunk.userData.offset=i*70; banks.push(chunk);scene.add(chunk)}
 }
 // Rasterize the parked car from above once. Each island is parented to
 // its original hinge. A roof occludes the seats and the engine bay.
 function sheet(){
  const nodes=[car,...doors,hood,gate],N=373,M=817,step=.006
  const h=new Float32Array(N*M),owner=new Uint8Array(N*M)
  const X=i=>(i-(N-1)/2)*step,Z=j=>(j-(M-1)/2)*step
  for(const part of [...doors,gate,hood])part.rotation.set(0,0,0)
  car.updateMatrixWorld(true)
  car.traverse(o=>{
   if(!o.isMesh||!['Paint','Windows','Dark_glass','Black optics','Glass_Light','Light_Map','mirror'].includes(o.material.name))return
   const part=max(0,nodes.indexOf(o.parent))
   const pos=o.geometry.attributes.position,idx=o.geometry.index
   const vec=new T.Vector3(),v=new Float32Array(pos.count*3)
   for(let a=0;a<pos.count;a++){
    vec.fromBufferAttribute(pos,a).applyMatrix4(o.matrixWorld)
    v[3*a]=vec.x/step+(N-1)/2;v[3*a+1]=vec.y;v[3*a+2]=vec.z/step+(M-1)/2
   }
   for(let i=0;i<(idx?.count||pos.count);i+=3){
    const a=3*(idx?idx.getX(i):i),b=3*(idx?idx.getX(i+1):i+1),c=3*(idx?idx.getX(i+2):i+2)
    if(max(v[a+1],v[b+1],v[c+1])<.74)continue
    const x=v[a],z=v[a+2],x1=v[b]-x,z1=v[b+2]-z,x2=v[c]-x,z2=v[c+2]-z,D=x1*z2-z1*x2
    if(Math.abs(D)<.00001)continue
    const l=max(0,Math.ceil(min(x,v[b],v[c]))),r=min(N-1,max(x,v[b],v[c]))
    const t=max(0,Math.ceil(min(z,v[b+2],v[c+2]))),end=min(M-1,max(z,v[b+2],v[c+2]))
    for(let j=t;j<=end;j++)for(let k=l;k<=r;k++){
     const u=((k-x)*z2-(j-z)*x2)/D,w=((j-z)*x1-(k-x)*z1)/D
     if(u<0||w<0||u+w>1)continue
     const y=(1-u-w)*v[a+1]+u*v[b+1]+w*v[c+1],p=j*N+k
     if(y>h[p]&&y>.74){h[p]=y;owner[p]=part}
    }
   }
  })
  // Close narrow glazing and panel gaps on the projected surface before
  // smoothing. Keep hinge assignments so the cap follows doors and lids.
  const extent=new Float32Array(h.length),fourth=Float64Array.from({length:N},(_,i)=>Math.abs(X(i))**4)
  const smooth=(a,b,x)=>{let u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
  for(let j=0;j<M;j++){
   const z=Z(j)
   const width=.598+.024*smooth(-1.5,-.4,z)+.146*smooth(.13,1.14,z)
    -.071*smooth(1.47,1.99,z)-.159*smooth(1.96,2.24,z)
    +.061*smooth(-1.9,-2.14,z)
   for(let i=0;i<N;i++){
    const p=j*N+i,x=Math.abs(X(i))
    const hood=2.245-.12*x*x-.36*fourth[i]
    const rear=-2.174+.238*x*x+.14*fourth[i]
    let edge=min(width-x,hood-z,z-rear)
    // Narrow band along the horizontal door ledge, below the side glass.
    const ledge=min(.844-x,x-.792,.51-z,z+1.25)
    if(owner[p]>=1&&owner[p]<=4&&h[p]>1.03&&h[p]<1.16)edge=max(edge,ledge)
    extent[p]=edge
   }
  }
  // Interpolate across the two recessed wiper channels, including missing
  // samples, but keep the underside of the rear spoiler uncovered.
  for(let i=0;i<N;i++){
   const x=Math.abs(X(i))
   if(x>.766)continue
   const j0=Math.round((.99-.29*x*x)/step)+(M-1)/2
   const j1=Math.round((1.208-.21*x*x)/step)+(M-1)/2
   const lo=h[j0*N+i],hi=h[j1*N+i]
   if(!lo||!hi)continue
   for(let j=j0+1;j<j1;j++){
    const p=j*N+i,u=(j-j0)/(j1-j0)
    const y=lo*(1-u)+hi*u-.019*4*u*(1-u)
    if(!h[p]||h[p]<y){
     h[p]=y;owner[p]=Z(j)>1.161-.22*x*x?5:0
    }
   }
  }
  for(const stride of [1,N]){
   const src=h.slice(),ids=owner.slice()
   for(let j=7;j<M-7;j++)for(let i=7;i<N-7;i++){
    const p=j*N+i
    if(extent[p]<-.042)continue
    for(let d=1;d<=6;d++){
     let a=p-stride*d,b=p+stride*d
     if(src[a]&&src[b]&&Math.abs(src[a]-src[b])<.016+.019*d){
      const y=.5*(src[a]+src[b])-.00028*d*d
      if(y>h[p]){
       if(h[p]+.032<y)owner[p]=ids[a]
       h[p]=y
      }
     }
    }
   }
  }
  for(const stride of [1,N,1,N]){
   const src=h.slice()
   for(let j=5;j<M-5;j++)for(let i=5;i<N-5;i++){
    const p=j*N+i,y=src[p]
    if(!y||extent[p]<-.028)continue
    let sum=0,w=0
    for(let d=-5;d<=5;d++){
     const v=src[p+d*stride]
     if(Math.abs(v-y)>.062)continue
     const f=6-Math.abs(d)
     sum+=f*v;w+=f
    }
    h[p]=max(y-.00085,sum/w)
   }
  }
  const mat=new T.MeshStandardMaterial({color:0xe1ecf6,roughness:.94,side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
   uniforms(s)
   s.vertexShader='uniform float qSnow;attribute float margin;varying vec2 qUV;varying float qRim;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    qUV=uv;
    float rim=smoothstep(-.012,.063,margin-.028*(1.-qSnow));
    qRim=rim;
    float swell=.975+.023*sin(uv.x*9.+uv.y*5.)+.014*sin(uv.y*13.-uv.x*6.);
    float slope=.71+.29*smoothstep(.52,.98,normal.y);
    float thick=(.004+qSnow*qSnow*.041)*swell*slope;
    if(abs(uv.x)>.786&&uv.y<.56)thick*=.48;
    transformed.y+=mix(-.016,thick,rim)-.013*(1.-smoothstep(.0,.31,qSnow));
   `)
   s.fragmentShader='varying vec2 qUV;varying float qRim;\n'+noise+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float grain=qN(qUV*138.)-.5;
    diffuseColor.rgb*=(.942+.058*qN(qUV*6.)+.037*grain)*(.77+.23*qRim);
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    normal=normalize(normal+.024*vec3(qN(qUV*168.)-.5,qN(qUV*126.)-.5,0.));`)
  }
  const sets=nodes.map(()=>({p:[],uv:[],ix:[],edge:[],ids:new Int32Array(2*N),tags:new Int32Array(2*N)}))
  function tri(a,b,c){
   if(min(extent[a],extent[b],extent[c])<-.014||!h[a]||!h[b]||!h[c]||max(h[a],h[b],h[c])-min(h[a],h[b],h[c])>.028)return
   const id=owner[b]===owner[c]?owner[b]:owner[a],bag=sets[id]
   const offset=nodes[id].position
   for(const i of [a,b,c]){
    const slot=i%(2*N)
    if(bag.tags[slot]!==i+1){
     const x=X(i%N),z=Z(Math.floor(i/N))
     bag.tags[slot]=i+1;bag.ids[slot]=bag.p.length/3;bag.p.push(x-offset.x,h[i]-offset.y,z-offset.z);bag.uv.push(x,z);bag.edge.push(extent[i])
    }
    bag.ix.push(bag.ids[slot])
   }
  }
  for(let j=0;j<M-1;j++)for(let k=0;k<N-1;k++){
   let i=j*N+k;tri(i,i+N,i+1);tri(i+1,i+N,i+N+1)
  }
  const out=[]
  sets.forEach(({p,uv,ix,edge},id)=>{
   if(!ix.length)return
   const g=new T.PlaneGeometry(1,1),Attr=g.attributes.position.constructor
   g.setAttribute('position',new Attr(new Float32Array(p),3))
   g.setAttribute('uv',new Attr(new Float32Array(uv),2))
   g.setAttribute('margin',new Attr(new Float32Array(edge),1));g.deleteAttribute('normal');g.setIndex(ix);g.computeVertexNormals()
   const mesh=new T.Mesh(g,mat);mesh.name='Powder '+nodes[id].name;mesh.receiveShadow=true
   nodes[id].add(mesh);out.push(mesh)
  })
  return out
 }
 // One depth-tested draw call for near and distant flakes. No particles
 // inside the cabin. Offset the entire field by actual wheel travel.
 // A seed is shared by the four corners of each camera-facing particle.
 function billboards(count,seed){
  const g=new T.PlaneGeometry(1,1),Attr=g.attributes.position.constructor
  const seeds=new Float32Array(count*12),corners=new Float32Array(count*8),faces=[]
  for(let i=0;i<count;i++){
   const point=seed(i),k=i*4
   for(let j=0;j<4;j++)seeds.set(point,(k+j)*3)
   corners.set([0,0,1,0,0,1,1,1],i*8)
   faces.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  g.setAttribute('position',new Attr(seeds,3));g.deleteAttribute('normal')
  g.setAttribute('uv',new Attr(corners,2));g.setIndex(faces)
  return g
 }
 let rng=71036
 function rand(){rng=(rng*16807)%2147483647;return rng/2147483647}
 const fg=billboards(4700,()=>[rand()*18-9,rand()*7,rand()*20-10])
 const fm=new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false})
 fm.onBeforeCompile=s=>{
  uniforms(s)
  const shared='uniform float qSeason,qClock,qDrive,qDrift,qDolly;varying vec2 qUV;varying float qA,qKind,qSeed;\n'
  s.vertexShader=shared+s.vertexShader.replace('#include <project_vertex>',`
   float seed=fract(position.x*37.821+position.z*7.791);
   vec3 p=position;
   bool rain=qSeason>2.5;
   bool leaf=rain&&seed>.973;
   qKind=leaf?2.:rain?1.:0.;qSeed=seed;
   float speed=leaf?.74+8.*(1.-seed):rain?3.9+seed*1.6:.58+seed*.58;
   p.y=mod(p.y-qClock*speed,7.);
   p.x=mod(p.x+9.+qClock*(.14+.09*seed)+(leaf?.72:.18)*sin(qClock*1.23+position.z),18.)-9.;
   p.z=mod(p.z+10.-qDrift+.08*cos(qClock*1.88+position.x),20.)-10.;
   float cabinMask=smoothstep(.0,.09,max(max(abs(p.x)-1.,abs(p.z)-2.4),p.y-1.74));
   vec4 mvPosition=modelViewMatrix*vec4(p,1.);
   float depth=-mvPosition.z-qDolly;
   float bokeh=1.-smoothstep(.75,5.,depth);
   float sz=.005+pow(seed,4.)*.015+.006*bokeh;
   qUV=uv*2.-1.;
   qA=(.45+seed*.48)*cabinMask*smoothstep(.87,3.8,depth)*(1.-smoothstep(13.,20.,depth))*smoothstep(0.,.26,p.y);
   vec2 drift=(mat3(viewMatrix)*vec3(.16,-speed,-qDrive*4.)).xy;
   if(leaf){
    float a=seed*349.+qClock*2.7;
    mvPosition.xy+=mat2(cos(a),-sin(a),sin(a),cos(a))*qUV*vec2(.023,.042);
   }else if(rain){
    mvPosition.xy+=vec2(.007*qUV.x,0.)+drift*qUV.y*.015;
    qA*=.9;
   }else mvPosition.xy+=qUV*sz+drift*qUV.y*.005;
   gl_Position=projectionMatrix*mvPosition;
  `)
  s.fragmentShader=shared+'uniform float qLight;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   diffuseColor.rgb=vec3(.82,.916,1.)*(.46+.54*qLight);
   diffuseColor.a=qA*(1.-smoothstep(.05,1.,dot(qUV,qUV)));
   if(qKind>1.5){
    diffuseColor.rgb=mix(vec3(.82,.085,.003),vec3(.92,.56,.05),fract(qSeed*361.))*(.21+.79*qLight);
    diffuseColor.a=qA*(1.-smoothstep(.65,.94,length(qUV)+.1*cos(5.*atan(qUV.y,qUV.x))));
   }
  `)
 }
 const flakes=new T.Mesh(fg,fm);flakes.frustumCulled=false;flakes.renderOrder=8;scene.add(flakes)
 // All puffs use the same texture and colour. Animate both exhausts in one draw.
 const exhaust=new T.MeshBasicMaterial({map:vapor,color:0xf5f8ff,depthWrite:false,transparent:true,toneMapped:false})
 exhaust.onBeforeCompile=s=>{
  uniforms(s)
  s.vertexShader='uniform float qClock,qDrive;varying float puffAlpha;\n'+s.vertexShader.replace('#include <project_vertex>',`
   float side=position.x,i=position.y;
   float u=fract(qClock*.57+i+(side+1.)*.14);
   vec3 center=vec3(side*(.613+.18*u)+.103*u*sin(i*25.+qClock*3.),
                    .223+.48*u*u+.068*u*sin(48.*i+qClock*3.),-2.37-u*(1.46+qDrive*1.1));
   vec4 mvPosition=modelViewMatrix*vec4(center,1.);
   float a=5.*i+qClock*(i-.51)*1.8;
   mvPosition.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*((uv-.5)*vec2(1.47,1.)*(.145+.71*u));
   puffAlpha=min(1.,u*7.)*pow(1.-u,1.13);
   gl_Position=projectionMatrix*mvPosition;
  `)
  s.fragmentShader='varying float puffAlpha;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=puffAlpha;')
 }
 const steam=new T.Mesh(billboards(30,i=>[i<15?-1:1,(i%15)/15,0]),exhaust)
 steam.frustumCulled=false;steam.renderOrder=4;scene.add(steam)
 // Keep the parked scene's multisampled depth buffer. The opaque quad only
 // restores its colour. Snow, rain and exhaust still use the real depth test.
 const fx=new T.Scene()
 const page=document.createElement('canvas'),frame=new T.CanvasTexture(page)
 frame.generateMipmaps=false
 frame.minFilter=frame.magFilter
 const copy=new T.MeshBasicMaterial({map:frame,depthWrite:false,depthTest:false,toneMapped:false})
 copy.onBeforeCompile=s=>{
  s.vertexShader='void main(){gl_Position=vec4(position.xy,0.,1.);}'
  s.fragmentShader='uniform sampler2D map;void main(){gl_FragColor=texelFetch(map,ivec2(gl_FragCoord.xy),0);}'
 }
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),copy)
 quad.frustumCulled=false
 fx.add(quad)
 let cached='',enabled=!!renderer.copyFramebufferToTexture
 if(enabled)fx.add(flakes,steam)
 releaseFx=()=>release(fx)
 function paint(key,animated){
  if(!enabled){renderer.render(scene,camera);return}
  quad.visible=!!key&&key===cached
  if(!quad.visible){
   renderer.render(scene,camera)
   cached=key
   if(key){
    if(page.width!==canvas.width||page.height!==canvas.height){
     frame.dispose()
     page.width=canvas.width;page.height=canvas.height
     frame.needsUpdate=true
    }
    renderer.copyFramebufferToTexture(frame)
   }
  }
  if(animated){
   renderer.autoClear=false
   try{renderer.render(fx,camera)}finally{renderer.autoClear=true}
  }
 }
 let layer,season=-1,previousSun=''
 function lighting(w,t,d,drive,lit){
  const cold=+w.winter,day=w.day,amber=w.amber
  const k=w.season??(cold?0:2)
  if(k!==season){
   const atlas=forestAtlas(k),last=woods.material.map
   const next=sky(k,atlas)
   woods.visible=k!==2
   woods.material.map=atlas;woods.material.needsUpdate=!last
   sharp.value=next.skyTex;scene.environment=next.baked.texture
   scene.environmentRotation.y=(cold?.641:.624)*2*PI
   banks.forEach(o=>o.visible=!!cold)
   last?.dispose();currentSky?.baked.dispose();currentSky?.skyTex.dispose()
   currentSky=next;season=k
  }
  climate.qSeason.value=k;climate.qTravel.value=d
  for(const bank of banks)bank.position.z=bank.userData.offset-d%70
  climate.winter.value=cold;climate.qLight.value=day;climate.qAmber.value=amber
  climate.qSnow.value=w.depth;climate.qClock.value=t;climate.qDrive.value=drive
  climate.qDrift.value=d%600
  if(!layer&&w.depth>.01)layer=sheet()
  if(layer)for(const obj of layer)obj.visible=w.depth>.01&&!!cold
  flakes.visible=!!cold||k===3
  let signature=[k,day,amber,w.azimuth,w.elevation].join(',')
  if(signature!==previousSun){
   previousSun=signature
   const angle=(w.azimuth-126)*rad,alt=max(19,min(72,w.elevation))*rad
   sun.position.set(6.7*cos(alt)*sin(angle),6.7*sin(alt),6.7*cos(alt)*cos(angle))
   sun.color.setRGB(.42+.58*day+.35*amber,.56+.405*day-.11*amber,1.-.14*day-.48*amber)
   if(k===1)sun.color.setRGB(.63+.4*amber,.805,1.)
   sun.shadow.intensity=.62;sun.intensity=.13+day*[1.26,1.97,2.4,.84][k]+amber*.74
   const night=1-day
   skyFill.intensity=.24+day*(cold?.76:.61)+.054*night
   skyFill.color.setRGB(.47+day*.28,.63+day*.21,1)
   skyFill.groundColor.setRGB(cold?.48:.23,cold?.58:.22,cold?.72:.22)
   rim.intensity=.54+.48*day+.63*amber+.14*night
   scene.environmentIntensity=(.46+1.02*day+.09*night)*(cold?.95:1.)
   renderer.toneMappingExposure=.91+.13*day
   renderer.shadowMap.needsUpdate=true
  }
  mats.Paint.envMapIntensity=.81+.36*(1-day)

 }
 function render(a,t,d,mode,w={winter:false,day:1,amber:0,depth:0,elevation:41,azimuth:160},still=false,oled=3,orbit,zoom){
  const seat=seats[mode]
  const [fl,rl,fr,rr,trunk,lit,run,drive,top,rear,inside,bonnet]=a
  lighting(w,t,d,drive,lit)
  steam.visible=run>.01&&!seat
  exhaust.opacity=.42*run*(1-drive*.57)
  const animated=flakes.visible||steam.visible
  const key=still&&animated&&season!==2?[mode,orbit?.az,orbit?.el,orbit?.blend,zoom?.scale,zoom?.x,zoom?.y,oled,...a,d,w.depth,previousSun].join('|'):''
  if(key&&key===cached)return paint(key,true)
  illuminateDoors(a,w.day)
  hood.rotation.x=-54*rad*bonnet;gate.rotation.x=68*rad*trunk
  for(let [w,q] of wheels)w.quaternion.setFromAxisAngle(xAxis,d/.36875).multiply(q)
  let pose=[fl,rl,fr,rr,trunk,bonnet].map(x=>Math.round(x*48)).join(',')
  if(pose!==shadowPose){renderer.shadowMap.needsUpdate=true;shadowPose=pose}
  asphalt.offset.y=-(d%3)/3
  headlights.value=lit
  const phase=a[12]??max(lit,run)
  const power=rearPower.value
  const lo=rearLights(power,phase,trunk,oled)
  const upper=(power[0]+power[1]+power[2]+power[3])*.25
  mats.DashBoard.emissiveIntensity=.07+inside*1.91
  lightLevel.value=inside;mats.Azure.emissiveIntensity=inside*1.52
  illuminateInterior(a)
  const side=max(fl,rl,fr,rr)
  let [az,el]=exteriorAngles(mode,top,rear,side)
  let cx=.29*(max(fl,rl)-max(fr,rr))*(1-top),cy=.899-.031*rear+.142*trunk+.14*bonnet,cz=(.29-.5*rear-.14*rear*trunk-.105*run)*(1-top)
  let span=max((4.92+side*.85+rear*.56+trunk*.45)/camera.aspect,2.62+.51*rear+.46*trunk+.58*bonnet+.28*side)
  span=span*(1-top)+top*max((5.5+.72*trunk)/camera.aspect,2.92+1.65*side)
  if(mode in fixedAzimuth){
   const profile=Math.abs(az)===90
   cx=0;cz=profile?-.27*trunk:0
   cy=(profile?.87:.747)+.23*max(trunk,bonnet)
   const width=profile?5.56+.76*trunk:2.96+1.64*side
   span=max(width/camera.aspect,(profile?2.45:2.52)+.62*max(trunk,bonnet))
  }
  if(mode===6){az=14;el=33;cy=.95;cz=1.55;cx=0;span=max(3.36/camera.aspect,2.56)}
  if(mode===7){az=167;el=12;cy=1.11;cz=-1.87;cx=0;span=max(3.55/camera.aspect,2.93)}
  if(orbit&&!seat){
   az=orbit.az;el=orbit.el
   // Project the car onto the view plane. Ease out of the preset framing
   // over the first part of the drag to avoid a jump at the drag threshold.
   const profile=Math.abs(sin(az*rad)),front=Math.abs(cos(az*rad))
   const length=5.56+.76*trunk,width=2.92+1.64*side
   const high=2.42+.69*max(trunk,bonnet)
   const fit=max((length*profile+width*front*.76)/camera.aspect,
    high*cos(el*rad)+(length*front+width*profile)*sin(el*rad))
   const f=orbit.blend
   cx*=1-f;cz+=(-.27*trunk-cz)*f
   cy+=(.87-.12*front*cos(el*rad)+.22*max(trunk,bonnet)-cy)*f
   span+=(fit-span)*f
  }
  az*=rad;el*=rad
  const glare=lit*Math.pow(max(0,cos(az)*cos(el)),2.2)
  for(const [pair,tail,stop,lower] of lamps){
   for(const halo of pair){
    halo.visible=glare>.001&&!seat&&mode!==8
    halo.material.opacity=glare*(.88+.77*(1-w.day))
   }
   const facing=max(0,-cos(az))
   for(let i=0;i<4;i++){
    const spot=tail[i]
    spot.material.opacity=power[i]*facing*(.49-.22*w.day)
    spot.visible=spot.material.opacity>.001&&!seat
   }
   lower.material.opacity=lo*facing*.32
   stop.material.opacity=(upper+lo*.83)*(.09+.13*(1-w.day))
   lower.visible=lo>.001&&!seat
   stop.visible=upper+lo>.001&&!seat
  }
  // Back away at the same framing to keep both lamp housings visible.
  // Keep the precipitation fade relative to the original orbit.
  const overhead=orbit&&!seat?sin(el)**4:mode<5?top:0
  const dolly=climate.qDolly.value=(24-10.72)*overhead*overhead
  camera.near=.018+.12*overhead*overhead
  if(mode===8){camera.position.set(2.77,.68,1.92);camera.lookAt(.905,.383,1.475);camera.fov=27}
  else if(seat){
   const [x,y,z,heading,pitch,width]=seat
   const yaw=(orbit?.az??heading)*rad,tilt=(orbit?.el??pitch)*rad
   camera.position.set(x,y,z)
   camera.lookAt(x+sin(yaw)*cos(tilt),y+sin(tilt),z+cos(yaw)*cos(tilt))
   camera.fov=2*Math.atan(width/camera.aspect)/rad
  }else{
   const r=10.72+dolly
   camera.position.set(cx+r*cos(el)*sin(az),cy+r*sin(el),cz+r*cos(el)*cos(az))
   // Elevation tangent stays defined at the zenith, where world up cannot fix roll.
   camera.up.set(-sin(el)*sin(az),cos(el),-sin(el)*cos(az))
   camera.lookAt(cx,cy,cz)
   camera.up.set(0,1,0)
   camera.fov=2*Math.atan(span/(2*r))/rad
  }
  dome.position.copy(camera.position)
  if(zoom){
   const {width,height}=canvas
   camera.setViewOffset(width,height,width*zoom.x,height*zoom.y,width/zoom.scale,height/zoom.scale)
  }else if(camera.view?.enabled)camera.clearViewOffset()
  else camera.updateProjectionMatrix()
  paint(key,animated)
 }
 // Queue driver work before constructing the winter mesh. Only precompile
 // when the driver supports asynchronous program checks.
 if(renderer.extensions.has('KHR_parallel_shader_compile')){
  const w=initialLighting()
  lighting({...w,depth:0},0,0,0,0)
  const programs=renderer.compileAsync(scene,camera)
  if(w.depth>.01)layer=sheet()
  await programs
  signal.throwIfAborted()
 }
 return {dispose,render,resize(w,h){if(canvas.width!==w||canvas.height!==h){cached="";renderer.setSize(w,h,false)}camera.aspect=w/h}}
 }catch(e){dispose();throw e}
}
const keys=['driver_door','rear_left_door','front_pass_door','rear_right_door','trunk']
function read(states,p){
let state=(key,domain='binary_sensor')=>states[domain+'.'+p+'_'+key]?.state
let value=k=>{let v=state(k,'sensor');return v!=null&&v!==''&&Number.isFinite(+v)?max(0,+v):null}
let sp=value('speed')??value('gnss_speed'),rpm=value('rpm'),guard=state('guard'),lost=state('connection')==='off'
let doors=keys.map(k=>+(state(k)==='on')),top=max(...doors.slice(2,4)),rear=doors[4]*(1-top),light=+(guard==='off'),on=+(rpm>0),speed=lost?0:sp||0
let hood=+(state('hood')==='on')
let missing=keys.concat('guard','hood').some(k=>!['on','off'].includes(state(k)))||rpm===null||sp===null
let label=lost?'Нет связи':missing?'Данные неполные':speed>0?Math.round(speed)+' км/ч':on?'Двигатель работает':light?'Снята с охраны':'Под охраной'
return {values:[...doors,light,lost?0:on,+(speed>0),top,rear,max(...doors,light,on),hood],speed,sp,rpm,label,lost:lost||missing}}
// A restart can reset last_changed even while the engine is still off.
// Only consult the recorder when the current state cannot resolve both tiers.
function zeroSince(rows,fallback){
 let start=fallback
 for(let i=rows.length-1;i>=0;i--){
  const v=rows[i].state
  if(v==='unknown'||v==='unavailable'||v==null||v==='')continue
  if(+v!==0)break
  const when=Date.parse(rows[i].last_changed||rows[i].last_updated)
  if(when>0)start=start?min(when,start):when
 }
 return start
}
function weather(h,p,now=Date.now()){
 const sun=h.states['sun.sun'],attr=sun?.attributes||{},id='sensor.'+p+'_rpm'
 const zone=h.config?.time_zone||'Europe/Moscow'
 const parts=new Intl.DateTimeFormat('en-GB',{month:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:zone}).formatToParts(new Date(now))
 const n=k=>+parts.find(i=>i.type===k).value
 const hour=n('hour')+n('minute')/60
 const elevation=Number.isFinite(attr.elevation)?attr.elevation:sun?.state==='below_horizon'?-18:32*cos((hour-12.5)*PI/12)
 const azimuth=Number.isFinite(attr.azimuth)?attr.azimuth:hour*15
 const last=Date.parse(h.states[id]?.last_changed)||0
 const season=Math.floor((n('month')%12)/3)
 return {season,winter:season===0,elevation,azimuth,last,id}
}
function illumination(c,sim,active,now=Date.now()){
 const season=sim?.season??c.season??(c.winter?0:2),w=season===0
 const el=sim?.el??c.elevation
 const day=min(1,max(0,(el+9)/21))
 const amber=Math.exp(-((el-1)**2)/29)
 const hours=sim?sim.hours??0:c.last?(now-c.last)/3600000:0
 const depth=w&&!active&&c.snow!==false?(hours>(c.deep??24)?1:hours>(c.light??1)?.46:0):0
 return {season,winter:w,elevation:el,azimuth:sim?.el===1?258:sim?.el===31?163:c.azimuth,day:day*day*(3-2*day),amber,depth}
}
const scenarios={
 run:'Двигатель',drive:'Движение',unlock:'Снять с охраны',cabin:'Свет в салоне',
 front:'Фары',tail:'Задние фонари',fl:'Водительская',fr:'Передняя правая',
 rl:'Задняя левая',rr:'Задняя правая',hood:'Капот',gate:'Багажник'
}
 // Narrow horizontal strokes, squared counters and wide shoulders on the dial numerals.
 const glyph=[
 'M5 0H15Q20 0 20 5V13Q20 18 15 18H5Q0 18 0 13V5Q0 0 5 0Z',
 'M6 4L12 0V18',
 'M0 4Q0 0 5 0H15Q20 0 20 4V5Q20 9 15 9L5 10Q0 10 0 14V18H20',
 'M0 4Q0 0 5 0H15Q20 0 20 4Q20 9 15 9H7M15 9Q20 9 20 13Q20 18 15 18H5Q0 18 0 14',
 'M16 18V0H13L0 12V13H21',
 'M19 0H1L0 9Q1 7 6 7H15Q20 7 20 12V13Q20 18 15 18H5Q0 18 0 15',
 'M19 3Q19 0 14 0H5Q0 0 0 6V13Q0 18 5 18H15Q20 18 20 13Q20 8 15 8H5Q0 8 0 12',
 'M0 0H20L6 18',
 'M5 9Q0 9 0 4.5Q0 0 5 0H15Q20 0 20 4.5Q20 9 15 9H5Q0 9 0 13.5Q0 18 5 18H15Q20 18 20 13.5Q20 9 15 9',
 'M1 15Q1 18 6 18H15Q20 18 20 12V5Q20 0 15 0H5Q0 0 0 5Q0 10 5 10H15Q20 10 20 6']
// The speed scale changes pitch at 100 km/h. The needle uses exactly the printed divisions.
function qAngle(tach,n){
 if(tach)return (min(8000,max(0,n))/1000-4)*31.5
 return n<100?(max(0,n)-100)*1.23:(min(300,n)-100)*.615
}
function dashboardArt(){
 const point=(r,a)=>[+(r*sin(a*rad)).toFixed(2),+(-r*cos(a*rad)).toFixed(2)]
 const arc=(r,a,b)=>'M'+point(r,a)+' A'+r+' '+r+' 0 '+(b-a>180?1:0)+' 1 '+point(r,b)
 const line=(r,s,a)=>'M'+point(r,a)+'L'+point(s,a)
 const figures=(n,x,y,size,red=false)=>{
  const digits=String(n)
  const paths=Array.from(digits,(d,i)=>'<path transform="translate('+((i-(digits.length-1)/2)*27-10)+' -9)" d="'+glyph[d]+'"/>').join('')
  return `<g transform="translate(${x} ${y}) scale(${size/18*(size<10?(digits.length===3?.65:.79):1)} ${size/18})" fill="none" stroke-width="${size<10?3.7:3.3}" stroke-linejoin="round"><g stroke="#07070c" transform="translate(2 4)" opacity=".7">${paths}</g><g stroke="${red?'#ff263c':'#fffdf5'}">${paths}</g></g>`
 }
 function dial(tach,compact){
  const k=(tach?'r':'s')+(compact?'2':'1')
  let marks=''
  const count=tach?40:20
  for(let i=0;i<=count;i++){
   const major=tach?i%5===0:true
   const value=tach?i*200:i<=10?i*10:100+20*(i-10),a=qAngle(tach,value)
   const red=tach?value>=6600:[30,50,120].includes(value)
   if(tach&&i===0)continue
   if(major&&(tach||i%2===0))marks+='<path d="'+line(68,111,a)+'" stroke="#101016" stroke-width=".92" opacity=".92"/>'
   marks+='<path d="'+line(114,major?108:110,a)+'" stroke="'+(red?'#ff253e':'#fffcf5')+'" stroke-width="'+(major?1.65:1.02)+'"/>'
   if(!major||(!tach&&compact))continue
   const [x,y]=point(tach?89:(i%2===0?92:97),a)
   marks+=figures(tach?value/1000:value,x,y,tach?(compact?15:13.6):(i%2===0?7.55:5.65),tach&&value>=7000)
  }
  // Separate SVG roots let the compositor reuse the scale markings during zoom.
  return `<svg class="dial ${tach?'tach':'speed'} ${compact?'smallDials':'largeDials'}" viewBox="0 0 256 256">
  <g transform="translate(128 128)">
  <path d="${arc(123,-146,146)}" stroke="#030305" stroke-width="10" fill="none"/>
  <path d="${arc(123,-146,146)}" stroke="url(#chrome)" stroke-width="${compact?4:2.9}" fill="none"/>
  ${tach?'<path d="'+arc(123,87,126)+'" stroke="#ff102b" stroke-width="3.4" fill="none"/>':''}
  <path d="${arc(114,-144,144)}L${point(68,144)}A68 68 0 1 0 ${point(68,-144)}Z" fill="url(#silver)" stroke="#999" stroke-width=".6"/>
  <path d="${arc(114,-144,144)}L${point(68,144)}A68 68 0 1 0 ${point(68,-144)}Z" fill="url(#bevel)"/>
  <path d="${arc(111.5,-144,144)}" stroke="#fffef0" stroke-opacity=".27" stroke-width="5" fill="none"/>
  <path d="${arc(109,-144,144)}" stroke="#fffef0" stroke-opacity=".6" stroke-width=".65" fill="none"/>
  <path d="${arc(66,-145,145)}" stroke="#fffdf3" stroke-width="1.25" fill="none"/>
  ${marks}
  ${tach?`<path id="units${k}" d="M-77 90 A118 118 0 0 0 77 90" fill="none"/>
   <text font-size="${compact?12:9}" letter-spacing=".35"><textPath href="#units${k}" startOffset="${compact?50:69}%">1 / min x 1000</textPath></text>
   <text data-field="ready" x="${compact?0:-66}" y="${compact?98:69}" font-size="${compact?12:8.5}"></text>
   <text data-field="rev" y="${compact?15:49}" font-size="${compact?38:24}" font-weight="550" transform="scale(1.09 1)"></text>
   <text data-field="mode" y="${compact?35:63}" font-size="${compact?13:10.4}" letter-spacing=".25"></text>`:
   `<g data-field="spd" transform="skewX(-5) scale(1.13 1.28)" fill="none" stroke="#fffaf4" stroke-width="3.7" stroke-linejoin="round"><path/><path/><path/></g>
    <text y="28" font-size="${compact?14:10}">km/h</text>`}
  <g data-field="${tach?'rev':'spd'}Pointer" class="pointer">
   <path d="M-2 -56L-.9 -121H.9L2 -56Z" transform="rotate(-3)" fill="#000" opacity=".46"/>
   <path d="M-2.1 -56L-1 -124H1L2.1 -56Z" fill="#ff0028" stroke="#ff4053" stroke-width=".42"/>
  </g></g></svg>`
 }
 const pump='<path d="M-9 7h12M-8 7V-6q0-2 2-2h5q2 0 2 2V7M-8-2h9M1-1q3 0 3 3v2a1.8 1.8 0 0 0 3.6 0v-8L4-8M6-6v2h1" fill="none" stroke="currentColor" stroke-width="1.35"/>'
 const fuel=(x,y)=>`<g transform="translate(${x} ${y})">
  ${pump}<path d="M11 -5l6 5-6 5Z"/><text x="-46" y="9" font-size="10">0</text><text x="40" y="9" font-size="10">1/1</text>
  <path d="M-49 12H49" stroke="#fffcf4" stroke-width="1"/>
  <rect x="-49" y="14" width="98" height="4.6" fill="#999799"/><rect data-field="fuelBar" x="-49" y="14" width="98" height="4.6" fill="#fffbf2"/>
  <path d="M-24.5 14v5M0 14v5M24.5 14v5" stroke="#171618"/><text y="34" data-field="fuelMissing" font-size="12"></text>
 </g>`
 // Independent SVG viewports. Translate each tile directly between its two
 // centres, without scaling the screen (or counter-moving its status strip).
 const tile=(name,x,y,w,h,nx,ny)=>`<svg class="tile ${name}" viewBox="${x-w/2} ${y-h/2} ${w} ${h}"
  style="left:${(x-w/2)/8}%;top:${(y-h/2)*100/286}%;width:${w/8}%;--dx:${(nx-x)*100/w}%;--dy:${(ny-y)*100/h}%">`
 return `<button id="viewKey" type="button" title="Переключить вид приборной панели">
 <span id="cockpit" role="img" aria-label="Приборная панель Audi">
 <svg class="face" viewBox="0 0 800 286">
 <defs>
 <linearGradient id="chrome" x2=".28" y2="1"><stop stop-color="#fffef4"/><stop offset=".45" stop-color="#fffdf7"/><stop offset=".8" stop-color="#f8f2e7"/><stop offset="1" stop-color="#ccbfb5"/></linearGradient>
 <linearGradient id="silver" x1="0" y1=".9" x2="1" y2=".35"><stop stop-color="#e2dfd1"/><stop offset=".21" stop-color="#a1a39d"/><stop offset=".5" stop-color="#595c60"/><stop offset=".7" stop-color="#747677"/><stop offset="1" stop-color="#c5c6bf"/></linearGradient>
 <radialGradient id="bevel" gradientUnits="userSpaceOnUse" r="115" cx="0" cy="0"><stop offset=".585" stop-color="#040308" stop-opacity=".85"/><stop offset=".64" stop-color="#050409" stop-opacity=".55"/><stop offset=".81" stop-color="#111519" stop-opacity=".18"/><stop offset=".94" stop-color="#d8d8dc" stop-opacity=".11"/><stop offset="1" stop-color="#e3e3da" stop-opacity=".27"/></radialGradient>
 <linearGradient id="fadeLine"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".23" stop-color="#fff"/><stop offset=".77" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
 <linearGradient id="fuelPlate" x2="0" y2="1"><stop stop-color="#777774"/><stop offset="1" stop-color="#292e32"/></linearGradient>
 <linearGradient id="ribbon" x2="0" y2="1"><stop stop-color="#111119"/><stop offset="1" stop-color="#656363"/></linearGradient>
 <linearGradient id="active" x2="0" y2="1"><stop stop-color="#310914"/><stop offset="1" stop-color="#df0627"/></linearGradient>
 <radialGradient id="lcd" cx=".5" cy=".65" r=".72"><stop stop-color="#101017"/><stop offset="1" stop-color="#040408"/></radialGradient>
 </defs>
 <rect width="800" height="286" fill="#030305"/>
 <path fill="url(#lcd)" d="M8 121Q2 104 21 86Q86 11 171 8Q390 1 628 8Q718 11 779 86Q798 104 792 121L739 244Q725 275 643 277Q400 285 157 277Q75 275 61 244Z"/>
 </svg>
 <svg class="display" viewBox="0 0 800 286">
 <g class="largeDials">${fuel(162,138)}</g>
 <g class="compactArt">
 <path class="fuelPlate" d="M69 56L112 32H192Q197 32 197 38L201 151L190 162Q144 122 98 162L82 151Z" fill="url(#fuelPlate)" stroke="#c6c3bb" stroke-width="1.1"/>
 <svg x="438" y="106" width="118" height="70" viewBox="58 82 706 420" overflow="hidden" style="mix-blend-mode:screen;filter:contrast(1.09)">
  <defs><clipPath id="clusterCarShape" clipPathUnits="userSpaceOnUse"><path d="M68 345L73 312L81 292Q95 252 126 237L214 209Q210 190 229 179Q246 168 260 176L313 124Q332 105 371 102Q520 81 635 98Q677 102 697 148L723 209Q741 222 746 254Q769 286 745 385Q741 432 711 431L685 409L605 436Q588 498 565 494L546 468L520 454L127 444L72 421Z"/></clipPath></defs>
  <image clip-path="url(#clusterCarShape)" id="carMini" width="802" height="518" href="${mini}"/>
 </svg>
 </g>
 </svg>
 ${tile('fuelGauge',137,100,128,64,284,94)}
 ${fuel(137,90)}
 </svg>
 ${tile('enginePanel',497,199,144,60,514,92)}
 <g transform="translate(497 0)">
 <g stroke="#fff9ee" fill="none" stroke-width="1.65" transform="translate(-56 181)"><path d="M0 7h4l3-3h7l3 3h2v7h-3l-2-2H8l-1 2H4V7M10 4V1M6 1h8M1 5v8"/></g>
 <text x="56" y="195" text-anchor="end" font-size="14" data-field="temperature"></text>
 <rect x="-56" y="199" width="112" height="4.8" fill="#858485"/><rect x="-56" y="199" width="112" height="4.8" fill="#fff9ed" data-field="heatBar"/>
 <path d="M-42 199v5M-14 199v5M14 199v5M42 199v5" stroke="#111113"/>
 ${[60,90,120,150].map((n,i)=>'<text x="'+(-42+28*i)+'" y="217" font-size="12.2">'+n+'</text>').join('')}
 </g>
 </svg>
 <svg class="statusStrip" viewBox="0 0 800 64">
 <g class="annunciators" transform="translate(254 36)">
  <g data-field="lights" transform="translate(10 -14)" fill="none" stroke="#90ff62" stroke-width="1.6"><path d="M-3 -4Q-9 0-3 4H-2V-4ZM3 -4Q9 0 3 4H2V-4ZM-6 -4l-4 -2M-7 0h-4M-6 4l-4 2M6 -4l4 -2M7 0h4M6 4l4 2"/></g>
  <g data-field="brake" transform="translate(87 -14)" color="#ff394b"><path d="M-9-7Q-15 0-9 7M9-7Q15 0 9 7" fill="none" stroke="currentColor" stroke-width="1.7"/><circle r="8" fill="none" stroke="currentColor" stroke-width="1.7"/><text fill="currentColor" y="5" font-size="14" font-weight="650">P</text></g>
  <g class="demoOnly" transform="translate(219 -14)" fill="none" stroke="#ffe555" stroke-width="2.1"><path d="M-6 -7Q-12 0-6 6H6Q12 0 6-7M0-5V1M0 3V5M-6 8H6"/></g>
  <rect width="292" height="23" fill="url(#ribbon)"/><rect width="73" height="23" fill="url(#active)"/>
  <path d="M73 1V23M101 1V23M235 1V23M265 1V23M0 23H292" fill="none" stroke="#f8f2e8" stroke-opacity=".76" stroke-width=".8"/>
  <g transform="translate(14 12) scale(.87)">${pump}</g>
  <text data-field="volume" x="47" y="17" font-size="13.2"></text>
  <path data-field="alarm" d="M87 4L79 19H95ZM87 9V14M87 16V17" fill="none" stroke="currentColor" stroke-width="1.1"/>
  <path d="M121 8a6 6 0 1 0 0 8M116 9l5 3-5 3Z" stroke="currentColor" fill="none" stroke-width="1.5"/>
  <text x="177" y="17" font-size="13" data-field="statusText"></text>
  <path d="M242 5h7v14h-7ZM244 17h3M252 17h1M252 14h2M252 11h3M252 8h4M252 5h5" stroke="currentColor" fill="none"/>
  <path data-field="gps" d="M278 4L272 19L278 15L284 19Z" fill="none" stroke-width="1.2" stroke="currentColor"/>
 </g>
 </svg>
 <svg class="display" viewBox="0 0 800 286">
 <g class="dateBlock">
  <text x="400" y="103" font-size="17">Дата и время</text>
  <rect x="311" y="109" width="178" height="1" fill="url(#fadeLine)"/>
  <g data-field="satellite" transform="translate(355 138)" fill="none" stroke="currentColor" stroke-width="1.3">
   <path d="M-6 -6L6 6Q-1 9-5 5Q-9 1-6-6ZM0 0L6-6M-3-5L6-6L5 3"/><circle cx="6" cy="-6" r="1" fill="currentColor"/>
  </g>
  <text x="410" y="147" font-size="27" data-field="time"></text>
  <text x="400" y="169" font-size="17" data-field="day"></text>
  <text x="400" y="190" font-size="17" data-field="date"></text>
 </g>
 </svg>
 ${tile('readings',400,254,400,64,400,153)}
 <path class="baseLine" d="M268 231H532" stroke="#faf5eb" stroke-width="1.4"/>
 <g font-size="17" font-weight="550">
  <g class="baseL">
   <text x="345" y="248"><tspan data-field="odo"></tspan><tspan font-size="11"> км</tspan></text>
   <g class="demoOnly" fill="#ff112e" transform="translate(310 259)"><circle cy="-7" r="3"/><path d="M-4 2Q-4-4 0-4Q5-4 4 2L5 9H2L1 4H-1L-2 9H-5Z"/><path d="M-7 5L6-7M-7 3Q0-1 7 3" fill="none" stroke="#ff4547" stroke-width="1.8"/></g>
   <text x="345" y="267" data-field="time"></text>
  </g>
  <g class="baseR">
   <g data-field="motor" class="engineMark" transform="translate(409 235)" fill="none" stroke="#fff9ee" stroke-width="1.55"><path d="M0 7h4l3-3h7l3 3h2v7h-3l-2-2H8l-1 2H4V7M10 4V1M6 1h8M1 5v8"/></g>
   <g class="batteryMark" transform="translate(409 237)" stroke="#fff9ee" fill="none" stroke-width="1.45"><path d="M1 1h18v11H1ZM3-1h4M13-1h4M4 6h4M12 6h4M14 4v4"/></g><text x="466" y="248" class="tripMain" data-field="trip"></text><text x="466" y="248" class="volts" data-field="volts"></text>
   <path data-field="ice" transform="translate(413 261)" d="M0-7V7M-6-3.5L6 3.5M-6 3.5L6-3.5M0-4L3-6M0-4L-3-6M0 4L3 6M0 4L-3 6M-4 2.4L-4 5M4-2.4L4-5M-4-2.4L-4-5M4 2.4L4 5" stroke="#fff9ee" stroke-width="1.25" fill="none"/>
   <text x="466" y="267" data-field="outdoor"></text>
  </g>
 </g>
 </svg>
 ${dial(true,false)}${dial(false,false)}${dial(true,true)}${dial(false,true)}
 </span></button>`
}
function instrumentValues(h,p,fuelId,toFullId){
 const raw=id=>h.states[id]?.state
 const num=(id,lo=0,hi=Infinity)=>{
  const v=raw(id)
  return typeof v==='string'&&v.trim()!==''&&Number.isFinite(+v)&&+v>=lo&&+v<=hi?+v:null
 }
 const id='sensor.'+p+'_',flag=k=>raw('binary_sensor.'+p+'_'+k)
 const lost=['off','unavailable','unknown'].includes(flag('connection'))
 return {spd:lost?null:num(id+'speed')??num(id+'gnss_speed'),rev:lost?null:num(id+'rpm'),
  odo:num(id+'odometer'),fuel:num(fuelId,0,100),litres:num(id+'fuel_level'),toFull:num(toFullId),temp:num(id+'engine_temperature',-100,250),
  volts:num(id+'battery_voltage',0,40),outside:num(id+'outside_temperature',-90,80),brake:!lost&&flag('parking_brake')==='on',
  alarm:!lost&&flag('alarm')==='on',guard:flag('guard'),lost,gps:!lost&&flag('gps')==='on',
  zone:h.config?.time_zone||'Europe/Moscow'}
}
let clusterMinute,clusterZone,clockFields
function clockValues(zone,now){
 const minute=Math.floor(now/60000)
 if(clusterMinute!==minute||zone!==clusterZone){
  const parts=new Intl.DateTimeFormat('ru-RU',{timeZone:zone,weekday:'long',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now))
  const f=k=>parts.find(t=>t.type===k).value,d=f('weekday')
  clockFields={time:f('hour')+':'+f('minute'),day:d[0].toUpperCase()+d.slice(1),date:[f('day'),f('month'),f('year')].join('.')}
  clusterMinute=minute;clusterZone=zone
 }
 return clockFields
}
function drawPanel(svg,v,sim){
 let {spd,rev,odo,temp,fuel,litres,toFull,outside,brake,alarm,guard,lost,gps,volts}=v
 const clock=clockValues(v.zone,Date.now())
 const lights=!!(sim&&(sim.front??sim.unlock))
 if(sim){
  spd=sim.drive?sim.speed:0;rev=sim.drive?Math.round(960+spd*31):sim.run?820:0
  brake=!sim.drive;temp=sim.run?90:temp;outside=-1.5;gps=true;alarm=false
 }
 const key=[spd,rev,odo,temp,fuel,litres,toFull,volts,outside,brake,alarm,guard,lost,gps,lights,!!sim,clock.time,clock.date].join('|')
 if(svg.lastValues===key)return
 svg.lastValues=key
 const nodes=svg.fields??={}
 const each=(k,fn)=>(nodes[k]??=svg.querySelectorAll('[data-field="'+k+'"]')).forEach(fn)
 const show=(k,text)=>each(k,e=>{if(e.textContent!==text)e.textContent=text})
 const visible=(k,b)=>each(k,e=>e.style.visibility=b?'visible':'hidden')
 const fmt=(n,u='',digits=0)=>n==null?'—':n.toFixed(digits).replace('-', '−').replace('.',',')+u
 const clamp=n=>min(1,max(0,n))
 svg.classList.toggle('simulation',!!sim)
 for(const [id,n] of [['spd',spd],['rev',rev]]){
  each(id+'Pointer',e=>{
   e.style.opacity=n==null?0:1
   if(n!=null)e.style.transform='rotate('+qAngle(id==='rev',n)+'deg)'
  })
 }
 const digits=spd==null?'—':String(Math.min(999,Math.round(spd)))
 each('spd',e=>Array.from(e.children).forEach((path,i)=>{
  path.setAttribute('d',digits[i]==='—'?'M0 9H20':glyph[digits[i]]||'')
  path.setAttribute('transform','translate('+((i-(digits.length-1)/2)*27-10)+' -10)')
 }))
 show('volts',fmt(volts,' В',1))
 show('rev',sim?(sim.drive?'D':'P'):fmt(rev))
 show('mode',sim?'COMFORT':'об/мин')
 show('ready',rev>0?'READY':'')
 show('odo',fmt(odo))
 show('temperature',fmt(temp,' °C'))
 show('trip',sim?'123,4 км':fmt(temp,' °C'))
 show('outdoor',outside==null?'— °C':fmt(outside,' °C',1))
 const refill=fmt(toFull,' л',toFull!=null&&!Number.isInteger(toFull)?1:0)
 show('volume',toFull>0?'+'+refill:refill)
 each('volume',e=>e.setAttribute('font-size',refill.length>4?'11.4':'13.2'))
 show('statusText',sim?'Тест · Audi Q5L':lost?'Нет связи':alarm?'Тревога':spd>0?'В движении':rev>0?'Мотор запущен':guard==='on'?'Под охраной':guard==='off'?'Без охраны':'Audi Q5L')
 for(const [k,val] of Object.entries(clock))show(k,val)
 for(const [k,state] of Object.entries({brake,lights,motor:!sim,ice:outside!=null&&outside<=4,satellite:gps}))visible(k,state)
 each('alarm',e=>e.style.stroke=alarm?'#ff273b':'currentColor')
 each('gps',e=>e.style.opacity=gps?1:.4)
 each('fuelBar',e=>e.style.transform='scaleX('+(fuel==null?0:clamp(fuel/100))+')')
 show('fuelMissing',fuel==null?'—':'')
 each('heatBar',e=>e.style.transform='scaleX('+(temp==null?0:clamp((temp-45)/120))+')')
 const label=(sim?'Тестовые данные. ':'')+'Скорость '+fmt(spd,' км/ч')+', обороты '+fmt(rev,' об/мин')+', пробег '+fmt(odo,' км')+', топливо '+(fuel==null?fmt(litres,' л'):fmt(fuel,' %'))+', до полного бака '+refill+', температура двигателя '+fmt(temp,' °C')+', снаружи '+fmt(outside,' °C',1)+', '+clock.time
 svg.setAttribute('aria-label',label)
 svg.parentElement.title=label+' · Нажмите, чтобы сменить вид'
}


class Q5L extends HTMLElement{
static getConfigElement(){return document.createElement('audi-q5l-editor')}
static getStubConfig(hass){return defaultConfig(hass)}
constructor(){
super();let el=this.attachShadow({mode:'open'})
el.innerHTML=`<style>
:host{display:block;min-width:0}ha-card{container-type:inline-size;display:block;overflow:hidden;position:relative;background:radial-gradient(ellipse at 50% 49%,#fafbfc 0%,#e1e6ec 60%,#c9d1db 110%);color:#18222d;border:0;border-radius:22px;isolation:isolate}
canvas{display:block;width:100%;height:auto;aspect-ratio:1.78}
header{display:flex;align-items:center;justify-content:space-between;position:absolute;top:15px;left:5%;right:5%;gap:8px;pointer-events:none}
strong{font:600 clamp(17px,2.4vw,23px)/1.2 system-ui;letter-spacing:-.045em}
header span{display:flex;align-items:center;gap:7px;font:500 12px system-ui}
header span:before{content:'';width:7px;height:7px;background:var(--dot,#23836b);border-radius:50%}
footer{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;padding:0 8px 14px}
footer button:nth-child(5){order:9}
footer button:nth-child(n+6){background:#b4c6d555}
header{z-index:2}
@container(max-width:640px){footer{display:grid;grid-template-columns:repeat(4,1fr)}button{padding:7px 2px!important}}
button{color:#34404d;background:#ffffff63;border:none;padding:7px 12px;font:500 12px system-ui;border-radius:20px;cursor:pointer}
button[aria-pressed=true]{color:white;background:#202933}
small{position:absolute;top:44%;left:5%;right:5%;text-align:center;color:#58657a;font:500 13px system-ui}small:empty{display:none}
@media(max-width:540px){canvas{aspect-ratio:1.64}header{top:12px}button{padding:7px clamp(4px,1.9vw,10px)}}
footer{padding-bottom:9px}
[hidden]{display:none!important}
button,label{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#model,#viewKey{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
#model{position:relative;display:block;padding:0!important;margin:46px 0 0;width:100%;border-radius:0;background:transparent}
@media(max-width:540px){#model{margin-top:42px}}
#model{touch-action:pan-y;cursor:grab}
#model[aria-expanded=true]{touch-action:none}
#model:active{cursor:grabbing}
#model:focus-visible{outline:2px solid #78bcff;outline-offset:-3px}
#model canvas,small{pointer-events:none}
#lab{display:grid;grid-template-rows:1fr;transition:grid-template-rows .32s ease,opacity .22s}
#lab>div{overflow:hidden;min-height:0}
#lab[inert]{grid-template-rows:0fr;visibility:hidden;opacity:0;transition:grid-template-rows .32s ease,opacity .2s,visibility 0s .32s}
#lab>div{background:#e1e6ec;color:#18222d}
#angles{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;margin-bottom:10px}
#angles button{min-height:36px;padding:5px 2px;background:#ffffffa8}
#angles button[aria-pressed=true]{background:#1767bd}
@container(max-width:540px){#angles{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(prefers-reduced-motion:reduce){#lab,#lab[inert]{transition:none}}
#check{border-radius:0;background:transparent;display:flex;align-items:center;justify-content:center;gap:8px;min-height:40px;width:calc(100% - 24px);margin:0 12px;border-top:1px solid #2937441a;color:#32485f;font-weight:600}
#check:after{content:'';width:6px;height:6px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:translateY(-2px) rotate(45deg)}
#check[aria-expanded=true]{color:#145893}
#check[aria-expanded=true]:after{transform:translateY(2px) rotate(225deg)}
#panel{padding:0 10px 12px;font:500 12px/1.2 system-ui}
#panel p{font-size:11px;text-align:center;margin:0 0 10px;color:#46586a}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.grid label,.pace{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:0 10px;min-height:40px;border-radius:12px;background:#ffffff8c;cursor:pointer}
.grid input{appearance:none;-webkit-appearance:none;flex:none;margin:0;width:32px;height:19px;border-radius:20px;background:#a0acba;transition:background .16s;cursor:pointer}
.grid input:before{content:'';display:block;width:15px;height:15px;border-radius:50%;background:white;margin:2px;box-shadow:0 1px 3px #16283a38;transition:transform .16s}
.grid input:checked{background:#1767bd}
.grid input:checked:before{transform:translateX(13px)}
.grid label:has(input:checked){background:#e2f0ff;color:#0a488e}
.pace,#clear{margin-top:6px}
.pace input{flex:1;min-width:0;accent-color:#1767bd}
output{min-width:54px;text-align:right;font-variant-numeric:tabular-nums}
#clear{width:100%;min-height:36px}
@container(max-width:325px){.grid label{font-size:11px;padding:0 6px}}
@container(min-width:625px){.grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
.weather{display:grid;gap:4px;padding-top:8px}
.weather div{display:flex;align-items:center;gap:4px}
.weather b{width:63px;font-weight:550;color:#384b60}
.weather button{flex:1;min-height:33px;padding:5px 1px}
.weather button[aria-pressed=true]{background:#1767bd}
.weather button:disabled{opacity:.5;cursor:default}
#cluster{contain:layout paint;display:flow-root;overflow:hidden;overflow:clip;background:#040406;color:#fafafa}
footer{padding-top:10px}
#views{display:flex;justify-content:center;gap:0;border-top:1px solid #ffffff15;background:linear-gradient(#131419,#090a0d)}
#views button{position:relative;flex:1 1 0;padding:0 2px!important;white-space:nowrap;min-width:0;font:550 clamp(11px,3.35cqw,13px)/1.2 system-ui;min-height:44px;border-radius:0;color:#b8c0cb;background:none}
@media(prefers-reduced-motion:no-preference){#views button:not([hidden]){animation:revealTabs .21s ease-out}}
@keyframes revealTabs{from{opacity:0}to{opacity:1}}
#views button:focus-visible{outline:2px solid #78bcff;outline-offset:-2px}
#combined,#journal{background:#101116;color:#f6f7fa;--primary-text-color:#f6f7fa;--secondary-text-color:#b9c3cf;--primary-color:#7dc3ff;--ha-card-background:#101116;--ha-card-border-width:0px;--ha-card-border-radius:0px;--ha-card-box-shadow:none;--success-color:#4bc987;--error-color:#ff696e;--warning-color:#ffb655}
#journal{font:14px/1.45 system-ui}
#journal>q5l-audi-activity-card{display:block}
#views button[aria-pressed=true]{color:#fff}
#views button:before{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(transparent 25%,#da113322);opacity:0;transition:opacity .25s}
#views button[aria-pressed=true]:before{opacity:1}
#navigator{font:13px/1.45 system-ui;text-align:center}
#viewKey{display:block;width:100%;margin:0;padding:0!important;background:#040406;border-radius:0;line-height:0;cursor:pointer}
#viewKey:focus-visible{outline:2px solid #78bcff;outline-offset:-3px}
#cockpit{display:block;width:100%;aspect-ratio:800/286;color:#fffaf4;fill:currentColor;text-anchor:middle;font:500 16px system-ui,sans-serif;font-variant-numeric:tabular-nums;user-select:none;pointer-events:none}
#cockpit .face,#cockpit .display{position:absolute;inset:0;width:100%;height:100%}
#cockpit .face{transform:translateZ(0)}
#cockpit text{text-shadow:0 0 2px #fff1d83b}
#cockpit .pointer{transform-origin:0 0;transition:transform .47s cubic-bezier(.2,.8,.36,1),opacity .15s}
#cockpit rect[data-field]{transform-box:fill-box;transform-origin:left center;transition:transform .5s}
#cockpit:not(.simulation) .demoOnly{display:none}
#cluster{--glide:460ms cubic-bezier(.37,0,.28,1)}
/* All five layouts share the same 800 x 286 coordinate system. */
#viewKey{position:relative;overflow:hidden;height:0;padding-bottom:35.75%!important}
#cockpit{position:absolute;top:0;left:0}
#cockpit .statusStrip{position:absolute;top:0;left:0;width:100%}
#tray{position:relative;transform:translate3d(0,0,0);transition:transform var(--glide),margin-bottom var(--glide)}
#viewKey.short+#tray{transform:translate3d(0,-12.5147cqw,0);margin-bottom:-12.5147%}
#cockpit .tile{position:absolute;transform-origin:center;transform:translate3d(0,0,0) scale(1);transition:transform var(--glide)}
#cockpit.navigation .tile{transform:translate3d(var(--dx),var(--dy),0) scale(1.17647)}
#cockpit :is(.baseL,.baseR,.baseLine){transition:transform var(--glide)}
#cockpit :is(.largeDials,.smallDials){transition:transform var(--glide),opacity .18s linear .14s}
#cockpit.compact .largeDials,#cockpit:not(.compact) .smallDials{opacity:0}
#cockpit :is(.dateBlock,.compactArt,.fuelGauge,.enginePanel),#cockpit g.largeDials>g:last-child{transition:transform var(--glide),opacity .18s .3s}
#cockpit .dial>g>text{transition:opacity .15s .26s}
#cockpit.compact .dial.largeDials>g>text,#cockpit:not(.compact) .dial.smallDials>g>text{opacity:0;transition:opacity .13s}
#cockpit.navigation :is(.dateBlock,.compactArt),#cockpit:not(.compact) :is(.fuelGauge,.compactArt,.enginePanel),#cockpit.compact g.largeDials>g:last-child{opacity:0;transition:transform var(--glide),opacity .11s}
/* Centres in screen units: (162,147) -> (144,203) or (100,93), mirrored on the right. */
.dial{position:absolute;width:32%;top:6.64336%;transform-origin:center;transform:translate3d(0,0,0) scale(1)}
.tach{left:4.25%;--shift:-7.03125%;--outer:-24.21875%}
.speed{right:4.25%;--shift:7.03125%;--outer:24.21875%}
.compact .dial{transform:translate3d(var(--shift),21.875%,0) scale(.509)}
.navigation .dial{transform:translate3d(var(--outer),-21.09375%,0) scale(.599)}
#cockpit .baseLine{transform-origin:400px 231px}
#drawer{position:relative;contain:layout paint;height:0;overflow:hidden;overflow:clip;background:#101116;transition:height var(--glide)}
#drawer>*{position:absolute;inset:0 0 auto;min-width:0;display:flow-root;opacity:1;transform:translateY(0);transition:opacity .26s ease-out .09s,transform var(--glide)}
#drawer>[inert]{pointer-events:none;opacity:0;visibility:hidden;transform:translateY(7px);transition:opacity .17s ease-in,transform .25s,visibility 0s .17s}
#drawer:not(.open)>[inert]{transition:opacity .32s ease-in,transform var(--glide),visibility 0s .32s}
#drawer,footer,#check,#panel{overflow-anchor:none}
#views{position:relative}
#views button,footer button{transition:color .26s,background-color .26s}
#views:after{content:'';position:absolute;left:0;top:0;width:1px;height:2px;background:#ff2846;pointer-events:none;transform-origin:0 0;transform:var(--indicator,scaleX(0));transition:transform var(--glide)}
@media(prefers-reduced-motion:reduce){#cluster *,#views:after,#views button:before,footer button{transition:none!important}}
#cockpit.compact .dateBlock{transform:translate(-77px)}
#cockpit.compact .baseLine{transform:scaleX(1.43)}
#cockpit.compact .baseL{transform:translate(-12px)}
#cockpit.compact .baseR{transform:translate(12px)}

#cockpit :is(.volts,.batteryMark,.tripMain,.engineMark){transition:opacity .18s .16s}
#cockpit:not(.compact) .volts,#cockpit:not(.compact) .batteryMark,#cockpit.compact:not(.simulation) .tripMain,#cockpit.compact .engineMark,#cockpit.simulation .volts,#cockpit.simulation .batteryMark{opacity:0;transition-delay:0s}
@container(max-width:480px){
 #cockpit .dateBlock text:not([data-field="time"]),#cockpit .baseL text,#cockpit .baseR text{font-size:18px}
 #cockpit [data-field="statusText"]{font-size:14px}
}

#combined{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid #8892a233}
#combined>*{min-width:0;display:block}
#combined>*+*{border-left:1px solid #8892a233}
@container(max-width:680px){#combined{grid-template-columns:minmax(0,1fr)}#combined>*+*{border:0;border-top:1px solid #8892a233}}

</style><ha-card><header><strong>Audi Q5L</strong><span role="status"></span></header><button id="model" type="button" aria-pressed="false" aria-expanded="false" aria-controls="panel" title="Колесо или два пальца — масштаб, перетащить — повернуть, нажать — демо, удерживать — проверка сценариев"><canvas aria-hidden="true"></canvas></button><small></small>
<div id="lab" inert><div><button id="check" aria-expanded="false" aria-controls="panel">Проверка сценариев</button>
<section id="panel">
<p>Тест приборки и 3D · Без команд машине</p>
<div id="angles" role="group" aria-label="Ракурс автомобиля">${testCameras.map(([id,label])=>`<button type="button" data-camera="${id}" aria-pressed="false">${label}</button>`).join('')}</div>
<div class="grid">${Object.entries(scenarios).map(([k,name])=>'<label>'+name+'<input type="checkbox" role="switch" name="'+k+'"></label>').join('')}</div>
<label class="pace" hidden>Скорость<input type="range" min="5" max="30" step="5" value="25" aria-label="Скорость, км/ч"><output>25 км/ч</output></label>
<div class="weather">
<div role="group" aria-label="Сезон"><b>Сезон</b><button data-season="0">Зима</button><button data-season="1">Весна</button><button data-season="2">Лето</button><button data-season="3">Осень</button></div>
<div role="group" aria-label="Освещение"><b>Свет</b><button data-el="31">День</button><button data-el="1">Закат</button><button data-el="-22">Ночь</button></div>
<div role="group" aria-label="Время стоянки"><b>Стоянка</b><button data-hours="0">До 1 ч</button><button data-hours="3">От 1 ч</button><button data-hours="27">От 24 ч</button></div>
</div>
<button id="clear">Сбросить тест</button>
</section></div></div>
<div id="cluster">${dashboardArt()}
<div id="tray"><div id="views" role="group" aria-label="Вид приборной панели">
<button>Шкалы</button><button>Компакт</button><button>Карта</button><button>Диагностика</button><button>Журнал</button></div>
<div id="drawer"><div id="navigator" inert></div><div id="combined" inert></div><div id="journal" inert></div></div></div></div><footer hidden>${['Авто','Под углом','Сзади ¾','Сверху','Демо','Салон','Мотор','Багажник'].map((l,i)=>'<button aria-pressed="'+(i===0)+'">'+l+'</button>').join('')}</footer>
</ha-card>`
this.instruments=el.querySelector('#cockpit')
const changeView=el.querySelector('#viewKey')
const nav=el.querySelector('#navigator'),views=el.querySelector('#views')
const choices=[...views.children]
this.configureMap=cfg=>{
 const next=cfg?.type==='custom:audi-route-map'&&cfg.entity?cfg:null
 if(next===this.mapCfg)return
 this.mapCfg=next
 this.routeCard=null
 nav.replaceChildren()
}
const mount=async cfg=>{
 if(this.routeCard){
  if(this.ha)this.routeCard.hass=this.ha
  return
 }
 nav.textContent='Загружаю карту…'
 const timer=setTimeout(()=>{if(!this.routeCard&&cfg===this.mapCfg)nav.textContent='Карта недоступна. Обновите страницу.'},10000)
 try{
  if(!customElements.get('q5l-audi-route-map'))await customElements.whenDefined('q5l-audi-route-map')
  if(this.instrumentView!==3||cfg!==this.mapCfg||this.routeCard)return
  const map=document.createElement('q5l-audi-route-map')
  map.setConfig({...cfg,cockpit:true})
  nav.replaceChildren(map)
  if(this.ha)map.hass=this.ha
  this.routeCard=map
 }catch(e){nav.textContent='Не удалось загрузить карту';console.error(e)}
 finally{clearTimeout(timer)}
}
const journal=el.querySelector('#journal')
this.combined=el.querySelector('#combined')
this.configurePanels=c=>{
 this.childConfigs=c.cards||[]
 this.childrenHA=[]
 this.combined.replaceChildren()
 this.logCfg=c.journal?.type==='custom:audi-activity-card'?c.journal:null
 this.logCard=null
 journal.replaceChildren()
 this.mainViews=this.mapCfg?[1,2,3]:[1,2]
 this.detailViews=[]
 if(this.childConfigs.length)this.detailViews.push(4)
 if(this.logCfg)this.detailViews.push(5)
}
const mountLog=cfg=>{
 if(!this.logCard){
  const card=document.createElement('q5l-audi-activity-card')
  card.setConfig(cfg);this.logCard=card
 }
 if(this.ha)this.logCard.hass=this.ha
 if(this.logCard.parentNode!==journal)journal.replaceChildren(this.logCard)
}
// The panels keep their natural size, independent of the animated clipping box.
// A content update (map, journal or nested card) only retargets the active panel.
const panels=[nav,this.combined,journal]
this.drawer=el.querySelector('#drawer')
this.updateLayout=()=>{
 if(!this.isConnected||!this.instrumentView)return
 const panel=panels[this.instrumentView-3],button=choices[this.instrumentView-1]
 const height=panel?panel.offsetHeight:0
 const width=button.offsetWidth,x=button.offsetLeft+width*.12,y=button.offsetTop+button.offsetHeight-2
 if(!width&&!views.hidden)return
 this.drawer.style.height=height+'px'
 views.style.setProperty('--indicator','translate('+x+'px,'+y+'px) scaleX('+width*.76+')')
}
this.layoutObserver=new ResizeObserver(this.updateLayout)
this.observeLayout=()=>{
 this.layoutObserver.disconnect()
 if(!this.isConnected)return
 this.layoutObserver.observe(views)
 const panel=panels[this.instrumentView-3]
 if(panel)this.layoutObserver.observe(panel,{box:'border-box'})
 this.updateLayout()
}
const cycle=()=>this.modes[(this.modes.indexOf(this.instrumentView)+1)%this.modes.length]
this.applyView=(n=this.options.initial_view)=>{
 const details=n>=4&&this.detailViews.length>0
 this.modes=details?this.detailViews:this.mainViews
 this.instrumentView=n=this.modes.includes(n)?n:this.modes[0]
 if(!details)this.lastMain=n
 views.setAttribute('aria-label',details?'Данные автомобиля':'Вид приборной панели')
 choices.forEach((b,i)=>{
  b.hidden=!this.modes.includes(i+1)
  b.setAttribute('aria-pressed',String(n===i+1))
 })
 this.drawer.classList.toggle('open',n>=3)
 this.instruments.classList.toggle('compact',n!==1)
 this.instruments.classList.toggle('navigation',n>=3)
 changeView.classList.toggle('short',n>=3)
 panels.forEach((el,i)=>el.toggleAttribute('inert',n!==i+3))
 const label=['крупные шкалы','компактные шкалы','карту','диагностику','журнал'][cycle()-1]
 const hint=details?' · удерживать для возврата к приборам':this.detailViews.length?' · удерживать для просмотра данных автомобиля':''
 changeView.setAttribute('aria-label','Приборная панель'+(this.modes.length>1?' · показать '+label:'')+hint)
 changeView.setAttribute('aria-describedby','cockpit')
 // Disconnect the journal to suspend its 30 s history poll, retaining pagination.
 clearTimeout(this.depart)
 if(n!==5&&this.logCard)this.depart=setTimeout(()=>this.logCard?.remove(),480)
 if(n===3)mount(this.mapCfg)
 if(n===4){
  this.mountDetails()
  if(this.ha)for(const card of this.childrenHA)card.hass=this.ha
 }
 if(n===5)mountLog(this.logCfg)
 this.observeLayout()
}
choices.forEach((b,i)=>b.onclick=()=>{if(!b.hidden)this.applyView(i+1)})
const toggleViews=()=>{
 if(this.detailViews.length)this.applyView(this.instrumentView>=4?this.lastMain||1:this.detailViews[0])
}
this.c=el.querySelector('canvas');this.mode=0
this.model=el.querySelector('#model')
this.lab=el.querySelector('#lab')
this.cameras=el.querySelector('footer')
this.btn=[...this.cameras.querySelectorAll('button')]
this.check=el.querySelector('#check')
this.panel=el.querySelector('#panel')
this.inputs=[...el.querySelectorAll('.grid input')]
this.pace=el.querySelector('.pace')
this.range=el.querySelector('.pace input')
this.choices=[...el.querySelectorAll('.weather button')]
for(const b of this.choices)b.onclick=()=>{
 const [key]=Object.keys(b.dataset),v=+b.dataset[key],s=this.sim
 if(!s)return
 s[key]=v
 if(key==='hours'){s.run=false;s.drive=false}
 if(key==='season'&&v!==0)s.hours=0
 this.syncTest()
}
this.angles=[...this.panel.querySelectorAll('[data-camera]')]
this.check.onclick=()=>this.testMode(!this.sim)
el.querySelector('#clear').onclick=()=>this.testMode(true)
this.inputs.forEach(b=>b.onchange=()=>this.change(b.name,b.checked))
this.range.oninput=()=>{this.sim.speed=+this.range.value;this.syncTest()}
const cameraAction=i=>{
 if(this.zoom||this.orbit||(i!==this.mode&&(i>=5||this.mode>=5)))this.fade()
 const stop=this.demo&&i===4
 if(i===4&&this.sim)this.testMode(false)
 this.endDemo()
 if(i===4&&!stop){
  this.select(0)
  this.btn[4].textContent='Стоп'
  this.demoStart=this.t
  this.demo=true
  this.model.setAttribute('aria-pressed','true')
 }else if(!stop){
  this.select(i)
  if(this.sim&&i===6)this.change('hood',true)
  if(this.sim&&i===7)this.change('gate',true)
 }
 this.start()
}
this.btn.forEach((b,i)=>b.onclick=()=>cameraAction(i))
for(const b of this.angles)b.onclick=()=>{
 if(!this.sim)return
 const i=Number(b.dataset.camera)
 cameraAction(i===this.mode&&!this.orbit&&!this.zoom?0:i)
}
// The renderer can swap its canvas on reconnect. Keep gestures on the button.
this.cancelPress=[
 bindPress(changeView,()=>{if(this.modes.length>1)this.applyView(cycle())},toggleViews),
 bindPress(this.model,()=>cameraAction(4),()=>{
  if(!this.preview||this.options.show_tests)this.testMode(!this.sim)
 },(dx,dy)=>this.rotateView(dx,dy),()=>!!this.sim),
 bindZoom(this.model,(factor,x,y,dx=0,dy=0)=>{
  const box=this.model.getBoundingClientRect()
  if(!box.width||!box.height)return
  const u=x==null ? .5 : (x-box.left)/box.width,v=y==null ? .5 : (y-box.top)/box.height
  this.zoom=factor?zoomFrame(this.zoom,factor,u,v,dx/box.width,dy/box.height):null
  this.start()
 })
]
el.addEventListener('webglcontextlost',e=>{if(e.target!==this.c)return;e.preventDefault();this.stop();this.request?.abort();this.request=null;this.r?.dispose();this.r=null},true)
el.addEventListener('webglcontextrestored',e=>{if(e.target===this.c&&this.visible)this.init()},true)
this.t=0;this.dist=0;this.v=0
this.sizeObserver=new ResizeObserver(()=>this.size())
this.watch=new IntersectionObserver(([e])=>{this.visible=e.isIntersecting;if(this.visible){this.init();this.size()}else this.stop()})
}
rotateView(dx,dy){
 if(!this.orbit){
  if(this.demo){this.endDemo();this.select(0)}
  if(this.mode>=6&&this.mode<=8){this.fade();this.select(this.mode===7?2:1)}
  const seat=seats[this.mode],a=this.a||[]
  const [az,el]=seat?seat.slice(3):exteriorAngles(this.mode,a[8]||0,a[9]||0,max(...a.slice(0,4),0))
  this.orbit={az,el,blend:0}
  for(const b of [...this.angles,...this.btn])b.setAttribute('aria-pressed','false')
 }
 const o=this.orbit,inside=!!seats[this.mode]
 const scale=(inside?120:200)/max(1,this.model.clientWidth)/max(1,this.zoom?.scale||1)
 o.az=(o.az+dx*scale*(inside?1:-1))%360
 o.el=min(inside?70:90,max(inside?-75:1,o.el+dy*scale))
 o.blend=min(1,o.blend+Math.hypot(dx,dy)*scale/32)
 this.start()
}
fade(){
 const c=this.c
 if(!this.r||!c.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const layer=document.createElement('canvas')
 layer.width=c.width;layer.height=c.height
 const ctx=layer.getContext('2d')
 if(!ctx)return
 ctx.drawImage(c,0,0)
 const prev=this.cover
 if(prev?.isConnected){
  ctx.globalAlpha=+getComputedStyle(prev).opacity
  ctx.drawImage(prev,0,0)
  prev.remove()
 }
 layer.style.cssText='position:absolute;top:0;left:0;pointer-events:none'
 layer.ariaHidden='true'
 c.after(layer)
 this.cover=layer
 const fx=layer.animate({opacity:[1,0]},{duration:510,easing:'cubic-bezier(.36,0,.22,1)'})
 fx.onfinish=fx.oncancel=()=>{layer.remove();if(this.cover===layer)this.cover=null}
}
status(){
 const tag=this.shadowRoot.querySelector('span'),s=this.sim,d=this.data
 if(this.demo)return
 this.refreshDials()
 tag.textContent=s?'Тест · '+(s.drive?s.speed+' км/ч':s.run?'Мотор запущен':s.unlock?'Без охраны':'Под охраной'):
 seats[this.mode]?'Салон · '+cameras.find(([id])=>id===this.mode)[1]:this.mode===8?'Осмотр · Колесо':this.mode>=5&&this.mode<=7?'Осмотр · '+this.btn[this.mode].textContent:d?.label||''
 tag.style.setProperty('--dot',s?'#1767bd':d?.lost?'#c48128':d?.values[5]?'#547199':'#23836b')
}
syncLab(){
 const on=!!this.sim
 this.cameras.hidden=!this.preview||on
 this.lab.inert=!on&&!(this.preview&&this.options?.show_tests)
 this.panel.hidden=this.preview&&!on
 this.model.setAttribute('aria-expanded',String(on))
 this.check.setAttribute('aria-expanded',String(on))
 this.check.textContent=on?'Вернуться к данным HA':'Проверка сценариев'
}
testMode(on){
 if(this.zoom||this.orbit||this.mode>=5)this.fade()
 this.sim=on?{speed:25,season:this.weather?.season??0,el:this.weather?.elevation>8?31:this.weather?.elevation>-7?1:-22,hours:0}:null
 this.syncLab()
 this.endDemo()
 if(on)this.syncTest()
 else this.start()
}
change(k,v){
 const s=this.sim
 if(!s)return
 s[k]=v
 if(k==='tail'&&v&&!this.orbit&&this.mode===0&&!s.gate){
  this.fade();this.select(2)
  this.c.scrollIntoView?.({block:'center',behavior:'smooth'})
 }
 if(k==='drive'&&v)s.run=true
 if(k==='run'&&!v)s.drive=false
 // A manual lamp choice wins over the automatic rules until reset.
 this.syncTest()
}
syncTest(){
 const s=this.sim,top=!!(s.fr||s.rr)
 const front=s.front??s.unlock,tail=s.tail??(front||s.run)
 const cabin=s.cabin??(s.unlock||s.run||s.fl||s.rl||s.fr||s.rr||s.gate)
 const lamps={front,tail,cabin}
 this.inputs.forEach(b=>b.checked=!!(lamps[b.name]??s[b.name]))
 if(s.run||s.drive)s.hours=0
 for(const b of this.choices||[]){
  const [key]=Object.keys(b.dataset)
  b.setAttribute('aria-pressed',String(+s[key]===+b.dataset[key]))
  b.disabled=key==='hours'&&s.season!==0
 }
 this.pace.hidden=!s.drive
 this.range.value=s.speed
 this.panel.querySelector('output').textContent=s.speed+' км/ч'
 s.values=[s.fl,s.rl,s.fr,s.rr,s.gate,front,s.run,s.drive,top,s.gate&&!top,cabin,s.hood,tail].map(v=>+!!v)
 this.status()
 this.start()
}
endDemo(){
 this.demo=false
 this.model.setAttribute('aria-pressed','false')
 this.btn[4].textContent='Демо'
 this.select(this.options?.camera||0)
}
select(i){
 this.zoom=null
 this.orbit=null
 this.mode=i

 this.btn.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 for(const b of this.angles)b.setAttribute('aria-pressed',String(i===Number(b.dataset.camera)))
 this.status()
}
// HA sets preview on the card element, independently of setConfig.
get preview(){return this._preview===true}
set preview(value){
 const editing=value===true
 if(editing===this.preview)return
 this.cancelPress.forEach(cancel=>cancel())
 if(this.sim)this.testMode(false)
 this._preview=editing
 this.syncControls()
 if(!editing){this.endDemo();this.start()}
}
get editMode(){return this.preview}
set editMode(value){this.preview=value}
syncControls(){
 if(this.preview&&!this.options?.show_tests&&this.sim)this.testMode(false)
 this.syncLab()
}
getCardSize(){return (this.preview?9:8)+([0,0,0,6,9,7][this.instrumentView]||0)}
setConfig(c){
 const stamp=JSON.stringify(c)
 if(stamp===this.configStamp)return
 const prev=this.options,o=resolveConfig(c)
 const keep=prev&&prev.prefix===o.prefix
 const same=keep&&prev.initial_view===o.initial_view
 this.options=o;this.entityPrefix=o.prefix
 this.shadowRoot.querySelector('header strong').textContent=o.name
 this.model.setAttribute('aria-label',o.name+' в 3D · демо · перетащить для поворота · масштаб колесом или двумя пальцами · удерживать для проверки сценариев')
 if(!keep){
  this.cancelPress.forEach(cancel=>cancel())
  this.sim=null
  this.endDemo()
  this.lastMain=1
  this.instrumentView=null
 }
 this.syncControls()
 if(keep&&prev.camera!==o.camera)this.select(o.camera)
 this.configureMap(o.route_map)
 this.configurePanels({...o,cards:diagnostics(o)})
 this.applyView(same?this.instrumentView:undefined)
 this.fuelId=o.fuel_percent
 this.toFullId=o.fuel_to_full
 this.sig=null
 if(!keep){this.data=null;this.a=null;this.progress=null;this.parking=null}
 if(this.ha)this.hass=this.ha
 this.configStamp=stamp
 if(this.isConnected)this.size()
}

async mountDetails(){
 const configs=this.childConfigs
 if(!configs?.length||this.childrenHA.length||this.instrumentView!==4)return
 const host=this.combined
 try{
  if(configs[0].type==='q5l-diagnostics'){
   const diag=document.createElement('q5l-diagnostics')
   diag.style.gridColumn='1/-1';diag.setConfig(this.options)
   this.childrenHA=[diag];host.replaceChildren(diag)
   if(this.ha)diag.hass=this.ha
   return
  }
  if(!customElements.get('button-card')){
   host.textContent='Для этих карточек диагностики нужен Button Card. Можно выбрать встроенную диагностику в редакторе.'
   await customElements.whenDefined('button-card')
  }
  if(configs!==this.childConfigs||this.instrumentView!==4||this.childrenHA.length)return
  const children=configs.map(cfg=>{
   if(cfg.type!=='custom:button-card')throw Error('Неизвестный тип карточки')
   const child=document.createElement('button-card')
   const styles={...cfg.styles,card:[...(cfg.styles?.card||[]),{border:'0'},{background:'transparent'},{'border-radius':'0'},{'clip-path':'none'},{'backdrop-filter':'none'},{'-webkit-backdrop-filter':'none'},{'box-shadow':'none'},{padding:'clamp(9px, 3cqw, 16px)'}]}
   child.setConfig({...cfg,styles})
   if(this.ha)child.hass=this.ha
   return child
  })
  host.replaceChildren(...children)
  this.childrenHA=children
 }catch(e){host.textContent='Ошибка загрузки диагностики';console.error(e)}
}
refreshDials(demo){
 if(this.instruments&&this.telemetry)drawPanel(this.instruments,this.telemetry,demo||this.sim)
}

recoverParking(h,next){
 const w=this.weather,now=Date.now(),key=w.id+'@'+w.last
 if(!w.winter||next.rpm!==0||next.speed>0||!h.callApi||w.last&&now-w.last>(w.deep??24)*3600000)return
 if(this.parking?.key===key){w.last=this.parking.since;return}
 const rec=this.parking={key,since:w.last}
 if(this.data?.rpm>0)return
 const begin=new Date(now-((w.deep??24)+1)*3600000).toISOString()
 const params=new URLSearchParams({filter_entity_id:w.id,end_time:new Date(now).toISOString(),no_attributes:'1',minimal_response:'1',significant_changes_only:'0'})
 h.callApi('GET','history/period/'+begin+'?'+params).then(groups=>{
  if(this.parking!==rec||!this.ha||this.data.rpm!==0||this.weather.id!==w.id||this.weather.last!==rec.since)return
  this.weather.last=rec.since=zeroSince(groups?.[0]||[],rec.since)
  this.start()
 }).catch(()=>{if(this.parking===rec)this.parking=null})
}
set hass(h){
const prefix=this.entityPrefix||'audi',sun=h.states['sun.sun']
const states=mappedStates(h.states,this.options)
const context={states,config:h.config}
let next=read(states,prefix)
const stamp=states['sensor.'+prefix+'_rpm']?.last_changed
let sig=JSON.stringify([next,sun?.state,sun?.attributes?.elevation,sun?.attributes?.azimuth,stamp,h.config?.time_zone])
this.ha=h
if(this.instrumentView===3&&this.routeCard)this.routeCard.hass=h
if(this.instrumentView===4)for(const card of this.childrenHA)card.hass=h
if(this.instrumentView===5&&this.logCard)this.logCard.hass=h
this.telemetry=instrumentValues(context,prefix,this.fuelId,this.toFullId)
const capacity=this.options?.tank_capacity
if(capacity){
 const t=this.telemetry
 if(t.fuel==null&&t.litres!=null)t.fuel=min(100,t.litres*100/capacity)
 if(t.toFull==null&&t.fuel!=null)t.toFull=Math.max(0,Math.round(capacity-(t.litres??capacity*t.fuel/100)))
}
if(!this.demo)this.refreshDials()
if(sig===this.sig)return
this.weather=configureClimate(weather(context,prefix),this.options);this.recoverParking(h,next)
if(!this.sim&&this.data&&(next.values.slice(0,5).join()!=this.data.values.slice(0,5).join()||next.values[11]!==this.data.values[11]||this.demo&&next.values.join()!=this.data.values.join()))this.endDemo()
this.sig=sig;this.data=next
this.status()
this.a??=next.values.slice()
this.start()}
stash(){
 if(!this.r)return
 spare?.drop()
 const c=this.c,r=this.r
 this.r=null
 c.replaceWith(this.c=c.cloneNode(false))
 const drop=()=>{clearTimeout(timer);spare=null;r.dispose()}
 const timer=setTimeout(drop,60000)
 spare={c,r,drop,timer}
}
async init(){
 if(this.request||this.r||!this.isConnected)return
 const ctrl=this.request=new AbortController(),msg=this.shadowRoot.querySelector('small')
 if(spare&&spare.c.getContext('webgl2')?.isContextLost())spare.drop()
 if(spare){
  const {c,r,timer}=spare
  clearTimeout(timer);spare=null
  this.watch.unobserve(this.c);this.sizeObserver.unobserve(this.c)
  this.c.replaceWith(c);this.c=c;this.r=r
  this.sizeObserver.observe(c);this.watch.observe(c)
  this.request=null;msg.textContent='';this.size()
  return
 }
 msg.textContent='Загружаю 3D-модель…'
 try{
  const r=await engine(this.c,ctrl.signal,()=>this.lightingFor((this.sim||this.data)?.values))
  if(ctrl.signal.aborted||this.request!==ctrl){r.dispose();return}
  this.r=r
 msg.textContent='';if(this.isConnected)this.size();else this.stash()
 }catch(e){if(!ctrl.signal.aborted){msg.textContent='3D недоступно · '+e.message;console.error(e)}}
 finally{if(this.request===ctrl)this.request=null}
}
connectedCallback(){
 clearTimeout(this.free);clearTimeout(this.wake)
 const refreshClock=()=>{
   if(this.ha){this.sig=null;this.hass=this.ha}
   this.wake=setTimeout(refreshClock,60040-Date.now()%60000)
 }
 this.wake=setTimeout(refreshClock,60040-Date.now()%60000)
 this.observeLayout()
 this.sizeObserver.observe(this.c);this.watch.observe(this.c)}
disconnectedCallback(){
 this.cancelPress.forEach(cancel=>cancel())
 this.layoutObserver.disconnect();clearTimeout(this.depart);this.cover?.remove();this.cover=null
 clearTimeout(this.wake);this.ha=null;this.parking=null;this.sig=null;this.sim=null
 this.syncLab();this.endDemo();this.stop();this.visible=false
 this.sizeObserver.disconnect();this.watch.disconnect();this.stash()
 if(this.request)this.free=setTimeout(()=>{this.request?.abort();this.request=null},3000)
}
size(){if(!this.c.clientWidth||!this.c.clientHeight)return;let d=min(this.options?.resolution||3,devicePixelRatio||1,1600/max(1,this.c.clientWidth));this.r?.resize(max(1,Math.round(this.c.clientWidth*d)),max(1,Math.round(this.c.clientHeight*d)));this.start()}
stop(){cancelAnimationFrame(this.rafId);this.rafId=0;this.last=0}
start(){if(this.isConnected&&this.data&&this.r&&this.visible&&!this.rafId)this.rafId=requestAnimationFrame(t=>this.tick(t))}
lightingFor(target){
 const c=this.weather||{elevation:35,azimuth:160}
 return illumination(c,this.sim,!target||target[6]||target[7]||this.demo||(!this.sim&&this.data.rpm==null))
}
tick(t){
this.rafId=0
let dt=this.last?min(.05,max(0,(t-this.last)/1000)):1/60;this.last=t;this.t+=dt
let target=(this.sim||this.data).values.slice(),speed=this.sim?(this.sim.drive?this.sim.speed:0):this.data.speed
if(this.demo){
let u=this.t-this.demoStart
if(u>=30)this.endDemo()
else{
const tag=this.shadowRoot.querySelector('span'),txt='Демо · '+Math.ceil(30-u)+' с'
if(tag.textContent!==txt){
 tag.textContent=txt
 this.btn[4].setAttribute('aria-pressed','true');this.btn[0].setAttribute('aria-pressed','false')
}
speed=u>19&&u<23?27:0
this.refreshDials({drive:speed>0,speed,run:u>1&&u<23.4})
target=[+(u>1&&u<4||u>12&&u<15),+(u>2&&u<4.4||u>12&&u<15),+(u>11.5&&u<15.2),+(u>11.6&&u<15),+(u>6.7&&u<9),+(u<23.6),+(u>1&&u<23.4),+(speed>0),+(u>11.5&&u<15.2),+(u>4.5&&u<10.1),+(u<23.6),+(u>24&&u<28)]
}}
if(this.mode||this.orbit){target[8]=+(this.mode===3);target[9]=+(this.mode===2||this.mode===7)
if(!this.sim&&(seats[this.mode]||this.mode===6||this.mode===7)){
 target[10]=1
 if(this.mode===6)target[11]=1
 if(this.mode===7)target[4]=1
}}
if(target.length===12)target.push(max(target[5],target[6]))
if(this.a.length===12)this.a.push(max(this.a[5],this.a[6]))
let moving=false
this.progress??=this.a.map(x=>x)
for(let i=0;i<target.length;i++){
let x=this.progress[i],goal=target[i]
if(goal===x)continue
moving=true
if(i===12&&goal&&this.sim&&!this.orbit&&this.mode===2&&this.a[9]<.98)continue
if(!this.orbit&&!this.mode&&goal===1&&((i===4&&target[9]&&this.a[9]<.35)||((i===2||i===3)&&this.a[8]<.51)))continue
if(!this.orbit&&!this.mode&&goal===0&&((i===8&&max(this.a[2],this.a[3])>.45)||(i===9&&!target[8]&&this.a[4]>.52)))continue
let step=dt/[.94,.94,.94,.94,1.32,.42,.82,.71,1.48,1.62,.65,1.36,this.a[4]>.44?.42:1.9][i]
x=this.progress[i]=goal?min(1,x+step):max(0,x-step)
this.a[i]=i===12?x:x*x*(3-2*x)}
this.v+= (min(9,speed/3.6)-this.v)*(1-Math.exp(-dt*5))
if(!speed&&this.v<.008)this.v=0
this.dist+=dt*this.v
const w=this.lightingFor(target)
if(!w.winter)this.depth=0
this.depth??=w.depth
if(this.depth!==w.depth){
 const step=dt*(w.depth>this.depth?.84:.68)
 this.depth+=max(-step,min(step,w.depth-this.depth))
 if(Math.abs(this.depth-w.depth)<.001)this.depth=w.depth
 moving=true
}
w.depth=w.winter?this.depth:0
try{this.r.render(this.a,this.t,this.dist,this.mode,w,!moving&&!this.v&&!this.a[7],this.options?.oled,this.orbit,this.zoom)}
catch(e){this.shadowRoot.querySelector('small').textContent='Ошибка 3D · '+e.message;this.stop();console.error(e);return}
if(this.demo||moving||this.a[6]||this.a[7]||this.v||w.season!==1)this.start()
else this.last=0}
}
if(!customElements.get('audi-q5l-3d')){
 customElements.define('audi-q5l-3d',Q5L)
 const cards=window.customCards??=[]
 cards.push({type:'audi-q5l-3d',name:'Audi Q5L',description:'3D-модель, приборная панель, карта, диагностика и журнал',preview:true})
}
