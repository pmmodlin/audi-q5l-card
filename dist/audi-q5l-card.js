/*! Audi Q5L Card 1.0.13 | See NOTICE.md for asset credits */
var Qt="1lcTA0095RxsbF5hDLk7cqoTjTypOxfSOgsq/+a2QV0=";function Ni(r){let e=new DataView(r),t=e.getUint32(12,!0);if(e.getUint32(0,!0)!==1179937895||e.getUint32(8,!0)!==15402940||t>15402912)throw Error("GLB");let{accessors:o,bufferViews:a}=JSON.parse(new TextDecoder().decode(new Uint8Array(r,20,t))),n=new Set;return o.map(i=>{let s=a[i.bufferView],d=28+t+(s.byteOffset||0),h=i.componentType===5123,f={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[i.type],m=i.count;if(n.has(i.bufferView)||i.byteOffset||i.sparse||s.byteStride||!f||(h?f!==1:i.componentType!==5126)||!Number.isSafeInteger(m)||m<=0||m*f*(h?2:4)!==s.byteLength||d+s.byteLength>15402940)throw Error("GLB accessor");return n.add(i.bufferView),{offset:d,width:f,count:m,indices:h}})}function Ot(r){let e=Ni(r),t=15402940;for(let{count:i,indices:s}of e)s||(t+=i);if(r.byteLength!==t)throw Error("Повреждён архив 3D-модели");let o=new Uint8Array(r),a=r.slice(0,15402940),n=15402940;for(let{offset:i,width:s,count:d,indices:h}of e)if(h){let f=new Uint16Array(a,i,d),m=0;for(let u=0;u<d;u++){let p=o[i+u]|o[i+d+u]<<8;f[u]=m+(p>>>1^-(p&1)),m=Math.max(m,f[u]+1)}}else{let f=new Uint32Array(a,i,d*s),m=d*s,u=-1,p=0;for(let v=0;v<d;v++){let y=o[n++],z=v*s;if(y){if(y>v)throw Error("GLB reference");for(let M=0;M<s;M++)f[z+M]=f[z+M-y*s]}else{for(let M=0;M<s;M++){let H=i+M*d+p,U=o[H]|o[H+m]<<8|o[H+m*2]<<16|o[H+m*3]<<24;f[z+M]=(u<0?0:f[u+M])+(U>>>1^-(U&1))}u=z,p++}}}return a}function It(r,e,t){let o=r.name==="S aluminium";!o&&r.name!=="Polished edge"&&r.name!=="Diamond cut"||(r.color.setRGB(.9,.92,.95),r.metalness=1,r.roughness=o?.235:.165,r.envMapIntensity=o?.73:1.55,r.customProgramCacheKey=()=>o?"satin-aluminium":"machined-aluminium",r.onBeforeCompile=a=>{a.uniforms.silverDay=e,o&&(a.uniforms.silverCabin=t),a.fragmentShader=`uniform float silverDay;
`+(o?`uniform float silverCabin;
`:"")+a.fragmentShader.replace("#include <opaque_fragment>",`
    // Keep the environment reflections. Recover the light from the horizon
    // and overhead sky lost in the small prefiltered environment texture.
    vec3 eye=normalize(vViewPosition);
    vec3 reflected=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
    float horizon=reflected.y+.16*reflected.x-.08*reflected.z;
    float sky=smoothstep(-.25,.25,horizon);
    float highlight=exp(-abs(horizon-.21)*${o?"13.":"16."});
    float bevel=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
    float fill=${o?".16+.84*silverDay+.33*silverCabin*(1.-silverDay)":".11+.89*silverDay"};
    vec3 silver=vec3(.87,.935,1.);
    float luminance=dot(outgoingLight,vec3(.2126,.7152,.0722));
    vec3 surface=mix(outgoingLight,silver*luminance,.52);
    ${o?`
    // The side windows cast broad reflections with darker borders on satin trim.
    float windowEdge=dot(reflected,vec3(.58,.68,-.45));
    float windowLight=smoothstep(.03,.24,windowEdge)*(1.-smoothstep(.27,.53,windowEdge));
    float shade=.185+.37*windowLight+.16*bevel;
    outgoingLight=surface*shade+silver*fill*(.085+.08*sky+.27*windowLight+.68*highlight+.28*bevel);`:`
    outgoingLight=surface+silver*fill*(.09+.13*sky+.71*highlight+.24*bevel);`}
    #include <opaque_fragment>`)})}var Fi=`
varying vec3 trimPoint;
varying float hingeZ;
uniform float trimPower,cargoPower;
uniform vec4 readingPower;
float falloff(vec3 d){return exp(-dot(d,d));}

float doorRecesses(vec3 p){
 // Door-local positions keep the recessed lights attached through the entire swing.
 float front=step(.5,hingeZ);
 vec3 handle=mix(vec3(.123,.235,-.373),vec3(.127,.235,-.492),front);
 vec3 pocket=mix(vec3(.127,-.19,-.45),vec3(.134,-.184,-.595),front);
 vec3 h=(p-handle)/vec3(.028,.028,.074);
 vec3 b=(p-pocket)/vec3(.056,.116,mix(.108,.17,front));
 float lip=1.-smoothstep(.162,.183,p.x);
 return .42*falloff(h)+mix(.28,.019,front)*falloff(b)*lip;
}

// Follow the rising upper edge of the decorative insert, then let the
// indirect light fall onto the inset panel, armrest and pocket lining.
vec3 doorAmbient(vec3 p){
 const vec3 blue=vec3(.001,.036,1.);
 if(hingeZ<.5)return blue*.19*exp(-abs(p.y-.185)*66.)*step(p.z,-.2);
 float along=smoothstep(-.985,-.965,p.z)*(1.-smoothstep(-.611,-.593,p.z));
 float height=p.y-(.249+.086*(p.z+.60));
 float strip=exp(-abs(height)*360.)+.16*exp(-abs(height)*77.);
 float inset=smoothstep(-.97,-.94,p.z)*(1.-smoothstep(-.59,-.48,p.z))*(1.-smoothstep(.17,.198,p.x));
 float panel=exp(-abs(p.y-.151)*135.)+.65*exp(-abs(p.y-.046)*68.);
 float edge=exp(-abs(p.z+.955-.28*(.144-p.y))*78.)*smoothstep(.026,.06,p.y)*(1.-smoothstep(.13,.16,p.y));
 float lining=1.-smoothstep(.151,.178,p.x);
 float pool=falloff((p-vec3(.118,-.086,-.609))/vec3(.058,.077,.102))*lining;
 float led=falloff((p-vec3(.181,-.030,-.607))/vec3(.016,.004,.021));
 return blue*(along*strip*1.7+.15*inset*panel+.12*edge+.7*pool)+vec3(1.,1.,1.4)*led;
}

float tunnelLight(vec3 p){
 float y=.672-.066*p.z+.46*max(p.z-.47,0.);
 float width=.109+.053*p.z;
 float along=smoothstep(.122,.144,p.z)*(1.-smoothstep(.54,.60,p.z));
 return along*exp(-abs(p.x-width)*82.)*(1.65*exp(-abs(p.y-y)*135.)+.13*exp(-abs(p.y-y)*39.));
}

// The two factory diffusers are recessed in the trim above the cargo vents.
// Their centre line rises 0.75 mm over the length of the insert.
float cargoLens(vec3 p){
 vec3 d=p-vec3(.553,1.058,-1.445);
 float strip=abs(d.y-.0047*d.z);
 return step(abs(d.x),.003)*step(strip,.0047)*(1.-smoothstep(.068,.070,abs(d.z)));
}

float cargoSpill(vec3 p){
 vec3 d=p-vec3(.553,1.058,-1.445);
 float wall=falloff(d/vec3(.16,.18,.24));
 float floorLight=falloff(vec3(d.x,p.y-.65,d.z+.23)/vec3(.47,.25,.6))
                  +falloff(vec3(p.x+.553,p.y-.65,d.z+.23)/vec3(.47,.25,.6));
 float volume=smoothstep(.57,.655,p.y)*(1.-smoothstep(.65,.72,p.x));
 volume*=smoothstep(1.04,1.22,-p.z)*(1.-smoothstep(1.08,1.28,p.y));
 return volume*(.52*wall+.34*floorLight+.047);
}

// The selector has its own ambient beam independent of the reading lamps.
float selectorSpot(vec3 p,vec3 surfaceNormal,float side){
 vec3 origin=vec3(side*.0724,1.488,.3026);
 vec3 axis=origin-vec3(0.,.798,.33);
 float drop=origin.y-p.y;
 vec2 radial=(p.xz-origin.xz)/drop+axis.xz/axis.y;
 float r=dot(radial,radial);
 vec3 toConsole=normalize(mat3(viewMatrix)*axis);
 return exp(-r*47.)*(1.-smoothstep(.045,.1,r))*(.09+.65*max(dot(surfaceNormal,toConsole),0.));
}

// Mirror the measured lens and seat centres about the car's centre line.
// Work in the body frame so the beam stays fixed while orbiting the camera.
void readingLamp(vec3 p,vec3 albedo,vec3 surfaceNormal,inout float lens,inout float power){
 bool front=p.z>-.49;
 vec2 levels=trimPoint.x>0.?readingPower.xy:readingPower.zw;
 float level=front?levels.x:levels.y;
 if(level<=0.)return;
 vec3 source=front?vec3(.0724,1.488,.3026):vec3(.497,1.518,-.9915);
 vec3 d=p-source;
 if(p.y>1.44){
  float radius=front?.010:.0145;
  float r=length(d)/radius;
  // Use the original diffuser texture, keeping its dark surround unlit.
  lens+=level*(1.-smoothstep(.93,1.13,r))*smoothstep(.035,.18,albedo.r);
  power+=level*.10*exp(-r*r*.16);
 }else if(p.y>.42 && p.y<1.32 && p.x>.09 && p.x<.72 && p.z> -1.32 && p.z<.48){
  vec3 seat=front?vec3(.38,.575,.05):vec3(.39,.642,-.823);
  vec2 radial=d.xz/(-d.y)-(seat.xz-source.xz)/(source.y-seat.y);
  float r2=dot(radial,radial);
  vec3 toLamp=normalize(mat3(viewMatrix)*vec3(-d.x*sign(trimPoint.x),-d.yz));
  float facing=max(dot(surfaceNormal,toLamp),0.);
  float beam=exp(-r2*13.)*(1.-smoothstep(.08,.19,r2));
  float edge=smoothstep(.09,.20,p.x)*(1.-smoothstep(.59,.72,p.x));
  power+=level*beam*edge*(.07+.96*facing);
 }
}

vec3 localLight(vec3 albedo,vec3 surfaceNormal){
 vec3 p=vec3(abs(trimPoint.x),trimPoint.yz);
 float power=0.,lens=0.;
 vec3 ambient=vec3(0.);
 if(abs(hingeZ)>.1){
  if(trimPower>0. && p.x<.22 && p.x>.075 && p.y<.3 && p.y>-.36){
   power=trimPower*doorRecesses(p);
   ambient=trimPower*doorAmbient(p);
  }
 }else if(cargoPower>0. && p.z< -1.04 && p.y<1.28){
  power=cargoPower*cargoSpill(p);
  lens=cargoPower*cargoLens(p);
 }else if(trimPower>0. && p.x<.26 && p.y<.96 && p.z>0. && p.z<.60){
  power=trimPower*.34*(selectorSpot(trimPoint,surfaceNormal,1.)+selectorSpot(trimPoint,surfaceNormal,-1.));
  ambient=trimPower*vec3(.001,.027,1.)*tunnelLight(p);
 }
 #ifdef Q5_SEAT_LIGHT
 if(abs(hingeZ)<.1)readingLamp(p,albedo,surfaceNormal,lens,power);
 #endif
 return ambient+vec3(1.,.992,.972)*(3.2*lens+power*(.12+1.85*sqrt(max(albedo,vec3(0.)))));
}
`;function Ut(r){let e=Math.min(1,Math.max(0,r/.22));return e*e*(3-2*e)}function Wt(r,e){let t={value:0},o={value:new Float32Array(4)},a=["Int_Leather","Leather","Perforation"];for(let n of[...a,"carbon","Int_Transp","S aluminium","Int_Metal"]){let i=r[n];if(!i)continue;let s=i.onBeforeCompile;a.includes(n)&&(i.defines.Q5_SEAT_LIGHT=1);let d=i.customProgramCacheKey();i.customProgramCacheKey=()=>d+"-interior",i.onBeforeCompile=h=>{s(h),h.uniforms.trimPower=e,h.uniforms.cargoPower=t,h.uniforms.readingPower=o,h.vertexShader=`varying vec3 trimPoint;varying float hingeZ;
`+h.vertexShader.replace("#include <begin_vertex>",`
    #include <begin_vertex>
    trimPoint=position;
    hingeZ=modelMatrix[3].z;
   `),h.fragmentShader=Fi+h.fragmentShader.replace("#include <opaque_fragment>",`
    outgoingLight+=localLight(diffuseColor.rgb,normal);
    #include <opaque_fragment>
   `)}}return n=>{for(let i=0;i<4;i++)o.value[i]=Ut(n[i]);t.value=Ut(n[4])}}function Xt(r,e,t,o,a=0,n=0){let i=r||{scale:1,x:0,y:0},s=Math.min(4,Math.max(.7,i.scale*e));if(Math.abs(s-1)<1e-5)return null;let d=1-1/s,h=(f,m,u)=>d<0?d/2:Math.min(d,Math.max(0,f+(m-u)/i.scale-m/s));return{scale:s,x:h(i.x,t,a),y:h(i.y,o,n)}}function Zt(r,e){let t=new Map,o,a;function n(){if(t.size!==2)return;let[i,s]=t.values();return{x:(i.clientX+s.clientX)/2,y:(i.clientY+s.clientY)/2,span:Math.max(8,Math.hypot(i.clientX-s.clientX,i.clientY-s.clientY))}}r.addEventListener("pointerdown",i=>{i.pointerType==="touch"&&(t.set(i.pointerId,i),o=n())}),r.addEventListener("pointermove",i=>{if(!t.has(i.pointerId)||(t.set(i.pointerId,i),!o))return;let s=o;o=n(),e(o.span/s.span,o.x,o.y,o.x-s.x,o.y-s.y)});for(let i of["pointerup","pointercancel","lostpointercapture","pointerleave"])r.addEventListener(i,s=>{t.delete(s.pointerId)&&(o=n())});return r.addEventListener("touchmove",i=>{i.touches.length>1&&i.cancelable&&i.preventDefault()},{passive:!1}),r.addEventListener("gesturestart",i=>{i.preventDefault(),a=i.scale||1}),r.addEventListener("gesturechange",i=>{i.preventDefault(),!o&&a&&i.scale>0&&e(i.scale/a,i.clientX,i.clientY),a=i.scale}),r.addEventListener("gestureend",()=>{a=null}),r.addEventListener("wheel",i=>{if(!i.deltaY||i.shiftKey||(i.preventDefault(),o||a))return;let s=i.deltaY*(i.deltaMode===1?16:i.deltaMode===2?r.clientHeight:1);e(Math.exp(-Math.max(-.55,Math.min(.55,s*(i.ctrlKey?.01:.002)))),i.clientX,i.clientY)},{passive:!1}),r.addEventListener("keydown",i=>{i.ctrlKey||i.metaKey||!["+","=","-","0"].includes(i.key)||(i.preventDefault(),e(i.key==="0"?0:i.key==="-"?.8:1.25))}),()=>{t.clear(),o=a=null}}var Gi=[-58,-56,58,56].map(r=>r*Math.PI/180),Qi=r=>Math.min(1,Math.max(0,r));function Yt(r){let e=Qi(r);return e*e*(3-2*e)}function Kt(r){let e=document.createElement("canvas");e.width=640,e.height=896;let t=e.getContext("2d");t.fillStyle="#000",t.fillRect(0,0,640,896),t.fillStyle=t.strokeStyle="#fff",t.lineJoin=t.lineCap="round";function o(n,i,s){t.lineWidth=s*.208;for(let d=0;d<4;d++)t.beginPath(),t.arc(n+d*s*1.54,i,s,0,Math.PI*2),t.stroke()}o(147,224,75),t.translate(88,515),o(215,92,37),t.fill(new Path2D("M38 81 Q32 60 51 60 Q82 60 94 105 C133 131 147 189 200 209 C236 224 279 195 312 226 S364 276 401 212 C383 266 349 274 314 242 C278 205 232 247 175 225 Q129 211 81 119 Q45 115 38 81Z"));for(let[n,i,s,d,h,f,m]of[[99,131,139,145,145,114,-.34],[95,135,80,170,56,143,-.94],[164,194,148,160,197,173,-.3],[182,219,165,271,195,271,2.88]]){t.beginPath(),t.moveTo(n,i),t.lineTo(s,d),t.lineTo(h,f),t.lineWidth=13,t.stroke();for(let u=-2;u<=2;u++){let p=m+u*.62,v=h+16*Math.sin(p),y=f-16*Math.cos(p);t.beginPath(),t.moveTo(h,f),t.lineTo(v,y),t.lineWidth=4,t.stroke(),t.beginPath(),t.arc(v,y,3.8,0,Math.PI*2),t.fill()}}let a=new r.CanvasTexture(e);return a.anisotropy=4,a}var Jt=`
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
`;function Oi(r,e,t,o,a){let n=e*4,i=e<2?1:-1,s=Yt(a/.14);return r[n+3]=0,s===0?0:(o.x-=i*(e%2?.325:.245),o.z-=e%2?.34:.185,t.localToWorld(o),r[n]=o.x,r[n+1]=o.z,r[n+2]=t.rotation.y+(i>0?Math.PI:0),r[n+3]=s*Yt((Math.abs(r[n])-.91)/.18),s)}function ei(r,e,t,o){let a=new r.BoxGeometry(.031,.01,.067),n=new r.BoxGeometry(.024,.005,.057),i=new r.MeshStandardMaterial({color:5264988,roughness:.36,metalness:.45}),s=new r.Vector3,d=e.map((h,f)=>{let m=f%2,u=f<2?1:-1,p=new r.Mesh(a,i);p.position.set(u*(m?-.11:-.142),m?-.372:-.36,m?-.37:-.55),p.rotation.z=m?0:-u*.18,p.rotation.x=m?.08:0,h.add(p);let v=new r.Mesh(n,new r.MeshStandardMaterial({color:11516355,emissive:15332351,roughness:.24}));v.position.y=-.006,p.add(v);function y(H,U){let se=new r.Sprite(new r.SpriteMaterial({map:t,color:H,blending:r.AdditiveBlending,transparent:!0,depthWrite:!1,toneMapped:!1}));return se.scale.set(U,U,1),se.renderOrder=4,h.add(se),se}let z=y(13230079,.115),M=y(16713232,.155);return z.position.copy(p.position),z.position.y-=.014,M.position.set(u*(m?-.133:-.157),m?-.107:-.178,m?-.708:-.95),{door:h,housing:p,glass:v,red:M,white:z}});return(h,f)=>{for(let m=0;m<4;m++){let{door:u,housing:p,glass:v,red:y,white:z}=d[m];u.rotation.y=Gi[m]*h[m];let M=Oi(o,m,u,s.copy(p.position),h[m]);p.visible=y.visible=z.visible=M>0,v.material.emissiveIntensity=M*4,y.material.opacity=M*(.98-.43*f),z.material.opacity=M*(.65-.38*f)}}}var{min:ti,max:ii}=Math;function oi(r,e,t,o=3){let a=m=>(m=ii(0,ti(1,m)),m*m*(3-2*m)),n=m=>a((e*1.9-m)/.085),i=a(t/.44),s=1-i,d=i*a(e);r[0]=s*(n(0)-n(.21)+n(1.81)),r[5]=s*(n(.11)-n(.33)+n(1.71)),r[4]=d,r[6]=.36+.415*ti(1,ii(0,(e*1.9-.68)/1.02)),r[7]=s;let h=[1,24,3,33][o-1],f=[31,39,21,28][o-1];for(let m=0;m<3;m++){let u=n(.29+m*.19),p=n(1.39-m*.31),v=n(1.72-m*.31);r[m+1]=s*(.62*u+.38*p);for(let y=0;y<6;y++)r[8+6*m+y]=s*((h>>y&1)*(u-p)+p-v+(f>>y&1)*v)}return d}function yt(r,e,t,o,a){let n,i,s=!1,d=!1;function h(){clearTimeout(i),n=null,d=!1}function f(){n&&(s=!0),h()}function m(u){return Math.hypot(u.clientX-n.clientX,u.clientY-n.clientY)>10}r.addEventListener("pointerdown",u=>{if(!u.isPrimary||u.button!==0){f();return}h(),s=!1,n=u,u.isTrusted&&u.pointerType==="mouse"&&r.setPointerCapture(u.pointerId),i=setTimeout(()=>{s=!0,h(),r.isConnected&&!r.ownerDocument.hidden&&t()},500)}),r.addEventListener("pointermove",u=>{if(!(u.pointerType==="mouse"&&!(u.buttons&1))&&n?.pointerId===u.pointerId){if(!d){if(!m(u))return;if(!o||u.pointerType==="touch"&&!a?.()&&Math.abs(u.clientY-n.clientY)>Math.abs(u.clientX-n.clientX))return f();clearTimeout(i),s=d=!0}o(u.clientX-n.clientX,u.clientY-n.clientY),n=u}}),r.addEventListener("pointerup",u=>{n?.pointerId===u.pointerId&&(m(u)&&(s=!0),h())});for(let u of["pointercancel","pointerleave","lostpointercapture"])r.addEventListener(u,p=>{n?.pointerId===p.pointerId&&f()});return r.addEventListener("contextmenu",u=>{(n||s)&&u.preventDefault()}),r.addEventListener("keydown",u=>{u.key!=="Enter"&&u.key!==" "||(s=!1,u.shiftKey&&(u.preventDefault(),u.repeat||t()))}),r.addEventListener("click",u=>{if(s){s=!1,u.preventDefault(),u.stopPropagation();return}e()}),f}var Te={guard:"Охрана",connection:"Связь",alarm:"Тревога",ignition:"Зажигание",parking_brake:"Стояночный тормоз",gps:"GPS",driver_door:"Дверь водителя",front_pass_door:"Передняя правая дверь",rear_left_door:"Задняя левая дверь",rear_right_door:"Задняя правая дверь",trunk:"Багажник",hood:"Капот",central_lock:"Центральный замок",valet:"Сервисный режим"},Oe={speed:"Скорость, км/ч",gnss_speed:"Скорость по GPS, км/ч",rpm:"Обороты, об/мин",odometer:"Пробег, км",engine_temperature:"Температура двигателя, °C",outside_temperature:"Температура воздуха, °C",battery_voltage:"Напряжение, В",fuel_level:"Остаток топлива, л"},Qe=(r,e)=>(Object.hasOwn(Te,e)?"binary_sensor.":"sensor.")+r+"_"+e;function ri(r){let e=Object.keys(r?.states||{}).map(o=>/^binary_sensor\.(.+)_driver_door$/.exec(o)?.[1]).filter(Boolean);return{name:"Audi Q5L",prefix:e.length===1?e[0]:"audi",oled:3,show_tests:!1,grid_options:{columns:"full",rows:"auto"}}}var Ve=(r,e,t)=>e.includes(r)?r:t,He=[[0,"Авто"],[9,"Спереди"],[10,"Сзади"],[11,"Слева"],[12,"Справа"],[3,"Сверху"],[1,"Под углом"],[2,"Сзади ¾"],[5,"Салон · центр"],[13,"Водитель"],[14,"Пассажир"],[15,"Задний ряд"]],rt=(r,e,t,o)=>Number.isFinite(r)&&r>=e&&r<=t?r:o;function Ie(r={}){let e=/^[a-z0-9_]+$/.test(r.prefix||"")?r.prefix:"audi",t={},o=[];for(let s of[...Object.keys(Te),...Object.keys(Oe)]){let d=Qe(e,s);t[s]=r.entities?.[s]||d,t[s]!==d&&o.push([d,t[s]])}let a=rt(r.snow_after,0,168,1),n=r.route_map?.entity||"device_tracker."+e,i=Array.isArray(r.cards)?r.cards:[];return{name:String(r.name||"Audi Q5L"),prefix:e,ids:t,overrides:o,tracker:n,oled:Ve(r.oled,[1,2,3,4],3),camera:Ve(r.camera,He.map(([s])=>s),0),initial_view:Ve(r.initial_view,[1,2,3,4,5],1),resolution:Ve(r.resolution,[1,1.5,2,3],3),season:Ve(r.season,[0,1,2,3],null),light:Ve(r.light,[31,1,-22],null),snow:r.snow!==!1,lightHours:a,deepHours:Math.max(a+1,rt(r.snow_deep_after,1,720,24)),show_tests:r.show_tests===!0,tank_capacity:rt(r.tank_capacity,1,250,null),fuel_percent:r.fuel_percent||Qe(e,"fuel_percent"),fuel_to_full:r.fuel_to_full||(r.fuel_percent?.endsWith("_fuel_percent")?r.fuel_percent.replace(/_fuel_percent$/,"_fuel_to_full"):Qe(e,"fuel_to_full")),route_map:r.show_map===!1?null:{...r.route_map,type:"custom:audi-route-map",entity:n,ids:t,default_zoom:rt(r.route_map?.default_zoom,1,20,15)},journal:r.show_journal===!1?null:{...r.journal,type:"custom:audi-activity-card",ids:t,tracker:n},details:r.show_diagnostics!==!1,useCards:r.use_cards!==!1,cards:i}}function ai(r){return r.details?r.useCards&&r.cards.length?r.cards:[{type:"q5l-diagnostics"}]:[]}function si(r,e){if(!e?.overrides.length)return r;let t=Object.create(r);for(let[o,a]of e.overrides)Object.defineProperty(t,o,{value:r[a]});return t}function ni(r,e){if(!e)return r;let t=e.season??r.season;return{...r,season:t,winter:t===0,elevation:e.light??r.elevation,snow:e.snow,light:e.lightHours,deep:e.deepHours,id:e.ids.rpm}}var li="data:image/webp;base64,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";var Ui=r=>new Date(r+108e5).toISOString().slice(0,16),ci=r=>Date.parse(r+":00+03:00");var di=["ignition","guard","alarm","speed","rpm","odometer"];function fi(r){let{s:e,a:t,lu:o}=r,a=t?.latitude,n=t?.longitude;if(!(!Number.isFinite(a)||!Number.isFinite(n)||Math.abs(a)>90||Math.abs(n)>180||!a&&!n||e==="unavailable"||e==="unknown")&&!(t.gps_state!=null&&t.gps_state!=="Actual"))return{lat:a,lon:n,lu:o}}function ui(r){return r.guard==="on"&&r.ignition==="off"&&r.alarm==="off"&&r.rpm==="0"&&r.speed==="0"}function Wi(r,e){return 111195*Math.hypot(r.lat-e.lat,(r.lon-e.lon)*Math.cos(r.lat*Math.PI/180))}function hi(r,e,t){let o=fi(e),a=ui(t)&&Number(e.a?.speed??0)===0;if((!a||t.odometer!==r.odo)&&(r.anchor=null),r.odo=t.odometer,r.stopped=a,!!o){if(a){if(r.anchor&&Wi(o,r.anchor)>150)return;r.anchor??=o}return r.last=o,o}}function pi(r){return new Date(r.lu*1e3).toLocaleString("ru-RU",{timeZone:"Europe/Moscow",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit"})+" МСК"}var wt=class extends HTMLElement{constructor(){super(),this.request=0;let e=this.attachShadow({mode:"open"});e.innerHTML=["<style>",":host{display:block;min-width:0;color:var(--primary-text-color);container-type:inline-size}","ha-card{display:block;overflow:hidden}","form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px;padding:14px 16px 12px}","label{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;min-width:0;font:500 13px/18px var(--primary-font-family,sans-serif)}","input,button{box-sizing:border-box;min-width:0;width:100%;height:44px;font:inherit;color:inherit;border-radius:12px;border:0}","label span{min-width:0;padding:0 10px;border-radius:12px;background:var(--secondary-background-color)}input{display:block;max-width:100%;padding:0;background:transparent;line-height:44px;font-size:16px;font-variant-numeric:tabular-nums;color-scheme:var(--audi-scheme,light)}","button{cursor:pointer;background:var(--primary-color);color:var(--text-primary-color,#fff);font-weight:600;font-size:14px}","button[type=button]{color:var(--primary-text-color);background:var(--secondary-background-color)}","button:hover{filter:brightness(.94)}button:active{filter:brightness(.87)}button:disabled{opacity:.6;cursor:wait}",":focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}","output{grid-column:1/-1;color:var(--secondary-text-color);font-size:13px;line-height:18px}","output.error{color:var(--error-color)}",".map{height:clamp(300px,85cqw,430px);overflow:hidden}.map:empty{display:none}","ha-map,hui-map-card{display:block;height:100%;width:100%;--ha-card-border-width:0;--ha-card-border-radius:0px;--ha-card-box-shadow:none}","@container (max-width:535px){label{grid-column:1/-1;grid-template-columns:32px minmax(0,1fr);align-items:center}form{gap:8px;padding:12px}}","</style>",'<ha-card><form><label>С<span><input type="datetime-local" required></span></label><label>До<span><input type="datetime-local" required></span></label>','<button type="submit">Показать маршрут</button><button type="button">Сейчас</button>','<output role="status" aria-live="polite"></output></form><div class="map"></div></ha-card>'].join(""),[this.from,this.to]=e.querySelectorAll("input"),this.area=e.querySelector(".map"),this.status=e.querySelector("output"),this.submit=e.querySelector("button"),e.querySelector("form").onsubmit=t=>{t.preventDefault(),this.route()},e.querySelector("button[type=button]").onclick=()=>this.current(),e.querySelector("form").oninput=()=>{this.showingLive||this.live()}}setConfig(e){if(!e.entity)throw Error("Нужен GPS-трекер Audi");if(e.cockpit&&!this.embedded){this.embedded=!0;let t=this.shadowRoot,o=t.querySelector("form"),a=document.createElement("style");a.textContent=`
        :host{--primary-text-color:#f6f7fa;--secondary-text-color:#c3ccd9;--secondary-background-color:#292c35;--primary-color:#326ca5;--error-color:#ff7a86;text-align:left}
        ha-card{background:#101116;color:#fff;border-radius:0;border:0;box-shadow:none}
        form{padding:10px 12px;gap:8px;align-items:center}
        output{grid-column:1/-1;min-width:0;font:500 12px/1.35 system-ui}
        .bar{display:flex;align-items:center;justify-content:space-between;gap:10px;grid-column:1/-1}
        .bar button{width:auto;flex:none;height:36px;font-size:13px;border-radius:8px;padding:0 12px}
        .bar button:after{content:'';display:inline-block;width:6px;height:6px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:translateY(-2px) rotate(45deg);margin-left:10px}
        .bar button[aria-expanded=true]:after{transform:translateY(1px) rotate(225deg)}
        form:not(.expanded)>:not(.bar){display:none}
        label span,button{border-radius:8px}
        label{font-size:13px;grid-template-columns:24px minmax(0,1fr);align-items:center}
        input{color-scheme:dark}
        button{font-size:clamp(12px,3.8cqw,14px)}
        button[type=submit]{background:#e8edf5;color:#111721}
        .map{height:clamp(290px,74cqw,420px)}
        @container(max-width:610px){label{grid-column:1/-1}}
      `;let n=document.createElement("div"),i=document.createElement("button");n.className="bar",i.type="button",i.textContent="Маршрут",i.setAttribute("aria-expanded","false"),i.onclick=()=>i.setAttribute("aria-expanded",String(o.classList.toggle("expanded"))),n.append(this.status,i),o.prepend(n),t.append(a)}this.entity!==e.entity&&(this.entity=e.entity,this.car="Audi",this.signals=di,this.keys=di.map(t=>e.ids[t]),this.track=null,this.zoom=e.default_zoom||15,this.current())}set hass(e){this.ha=e;let t=this.embedded||e.themes.darkMode?"dark":"light";if(this.scheme!==t&&(this.scheme=t,this.style.setProperty("--audi-scheme",t)),!this.showingLive)return;if(this.waitHass){this.live();return}if(!this.track||this.fetching)return;let o=e.states[this.entity],a=this.keys.map(i=>e.states[i]?.state),n=[o?.last_updated,...a].join("|");if(n!==this.signature){this.signature=n;let i=Object.fromEntries(this.signals.map((d,h)=>[d,a[h]])),s=hi(this.track,{s:o?.state,a:o?.attributes,lu:Date.parse(o?.last_updated)/1e3},i);this.position(s,this.track,!0)}this.liveCard&&(this.liveCard.hass=e)}note(e,t=!1){this.status.textContent=e,this.status.classList.toggle("error",t)}current(){this.to.value=Ui(Date.now()),this.from.value=this.to.value.slice(0,10)+"T00:00",this.live()}async history(e,t,o){let a=[this.entity,...this.keys],n=[],i=t;for(let f=i;f>e-10*864e5;){let m=Math.max(f-864e5,f>e?e:e-864e6),u=await this.ha.callWS({type:"history/history_during_period",start_time:new Date(m).toISOString(),end_time:new Date(f).toISOString(),entity_ids:a,minimal_response:!1,no_attributes:!1,significant_changes_only:!1,include_start_time_state:!0});if(o!==this.request)return;let p=(u[this.entity]||[]).filter(v=>v.lu*1e3>m&&v.lu*1e3<=f);if(n.unshift({data:u,rows:p}),f=m,m<=e&&(p.some(v=>v.lu*1e3<=e&&fi(v))||!Object.keys(u).length))break}let s={},d=[],h={};for(let{data:f,rows:m}of n){let u=this.keys.flatMap((v,y)=>(f[v]||[]).map(z=>[z.lu,this.signals[y],z.s])).sort((v,y)=>v[0]-y[0]),p=0;for(let v of m){for(;p<u.length&&u[p][0]<=v.lu+.5;){let[,z,M]=u[p++];h[z]=M,ui(h)||(s.anchor=null)}if(v.lu*1e3>=t)continue;let y=hi(s,v,h);v.lu*1e3<e||(s.observed=!0,s.stopped||(s.movingPossible=!0),y&&y.lu*1e3>=e&&y.lu!==d.at(-1)?.lu&&d.push(y))}}return{track:s,fixes:d}}position(e,t,o){if(o&&e){this.liveCard||(this.liveCard=this.helpers.createCardElement(this.mapConfig),this.liveCard.hass=this.ha,this.area.replaceChildren(this.liveCard)),this.note("Текущее положение Audi · Время МСК");return}this.liveCard=null;let a=t.last;if(!a){this.area.replaceChildren(),this.note("Нет подтверждённых координат "+this.car+".");return}let i=(t.stopped&&(o||!t.movingPossible)?"На охране, движения не зафиксировано. ":"")+"Последняя достоверная точка: "+pi(a);if(this.note(i),this.area.firstElementChild?.dataset.fix===String(a.lu))return;let d=document.createElement("ha-icon");d.setAttribute("icon","mdi:car"),d.style.cssText="display:grid;place-items:center;width:36px;height:36px;color:white;background:#1675d1;border:2px solid white;box-sizing:border-box;border-radius:50%;box-shadow:0 2px 6px #0004";let h=document.createElement("ha-map");this.embedded&&(h.themeMode="dark"),h.dataset.fix=String(a.lu),h.entities=[],h.zoom=this.zoom,h.editableLocations=[{id:this.car.toLowerCase(),location:[a.lat,a.lon],element:d,elementSize:[36,36],title:this.car+" · "+pi(a),locationEditable:!1}],this.area.replaceChildren(h)}async live(){let e=++this.request;if(this.showingLive=!0,this.submit.disabled=!1,this.waitHass=!this.ha,!this.waitHass){this.fetching=!0,this.note("Проверяю координаты "+this.car+"…"),this.area.replaceChildren(),this.liveCard=null;try{if(this.helpers=await window.loadCardHelpers(),this.mapConfig={type:"map",entities:[{entity:this.entity}],default_zoom:this.zoom,theme_mode:this.embedded?"dark":"auto"},customElements.get("ha-map")||this.helpers.createCardElement(this.mapConfig),await customElements.whenDefined("ha-map"),e!==this.request)return;let t=Date.now(),o=await this.history(t,t,e);if(e!==this.request)return;this.track=o.track,this.fetching=!1,this.signature=null,this.hass=this.ha}catch{e===this.request&&(this.fetching=!1,this.note("Не удалось проверить GPS. Нажмите «Сейчас», чтобы повторить.",!0))}}}async route(){let e=ci(this.from.value),t=Math.min(ci(this.to.value)+6e4,Date.now());if(t-e>31*864e5){this.note("Выберите период не длиннее 31 дня.",!0);return}if(!Number.isFinite(e+t)||e>=t){this.note("Проверьте период: начало должно быть до конца и не в будущем (МСК).",!0);return}let o=++this.request;this.showingLive=!1,this.submit.disabled=!0,this.liveCard=null,this.area.replaceChildren(),this.note("Загружаю историю "+this.car+"…");try{let a=[],n=[],i,s,d=await this.history(e,t,o);if(o!==this.request)return;for(let u=d.fixes.length-1;u>=0;u--){let{lat:p,lon:v,lu:y}=d.fixes[u];if(!i||i.lu-y>300)s={points:[],name:this.car,color:"#1675d1",fullDatetime:!0},a.push(s);else if(p===i.lat&&v===i.lon){i.lu=y;continue}i={lat:p,lon:v,lu:y};let z=[p,v];n.push(z),s.points.push({point:z,timestamp:new Date(y*1e3)})}if(!n.length&&d.track.observed&&d.track.last){this.position(null,d.track,!1);return}if(!n.length){this.note("Нет GPS-отметок за выбранное время. Измените период или нажмите «Сейчас».");return}for(let u of a)u.points.reverse(),u.points.length>2&&(u.gradualOpacity=.55);let h=document.createElement("ha-map");if(!h.fitBounds)throw Error("map unavailable");this.embedded&&(h.themeMode="dark"),h.entities=[],h.zoom=this.zoom,h.paths=a.reverse(),this.area.replaceChildren(h),h.fitBounds(n,{zoom:this.zoom,pad:.14});let m=a.some(u=>u.points.length>1)?"Маршрут "+this.car+" · МСК":"Без зафиксированного движения · МСК";this.note(m+(a.length>1?" · Есть перерывы в данных":""))}catch{o===this.request&&this.note("Не удалось показать маршрут. Попробуйте ещё раз.",!0)}finally{o===this.request&&(this.submit.disabled=!1)}}getCardSize(){return 9}};customElements.get("q5l-audi-route-map")||customElements.define("q5l-audi-route-map",wt);var mi={driver_door:["car-door","Открыта водительская дверь","Закрыта водительская дверь"],front_pass_door:["car-door","Открыта передняя пассажирская дверь","Закрыта передняя пассажирская дверь"],rear_left_door:["car-door","Открыта задняя левая дверь","Закрыта задняя левая дверь"],rear_right_door:["car-door","Открыта задняя правая дверь","Закрыта задняя правая дверь"],hood:["car","Открыт капот","Закрыт капот"],trunk:["car-back","Открыт багажник","Закрыт багажник"],central_lock:["key","Центральный замок отперт","Центральный замок заперт"],guard:["shield-check","Audi поставлена на охрану","Audi снята с охраны"],alarm:["alarm-light","Сработала сигнализация","Тревога завершилась"],ignition:["engine","Включено зажигание","Выключено зажигание"],valet:["wrench","Включён сервисный режим","Выключен сервисный режим"],connection:["connection","Связь с Audi восстановлена","Потеряна связь с Audi"]},Xi=`<style>
:host{display:block;color:var(--primary-text-color)}
ha-card{display:block;padding:16px;background:color-mix(in srgb,var(--ha-card-background,var(--card-background-color,#fff)) 75%,transparent);backdrop-filter:blur(3px) brightness(1.35);-webkit-backdrop-filter:blur(3px) brightness(1.35)}
header,.row,.disc{display:flex;align-items:center}header{gap:12px}
h2,h3,p{margin:0}h2{font-size:16px;font-weight:600;line-height:20px}p,h3,.status{font-size:12px;line-height:16px;color:var(--secondary-text-color)}h3{margin:14px 0 6px;font-weight:600}
.disc{justify-content:center;flex:none;width:34px;height:34px;border-radius:50%;background:color-mix(in srgb,var(--tone) 18%,transparent);color:var(--tone)}
header .disc{width:42px;height:42px;--tone:var(--primary-color,#2f9bf0);--mdc-icon-size:22px}
button{width:100%;margin-top:4px;min-height:44px;background:transparent;color:var(--primary-color);border:0;font:inherit;font-weight:500;cursor:pointer}
.row{gap:10px;padding:8px 10px;margin-bottom:4px;border-radius:14px;background:color-mix(in srgb,var(--tone) 10%,transparent);font-size:13px;font-weight:600;line-height:18px}
.row ha-icon{--mdc-icon-size:18px}time{margin-inline-start:auto;white-space:nowrap;font-size:12px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--secondary-text-color)}.status:not(:empty){margin-top:12px}
</style><ha-card><header><span class="disc" aria-hidden="true"><ha-icon icon="mdi:history"></ha-icon></span><div><h2>Журнал Audi</h2><p>События за последние 7 дней</p></div></header><div class="status" role="status">Загрузка событий…</div><div class="list" id="events" role="region" aria-label="События Audi"></div><button hidden type="button" aria-controls="events"></button></ha-card>`;function Zi(r,e,t){if(e===t||[e,t].some(i=>!i||i==="unavailable"||i==="unknown"))return;if(r==="tracker")return["map-marker",t==="home"?"Audi вернулась домой":t!=="not_home"?"Audi в зоне «"+t+"»":e==="home"?"Audi покинула дом":"Audi покинула зону «"+e+"»","var(--primary-color,#2f9bf0)"];let o=mi[r];if(!o||![e,t].every(i=>i==="on"||i==="off"))return;let a=t==="on",n;return r==="alarm"&&a?n="var(--error-color,#f0483e)":r==="ignition"||r==="valet"?n=a?"var(--primary-color,#2f9bf0)":"var(--secondary-text-color)":n=(r==="guard"||r==="connection"?a:!a)?"var(--success-color,#30b566)":"var(--warning-color,#ff9800)",[o[0],o[a?1:2],n]}var kt=class extends HTMLElement{constructor(){super(),this.attachShadow({mode:"open"}).innerHTML=Xi}setConfig(e){let t=e.doors_only===!0;this.doors=t,this.labels=new Map;for(let o of Object.keys(mi))(!t||o.endsWith("_door"))&&this.labels.set(e.ids[o],o);!t&&e.tracker&&this.labels.set(e.tracker,"tracker"),this.ids=[...this.labels.keys()],this.limit=t?20:8,this.signature=null,this.shadowRoot.querySelector("h2").textContent=t?"Журнал дверей Audi":"Журнал Audi",this.shadowRoot.querySelector("button").onclick=()=>{this.limit=this.shown+20,this.renderEvents(this.events,this._hass.config.time_zone)}}getCardSize(){return 7}set hass(e){this._hass=e,this.isConnected&&!this.timer&&this.start()}connectedCallback(){this._hass&&!this.timer&&this.start()}disconnectedCallback(){clearInterval(this.timer),this.timer=null}start(){this.timer=setInterval(()=>this.refresh(),3e4),this.refresh()}async refresh(){if(this.loading||document.hidden)return;this.loading=!0;let e=this.shadowRoot.querySelector(".status");try{let t=Date.now(),o=await this._hass.callWS({type:"history/history_during_period",start_time:new Date(t-7*864e5).toISOString(),end_time:new Date(t).toISOString(),entity_ids:this.ids,minimal_response:!0,no_attributes:!0}),a=[];for(let[s,d]of Object.entries(o))for(let h=1;h<d.length;h++){let f=Zi(this.labels.get(s),d[h-1].s,d[h].s);f&&a.push([d[h].lu,...f])}a.sort((s,d)=>d[0]-s[0]);let n=this._hass.config.time_zone,i=JSON.stringify([n,a]);this.signature!==i&&(this.events=a,this.renderEvents(a,n),this.signature=i),e.textContent=a.length?"":"За последние 7 дней событий не зарегистрировано."}catch{e.textContent="Не удалось обновить историю. Повтор через 30 секунд."}finally{this.loading=!1}}renderEvents(e,t){let o=new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"long",timeZone:t}),a=new Intl.DateTimeFormat("ru-RU",{hour:"2-digit",minute:"2-digit",second:"2-digit",timeZone:t}),n=document.createDocumentFragment(),i="",s=Math.min(this.limit,e.length);for(;s<e.length&&Math.floor(e[s][0])===Math.floor(e[s-1][0]);)s++;this.shown=s;let d=this.shadowRoot.querySelector("button");d.hidden=s===e.length,d.textContent="Показать ещё · "+s+" из "+e.length;for(let[h,f,m,u]of e.slice(0,s)){let p=new Date(h*1e3),v=o.format(p);if(v!==i){let M=document.createElement("h3");M.textContent=v,n.append(M),i=v}let y=document.createElement("div");y.className="row",y.style.setProperty("--tone",u),y.innerHTML='<span class="disc" aria-hidden="true"><ha-icon></ha-icon></span><span class="event"></span><time></time>',y.querySelector("ha-icon").setAttribute("icon","mdi:"+f),y.querySelector(".event").textContent=m;let z=y.querySelector("time");z.dateTime=p.toISOString(),z.textContent=a.format(p),n.append(y)}this.shadowRoot.querySelector(".list").replaceChildren(n)}};customElements.get("q5l-audi-activity-card")||customElements.define("q5l-audi-activity-card",kt);var Yi=`
:host{display:block;color:var(--primary-text-color);font:14px/1.45 var(--paper-font-body1_-_font-family,system-ui)}
*{box-sizing:border-box}
details{margin:0 0 10px;border:1px solid var(--divider-color,#8885);border-radius:14px;overflow:hidden}
summary{cursor:pointer;padding:14px;font-weight:600;background:var(--secondary-background-color,#8881)}
section{padding:12px 14px;display:grid;gap:12px;min-width:0}
[hidden]{display:none!important}label{display:grid;gap:4px;min-width:0}
label span{font-size:13px;font-weight:500}
input,select,button{font:inherit;color:inherit;width:100%;min-width:0;padding:10px;border:1px solid var(--divider-color,#8887);border-radius:9px;background:var(--card-background-color,#8881)}
input:focus,select:focus,button:focus-visible{outline:2px solid var(--primary-color,#168bd2);outline-offset:1px}
input:invalid{border-color:var(--error-color,#e74a57)}
p,small{margin:0;color:var(--secondary-text-color);font-size:12px}
.row{display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer}
input[type=checkbox]{width:21px;height:21px;accent-color:var(--primary-color,#168bd2)}
.lights{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
button{cursor:pointer;font-size:13px}
button[aria-pressed=true]{border-color:var(--primary-color,#168bd2);box-shadow:inset 0 0 0 1px var(--primary-color,#168bd2)}
svg{display:block;margin:0 auto 6px;max-width:145px;border-radius:6px;background:#1a0b10}
output{color:var(--secondary-text-color);font-size:12px}
`;function Ki(r){let e=["M0 0H30V11H14L11 9H0ZM3 3V6H27V3Z","M0 0H30V11L27 7H3L0 11Z","M0 0H30V11H17L14 7H27V3H3Z","M0 7H27V0H30V11H14L11 10H0Z"][r-1];return`<svg viewBox="0 0 148 47" aria-hidden="true"><g fill="#ff1930">
 <path d="M8 7L13 8L15 34L10 39ZM16 8L21 9L22 28L18 31ZM24 31L28 27H135L139 31Z"/>
 ${[28,63,98].map((t,o)=>`<g transform="translate(${t},${10+o})"><path fill-rule="evenodd" d="${e}"/>${r===2?"":'<path stroke="#821323" stroke-width=".8" d="M17 7l3 4m1-4 3 4m1-4 3 4"/>'}</g>`).join("")}</g></svg>`}var Ji=[[1,"Шкалы"],[2,"Компакт"],[3,"Карта"],[4,"Диагностика"],[5,"Журнал"]],vi={tank_capacity:[1,250],snow_after:[0,168],snow_deep_after:[1,720],"route_map.default_zoom":[1,20]},eo=new Set(["snow","show_tests","show_map","show_diagnostics","show_journal","journal.doors_only","use_cards"]),ee=(r,e,t,o)=>{let a=vi[r],n=eo.has(r),i=t?`<select name="${r}">${t.map(([s,d])=>`<option value="${s}">${d}</option>`).join("")}</select>`:`<input name="${r}" type="${n?"checkbox":a?"number":"text"}" ${a?'min="'+a[0]+'" max="'+a[1]+'" step="1"':""}
  ${o?'list="'+o+'" pattern="'+(o==="prefix"?"[a-z0-9_]+":o+"[.][a-z0-9_]+")+'" autocapitalize="off" autocomplete="off" spellcheck="false"':""}>`;return`<label class="${n?"row":""}"><span>${e}</span>${i}</label>`},Re=(r,e,t=!1)=>`<details ${t?"open":""}><summary>${r}</summary><section>${e}</section></details>`,gi=(r,e)=>Object.entries(r).map(([t,o])=>ee("entities."+t,o,null,e)).join(""),to=`<style>${Yi}</style>
${Re("Автомобиль",ee("name","Название")+ee("prefix","Префикс сущностей",null,"prefix")+"<output></output><p>Введите общую часть имени без домена и завершающего подчёркивания. Отдельные датчики можно заменить ниже.</p>"+ee("camera","Начальный ракурс",He)+ee("initial_view","Приборная панель при открытии",Ji)+ee("show_tests","Проверка сценариев в предпросмотре")+"<p>Нажмите на модель для демо или удерживайте её для выбора ракурса и проверки сценариев. Удерживайте приборку, чтобы переключаться между основными вкладками и меню диагностики и журнала. После перезагрузки применяются начальные настройки.</p>",!0)}
${Re("Задние фонари OLED",'<div class="lights" role="group" aria-label="Световая подпись">'+[1,2,3,4].map(r=>'<button type="button" data-signature="'+r+'">'+Ki(r)+(r===4?"Dynamic":"Вариант "+r)+"</button>").join("")+"</div><p>Рисунок сохраняется в этой карточке. Команды автомобилю не отправляются.</p>",!0)}
${Re("Окружение и качество",ee("season","Сезон",[["","По календарю"],[0,"Зима"],[1,"Весна"],[2,"Лето"],[3,"Осень"]])+ee("light","Освещение",[["","По солнцу"],[31,"День"],[1,"Закат"],[-22,"Ночь"]])+ee("snow","Накопление снега зимой")+ee("snow_after","Тонкий слой после стоянки, ч")+ee("snow_deep_after","Глубокий слой после стоянки, ч")+ee("resolution","Предел плотности пикселей",[[1,"1×"],[1.5,"1,5×"],[2,"2×"],[3,"3×"]]))}
${Re("Топливо и приборы",ee("fuel_percent","Уровень топлива, %",null,"sensor")+ee("fuel_to_full","До полного бака, л",null,"sensor")+ee("tank_capacity","Объём бака для расчёта, л")+"<p>Расчёт используется только при отсутствии показаний соответствующего датчика.</p>"+gi(Oe,"sensor"))}
${Re("Двери, охрана и состояние",gi(Te,"binary_sensor"))}
${Re("Карта, диагностика и журнал",ee("show_map","Карта")+ee("route_map.entity","GPS-трекер",null,"device_tracker")+ee("route_map.default_zoom","Масштаб карты")+ee("show_diagnostics","Диагностика")+ee("use_cards","Использовать подключённые карточки диагностики")+ee("show_journal","Журнал")+ee("journal.doors_only","Только события дверей"))}
${["prefix","sensor","binary_sensor","device_tracker"].map(r=>'<datalist id="'+r+'"></datalist>').join("")}`,qt=class extends HTMLElement{constructor(){super();let e=this.attachShadow({mode:"open"});e.innerHTML=to,e.addEventListener("change",t=>{let o=t.target;if(!o.name||!o.reportValidity())return;let a=o.type==="checkbox"?o.checked:o.value.trim();a===""?a=void 0:(o.tagName==="SELECT"||vi[o.name])&&(a=Number(a)),this.commit(o.name,a)});for(let t of e.querySelectorAll("button"))t.onclick=()=>this.commit("oled",+t.dataset.signature);e.addEventListener("focusin",t=>{let o=t.target.list;if(!o||!this.ha)return;let a=Object.keys(this.ha.states),n=o.id==="prefix"?[...new Set(a.map(i=>/^binary_sensor\.(.+)_driver_door$/.exec(i)?.[1]).filter(Boolean))]:a.filter(i=>i.startsWith(o.id+"."));o.replaceChildren(...n.sort().map(i=>new Option(this.ha.states[i]?.attributes?.friendly_name||i,i)))})}setConfig(e){this.config=e,this.update()}set hass(e){this.ha=e,this.count()}count(){if(!this.config||!this.ha)return;let e=Object.values(Ie(this.config).ids);this.shadowRoot.querySelector("output").textContent="Найдено датчиков "+e.filter(t=>this.ha.states[t]).length+" из "+e.length}update(){let e=this.config,t=Ie(e),o=this.shadowRoot;for(let a of o.querySelectorAll("button"))a.setAttribute("aria-pressed",String(+a.dataset.signature===t.oled));for(let a of o.querySelectorAll("[name]")){let[n,i]=a.name.split("."),s=i?e[n]?.[i]:e[n];a.type==="checkbox"?a.checked=s??!["show_tests","journal.doors_only"].includes(a.name):a.tagName==="SELECT"?a.value=t[n]??"":(a.value=s??"",a.placeholder=n==="entities"?Qe(t.prefix,i):{"route_map.entity":t.tracker,"route_map.default_zoom":15,snow_after:1,snow_deep_after:t.deepHours}[a.name]??t[n]??""),a.name==="use_cards"&&(a.closest("label").hidden=!t.cards.length),a.name==="snow_deep_after"&&(a.min=t.lightHours+1)}this.count()}commit(e,t){let o={...this.config},[a,n]=e.split("."),i=n?o[a]={...o[a]}:o;t===void 0?delete i[n||a]:i[n||a]=t,a==="snow_after"&&o.snow_deep_after<=t&&(o.snow_deep_after=t+1),this.setConfig(o),this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:o},bubbles:!0,composed:!0}))}};customElements.get("audi-q5l-editor")||customElements.define("audi-q5l-editor",qt);var Ct=class extends HTMLElement{constructor(){super(),this.attachShadow({mode:"open"}).innerHTML=`<style>
  :host{display:block;color:#f4f6fa;font:14px/1.35 system-ui}
  dl{margin:0;padding:8px 16px;display:grid;grid-template-columns:1fr auto;gap:0 12px}
  dt,dd{margin:0;padding:10px 0;border-bottom:1px solid #ffffff18}
  dd{font-weight:550;text-align:right;font-variant-numeric:tabular-nums}
  dt{color:#c6cdd6}p{padding:10px 16px}
  </style><dl></dl><p>Нет данных. Проверьте префикс и привязки датчиков.</p>`}setConfig(e){this.config=e}set hass(e){let t=this.config,o=[];for(let[n,i]of Object.entries({...t.ids,fuel_percent:t.fuel_percent,fuel_to_full:t.fuel_to_full})){let s=e.states[i];if(!s)continue;let d=Te[n]||Oe[n]?.split(",")[0]||(n==="fuel_percent"?"Топливо":"До полного бака"),h=e.formatEntityState?.(s)??s.state;o.push([d,h])}let a=JSON.stringify(o);a!==this.last&&(this.last=a,this.shadowRoot.querySelector("p").hidden=o.length>0,this.shadowRoot.querySelector("dl").replaceChildren(...o.flatMap(n=>n.map((i,s)=>{let d=document.createElement(s?"dd":"dt");return d.textContent=i,d}))))}};customElements.get("q5l-diagnostics")||customElements.define("q5l-diagnostics",Ct);var{min:K,max:T,sin:W,cos:I,PI:qe}=Math,ae=qe/180,_t={9:0,10:180,11:90,12:-90},oo=[...He,[6,"Мотор"],[7,"Багажник"],[8,"Колесо"]],Ue={5:[0,1.3,-.165,0,-21.06,1.2],13:[.365,1.28,.025,-9,-17,1.08],14:[-.365,1.28,.025,12,-16,1.08],15:[0,1.31,-1.055,0,-13,1.23]};function qi(r,e,t,o){return r in _t?[_t[r],5]:[(37.5+102.5*t)*(1-e)+90*e,(3.28+1.24*t+3*o)*(1-e)+90*e]}var bi,ke,at=r=>new URL(r,import.meta.url).href,Ci=at("q5l-fy6-three.js?v=2");async function ro(){let r=at("q5l-device.glb");async function e(s){if(s.byteLength!==15402940)return!1;if(!globalThis.crypto?.subtle)return!t;let d=await crypto.subtle.digest("SHA-256",s);return btoa(String.fromCharCode(...new Uint8Array(d)))===Qt}let t;try{globalThis.crypto?.subtle&&(t=await caches.open("audi-q5l-model"));let s=await t?.match(r);if(s){let d=await s.arrayBuffer();if(await e(d))return d;await t.delete(r)}}catch{}let o={cache:"force-cache"};async function a(s){if(!await e(s))throw Error("Повреждён файл 3D-модели");try{t?.put(r,new Response(s)).catch(()=>{})}catch{}return s}let n=await fetch(at("q5l-s21.bin"),o);if(!n.ok)throw Error("Модель · HTTP "+n.status);let i=typeof DecompressionStream<"u"?await new Response(n.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer():(await import(Ci)).gunzipSync(new Uint8Array(await n.arrayBuffer())).buffer;return a(Ot(i))}async function ao(r,e,t){let o=import(Ci),a=bi??=ro().finally(()=>bi=null),n=new Image;n.crossOrigin="anonymous",n.src=at("q5l-v6-asphalt.jpg");let[i,{scene:s}]=await Promise.all([o,Promise.all([o,a]).then(([z,M])=>(e.throwIfAborted(),new z.GLTFLoader().parseAsync(M,""))),n.decode()]),d=new i.Texture(n);d.needsUpdate=!0;let h=new i.Scene,f=new i.PerspectiveCamera(18,1.64,.018,138);h.add(s);let m,u,p;function v(z){let M=new Set,H=U=>{U&&!M.has(U)&&(M.add(U),U.dispose?.())};z.traverse(U=>{if(H(U.geometry),U.material){for(let se of Object.values(U.material))se?.isTexture&&(se.image?.close?.(),H(se));H(U.material)}})}function y(){h.traverse(z=>z.shadow?.dispose()),v(h),p?.(),u?.dispose(),m?.dispose()}try{let H=function(l){Object.assign(l.uniforms,M)},$e=function(l){return()=>(l=Math.imul(l,1664525)+1013904223>>>0,l/4294967296)},ne=function(l){let c=document.createElement("canvas");c.width=1536,c.height=1024;let x=c.getContext("2d"),b=$e(6551+l),g=(A,N)=>A+(N-A)*b();function _(A,N,Q,X,B,q){x.beginPath(),x.strokeStyle=q,x.lineWidth=B,x.moveTo(A,N),x.lineTo(Q,X),x.stroke()}function k(A,N,Q,X,B,q=28){for(let C=0;C<q;C++){let D=b()*6.283,S=Math.sqrt(b()),P=A+I(D)*Q*S,w=N+W(D)*X*S,L=g(1.2,4.7);x.fillStyle=B[Math.floor(b()*B.length)],x.fillRect(P,w,L*1.25,L)}}let E=[["#152732","#283940","#3a5059","#415966","#526879"],["#46502d","#686c3d","#91854a","#aab75c","#b9be77"],["#132d26","#1f4031","#31583a","#51763d","#84974d"],["#682314","#ae3911","#d6600c","#eb8917","#ffbb2c"]],V=["#90a5bb","#c6d6e5","#f5fbff","#e1eef7"];for(let A=0;A<8;A++){x.save(),x.translate(A%4*384,Math.floor(A/4)*512),x.beginPath(),x.rect(6,5,372,500),x.clip(),x.lineCap="round";let N=l===3&&A%2?["#64160d","#962211","#c5330f","#eb5519","#ff8435"]:E[l],Q=l===0?"#38414a":"#40372c";if(A<2||l===0&&A===5){let B=l===0?N:["#122423","#193932","#274939","#375944","#466946"],q=g(-18,18),C=g(377,492);_(192,510,192+q,33,9,Q),_(195,507,193+q,38,2,"#817865");for(let D=0;D<165;D++){let S=C-D*(C-16)/165,P=192+q*(1-S/505),w=D%2?1:-1,L=(.3*S+14)*g(.24,1.12),R=L*g(.12,.53),j=P+L*w,F=S+R;_(P,S,j,F,1.7,B[0]);for(let Z=0;Z<9;Z++){let Y=Z/9,de=P+(j-P)*Y,fe=S+R*Y+W(Y*qe)*6,he=g(7,25)*(1.13-.37*Y);_(de,fe,de+w*he*.8,fe+he,1.7,B[1]),k(de,fe+5,12,10,B,15),!l&&D%3!==0&&k(de,fe-3,11,4,V,9)}}}else if(A<6){let C=function(S,P,w,L,R,j){let F=S+L*W(w),Z=P-L*I(w);if(_(S,P,F,Z,R,j>3?q:Q),R>3){_(S-R*.27,P,F-R*.27,Z,R*.25,"#23222799");for(let Y=0;Y<12;Y++){let de=b(),fe=S+(F-S)*de,he=P+(Z-P)*de;_(fe-R*.36,he,fe+R*g(-.2,.43),he+g(-2,3),g(.45,2.4),"#201d1ba3")}}if(!j){l===0?b()<.42&&k(F,Z,8,2,V,5):(l!==1||b()<.44)&&k(F,Z,l===1?10:17,l===1?6:14,N,l===1?12:46);return}for(let Y of[-1,1])C(F,Z,w*.71+Y*g(.17,.79),L*g(.61,.78),R*.66,j-1);j===3&&C(F,Z,w*.56,L*.81,R*.62,j-1)},q=A===2?"#848786":Q,D=192+g(-16,16);C(192,509,(D-192)/145,146,14,7);for(let S=0;S<13;S++){let P=g(166,442),w=S%2?1:-1;P<337||C(192+(D-192)*(509-P)/146,P,w*g(.65,1.2),g(27,61),g(1.8,4.2),4)}}else for(let B=0;B<76;B++){let q=g(34,342),C=485-g(40,315)*W(qe*q/384),D=q+g(-22,22);_(q,509,D,C,g(1,3),Q);for(let S=0;S<6;S++){let P=D+g(-34,34),w=C+g(-65,8);_(D,C+26,P,w,1.6,Q),(l!==0||A===6)&&k(P,w,24,16,N,43),l||k(P,w-6,21,6,V,20)}}x.restore()}let $=new i.CanvasTexture(c);return $.colorSpace=i.SRGBColorSpace,$},We=function(l,c){let x=document.createElement("canvas");x.width=1024,x.height=512;let b=x.getContext("2d"),g=$e(771),_=256,k=b.createLinearGradient(0,0,0,512);k.addColorStop(0,["#6589b1","#87acc7","#4584c9","#8392a1"][l]),k.addColorStop(.46,["#eff8ff","#e9f8ff","#fff8dc","#d6d2c8"][l]),k.addColorStop(.51,["#586271","#394046","#314955","#403d39"][l]),k.addColorStop(1,["#171d26","#131719","#352820","#171619"][l]),b.fillStyle=k,b.fillRect(0,0,1024,512);for(let $=0;$<104;$++){let A=(l===2?24:72)+g()*(l===2?54:114),N=$*10,Q=Math.floor(g()*6);for(let X of[0,-1024])b.drawImage(c.image,Q%4*384,Math.floor(Q/4)*512,384,512,N+X,_-A,A*.59,A)}let E=new i.CanvasTexture(x);E.colorSpace=i.SRGBColorSpace,E.mapping=i.EquirectangularReflectionMapping;let V=new i.PMREMGenerator(m);try{return{skyTex:E,baked:V.fromEquirectangular(E)}}finally{V.dispose()}},je=function(){let l=new i.PlaneGeometry(1,1),c=l.attributes.position.constructor,x=[],b=[],g=[],_=[],k=$e(239);function E(A,N,Q,X,B,q){let C=x.length/3,D=.64+k()*.6;for(let S=0;S<4;S++)x.push(A,Q,N),b.push(S%2,S>>1),_.push(X,B,D,q);g.push(C,C+1,C+2,C+2,C+1,C+3)}for(let[A,N,Q,X]of[[65,83,10,0],[48,119,10,0],[36,159,9,0],[24,89,12,1],[15,71,9,1],[9,54,10,1],[5.7,26,10,1],[5,150,1.54,2],[3.65,330,.52,3]])for(let B of[-1,1])for(let q=0;q<N;q++){let C=208*((q+k()*.92)/N-.5),D=A*(.87+.28*k());if(B>0&&X===1&&(D+=7.5),B>0&&X>1)continue;let S=X>=2?6+(k()>.43?1:0):Math.floor(k()*6);E(B*D,C,Q*(.54+.81*k()),S,X>=2?1.36+k():.39+.31*k(),X)}l.setAttribute("position",new c(new Float32Array(x),3)),l.deleteAttribute("normal"),l.setAttribute("uv",new c(new Float32Array(b),2)),l.setAttribute("spec",new c(new Float32Array(_),4)),l.setIndex(g);let V=new i.MeshBasicMaterial({transparent:!0,depthWrite:!1,toneMapped:!1});V.onBeforeCompile=A=>{H(A);let N=`uniform float qSeason,qTravel,qLight,qAmber,qDrive; varying vec2 treeUV; varying vec4 mist;varying vec3 qRay;
`;A.vertexShader=N+`attribute vec4 spec;
`+A.vertexShader.replace("#include <project_vertex>",`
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
   `),A.fragmentShader=N+se+A.fragmentShader.replace("#include <map_fragment>",`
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
   `)};let $=new i.Mesh(l,V);return $.name="Woodland",$.frustumCulled=!1,$.renderOrder=-5,h.add($),$},Pt=function(l,c){let x=document.createElement("canvas");x.width=x.height=l;let b=x.getContext("2d");c(b,l);let g=new i.CanvasTexture(x);return g.anisotropy=4,g},Be=function(l,c,x=""){l.customProgramCacheKey=()=>l.name+"fy6",l.onBeforeCompile=b=>{b.vertexShader=`varying vec3 qp;
`+b.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 qp=position;`),b.fragmentShader=`varying vec3 qp;
`+b.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
`+c).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
`+x)}},Hi=function(l,c,x,b,g,_,k){let E=new i.Mesh(new i.PlaneGeometry(l,c),new i.MeshBasicMaterial({map:g,color:_,opacity:k,transparent:!0,depthWrite:!1,toneMapped:!1}));return E.rotation.x=-qe/2,E.position.set(x,z+.002,b),E.renderOrder=-2,h.add(E),E},ht=function(l,c,x=!1){let b=new i.SpriteMaterial({map:l,color:c,depthWrite:!1,transparent:!0,toneMapped:!1});x&&(b.blending=i.AdditiveBlending);let g=new i.Sprite(b);return g.renderOrder=4,h.add(g),g},Rt=function(){let l=[s,...ct,dt,Ye],c=373,x=817,b=.006,g=new Float32Array(c*x),_=new Uint8Array(c*x),k=q=>(q-(c-1)/2)*b,E=q=>(q-(x-1)/2)*b;for(let q of[...ct,Ye,dt])q.rotation.set(0,0,0);s.updateMatrixWorld(!0),s.traverse(q=>{if(!q.isMesh||!["Paint","Windows","Dark_glass","Black optics","Glass_Light","Light_Map","mirror"].includes(q.material.name))return;let C=T(0,l.indexOf(q.parent)),D=q.geometry.attributes.position,S=q.geometry.index,P=new i.Vector3,w=new Float32Array(D.count*3);for(let L=0;L<D.count;L++)P.fromBufferAttribute(D,L).applyMatrix4(q.matrixWorld),w[3*L]=P.x/b+(c-1)/2,w[3*L+1]=P.y,w[3*L+2]=P.z/b+(x-1)/2;for(let L=0;L<(S?.count||D.count);L+=3){let R=3*(S?S.getX(L):L),j=3*(S?S.getX(L+1):L+1),F=3*(S?S.getX(L+2):L+2);if(T(w[R+1],w[j+1],w[F+1])<.74)continue;let Z=w[R],Y=w[R+2],de=w[j]-Z,fe=w[j+2]-Y,he=w[F]-Z,ce=w[F+2]-Y,oe=de*ce-fe*he;if(Math.abs(oe)<1e-5)continue;let Ce=T(0,Math.ceil(K(Z,w[j],w[F]))),ye=K(c-1,T(Z,w[j],w[F])),we=T(0,Math.ceil(K(Y,w[j+2],w[F+2]))),be=K(x-1,T(Y,w[j+2],w[F+2]));for(let _e=we;_e<=be;_e++)for(let xe=Ce;xe<=ye;xe++){let De=((xe-Z)*ce-(_e-Y)*he)/oe,O=((_e-Y)*de-(xe-Z)*fe)/oe;if(De<0||O<0||De+O>1)continue;let te=(1-De-O)*w[R+1]+De*w[j+1]+O*w[F+1],me=_e*c+xe;te>g[me]&&te>.74&&(g[me]=te,_[me]=C)}}});let V=new Float32Array(g.length),$=Float64Array.from({length:c},(q,C)=>Math.abs(k(C))**4),A=(q,C,D)=>{let S=K(1,T(0,(D-q)/(C-q)));return S*S*(3-2*S)};for(let q=0;q<x;q++){let C=E(q),D=.598+.024*A(-1.5,-.4,C)+.146*A(.13,1.14,C)-.071*A(1.47,1.99,C)-.159*A(1.96,2.24,C)+.061*A(-1.9,-2.14,C);for(let S=0;S<c;S++){let P=q*c+S,w=Math.abs(k(S)),L=2.245-.12*w*w-.36*$[S],R=-2.174+.238*w*w+.14*$[S],j=K(D-w,L-C,C-R),F=K(.844-w,w-.792,.51-C,C+1.25);_[P]>=1&&_[P]<=4&&g[P]>1.03&&g[P]<1.16&&(j=T(j,F)),V[P]=j}}for(let q=0;q<c;q++){let C=Math.abs(k(q));if(C>.766)continue;let D=Math.round((.99-.29*C*C)/b)+(x-1)/2,S=Math.round((1.208-.21*C*C)/b)+(x-1)/2,P=g[D*c+q],w=g[S*c+q];if(!(!P||!w))for(let L=D+1;L<S;L++){let R=L*c+q,j=(L-D)/(S-D),F=P*(1-j)+w*j-.019*4*j*(1-j);(!g[R]||g[R]<F)&&(g[R]=F,_[R]=E(L)>1.161-.22*C*C?5:0)}}for(let q of[1,c]){let C=g.slice(),D=_.slice();for(let S=7;S<x-7;S++)for(let P=7;P<c-7;P++){let w=S*c+P;if(!(V[w]<-.042))for(let L=1;L<=6;L++){let R=w-q*L,j=w+q*L;if(C[R]&&C[j]&&Math.abs(C[R]-C[j])<.016+.019*L){let F=.5*(C[R]+C[j])-28e-5*L*L;F>g[w]&&(g[w]+.032<F&&(_[w]=D[R]),g[w]=F)}}}}for(let q of[1,c,1,c]){let C=g.slice();for(let D=5;D<x-5;D++)for(let S=5;S<c-5;S++){let P=D*c+S,w=C[P];if(!w||V[P]<-.028)continue;let L=0,R=0;for(let j=-5;j<=5;j++){let F=C[P+j*q];if(Math.abs(F-w)>.062)continue;let Z=6-Math.abs(j);L+=Z*F,R+=Z}g[P]=T(w-85e-5,L/R)}}let N=new i.MeshStandardMaterial({color:14806262,roughness:.94,side:i.DoubleSide});N.onBeforeCompile=q=>{H(q),q.vertexShader=`uniform float qSnow;attribute float margin;varying vec2 qUV;varying float qRim;
`+q.vertexShader.replace("#include <begin_vertex>",`
    #include <begin_vertex>
    qUV=uv;
    float rim=smoothstep(-.012,.063,margin-.028*(1.-qSnow));
    qRim=rim;
    float swell=.975+.023*sin(uv.x*9.+uv.y*5.)+.014*sin(uv.y*13.-uv.x*6.);
    float slope=.71+.29*smoothstep(.52,.98,normal.y);
    float thick=(.004+qSnow*qSnow*.041)*swell*slope;
    if(abs(uv.x)>.786&&uv.y<.56)thick*=.48;
    transformed.y+=mix(-.016,thick,rim)-.013*(1.-smoothstep(.0,.31,qSnow));
   `),q.fragmentShader=`varying vec2 qUV;varying float qRim;
`+U+q.fragmentShader.replace("#include <map_fragment>",`
    #include <map_fragment>
    float grain=qN(qUV*138.)-.5;
    diffuseColor.rgb*=(.942+.058*qN(qUV*6.)+.037*grain)*(.77+.23*qRim);
   `).replace("#include <normal_fragment_maps>",`
    #include <normal_fragment_maps>
    normal=normalize(normal+.024*vec3(qN(qUV*168.)-.5,qN(qUV*126.)-.5,0.));`)};let Q=l.map(()=>({p:[],uv:[],ix:[],edge:[],ids:new Int32Array(2*c),tags:new Int32Array(2*c)}));function X(q,C,D){if(K(V[q],V[C],V[D])<-.014||!g[q]||!g[C]||!g[D]||T(g[q],g[C],g[D])-K(g[q],g[C],g[D])>.028)return;let S=_[C]===_[D]?_[C]:_[q],P=Q[S],w=l[S].position;for(let L of[q,C,D]){let R=L%(2*c);if(P.tags[R]!==L+1){let j=k(L%c),F=E(Math.floor(L/c));P.tags[R]=L+1,P.ids[R]=P.p.length/3,P.p.push(j-w.x,g[L]-w.y,F-w.z),P.uv.push(j,F),P.edge.push(V[L])}P.ix.push(P.ids[R])}}for(let q=0;q<x-1;q++)for(let C=0;C<c-1;C++){let D=q*c+C;X(D,D+c,D+1),X(D+1,D+c,D+c+1)}let B=[];return Q.forEach(({p:q,uv:C,ix:D,edge:S},P)=>{if(!D.length)return;let w=new i.PlaneGeometry(1,1),L=w.attributes.position.constructor;w.setAttribute("position",new L(new Float32Array(q),3)),w.setAttribute("uv",new L(new Float32Array(C),2)),w.setAttribute("margin",new L(new Float32Array(S),1)),w.deleteAttribute("normal"),w.setIndex(D),w.computeVertexNormals();let R=new i.Mesh(w,N);R.name="Powder "+l[P].name,R.receiveShadow=!0,l[P].add(R),B.push(R)}),B},$t=function(l,c){let x=new i.PlaneGeometry(1,1),b=x.attributes.position.constructor,g=new Float32Array(l*12),_=new Float32Array(l*8),k=[];for(let E=0;E<l;E++){let V=c(E),$=E*4;for(let A=0;A<4;A++)g.set(V,($+A)*3);_.set([0,0,1,0,0,1,1,1],E*8),k.push($,$+1,$+2,$+2,$+1,$+3)}return x.setAttribute("position",new b(g,3)),x.deleteAttribute("normal"),x.setAttribute("uv",new b(_,2)),x.setIndex(k),x},mt=function(){return ut=ut*16807%2147483647,ut/2147483647},Ft=function(l,c){if(!Nt){m.render(h,f);return}if(it.visible=!!l&&l===ot,it.visible||(m.render(h,f),ot=l,l&&((Fe.width!==r.width||Fe.height!==r.height)&&(Me.dispose(),Fe.width=r.width,Fe.height=r.height,Me.needsUpdate=!0),m.copyFramebufferToTexture(Me))),c){m.autoClear=!1;try{m.render(tt,f)}finally{m.autoClear=!0}}},Gt=function(l,c,x,b,g){let _=+l.winter,k=l.day,E=l.amber,V=l.season??(_?0:2);if(V!==vt){let A=ne(V),N=Xe.material.map,Q=We(V,A);Xe.visible=V!==2,Xe.material.map=A,Xe.material.needsUpdate=!N,Ht.value=Q.skyTex,h.environment=Q.baked.texture,h.environmentRotation.y=(_?.641:.624)*2*qe,ft.forEach(X=>X.visible=!!_),N?.dispose(),Ne?.baked.dispose(),Ne?.skyTex.dispose(),Ne=Q,vt=V}M.qSeason.value=V,M.qTravel.value=x;for(let A of ft)A.position.z=A.userData.offset-x%70;if(M.winter.value=_,M.qLight.value=k,M.qAmber.value=E,M.qSnow.value=l.depth,M.qClock.value=c,M.qDrive.value=b,M.qDrift.value=x%600,!Ge&&l.depth>.01&&(Ge=Rt()),Ge)for(let A of Ge)A.visible=l.depth>.01&&!!_;Pe.visible=!!_||V===3;let $=[V,k,E,l.azimuth,l.elevation].join(",");if($!==bt){bt=$;let A=(l.azimuth-126)*ae,N=T(19,K(72,l.elevation))*ae;ie.position.set(6.7*I(N)*W(A),6.7*W(N),6.7*I(N)*I(A)),ie.color.setRGB(.42+.58*k+.35*E,.56+.405*k-.11*E,1-.14*k-.48*E),V===1&&ie.color.setRGB(.63+.4*E,.805,1),ie.shadow.intensity=.62,ie.intensity=.13+k*[1.26,1.97,2.4,.84][V]+E*.74;let Q=1-k;Se.intensity=.24+k*(_?.76:.61)+.054*Q,Se.color.setRGB(.47+k*.28,.63+k*.21,1),Se.groundColor.setRGB(_?.48:.23,_?.58:.22,_?.72:.22),G.intensity=.54+.48*k+.63*E+.14*Q,h.environmentIntensity=(.46+1.02*k+.09*Q)*(_?.95:1),m.toneMappingExposure=.91+.13*k,m.shadowMap.needsUpdate=!0}pe.Paint.envMapIntensity=.81+.36*(1-k)},Bi=function(l,c,x,b,g={winter:!1,day:1,amber:0,depth:0,elevation:41,azimuth:160},_=!1,k=3,E,V){let $=Ue[b],[A,N,Q,X,B,q,C,D,S,P,w,L]=l;Gt(g,c,x,D,q),Ae.visible=C>.01&&!$,gt.opacity=.42*C*(1-D*.57);let R=Pe.visible||Ae.visible,j=_&&R&&vt!==2?[b,E?.az,E?.el,E?.blend,V?.scale,V?.x,V?.y,k,...l,x,g.depth,bt].join("|"):"";if(j&&j===ot)return Ft(j,!0);Ti(l,g.day),dt.rotation.x=-54*ae*L,Ye.rotation.x=68*ae*B;for(let[O,te]of Ai)O.quaternion.setFromAxisAngle(Di,x/.36875).multiply(te);let F=[A,N,Q,X,B,L].map(O=>Math.round(O*48)).join(",");F!==At&&(m.shadowMap.needsUpdate=!0,At=F),d.offset.y=-(x%3)/3,st.value=q;let Z=l[12]??T(q,C),Y=Dt.value,de=oi(Y,Z,B,k),fe=(Y[0]+Y[1]+Y[2]+Y[3])*.25;pe.DashBoard.emissiveIntensity=.07+w*1.91,Ke.value=w,pe.Azure.emissiveIntensity=w*1.52,Ei(l);let he=T(A,N,Q,X),[ce,oe]=qi(b,S,P,he),Ce=.29*(T(A,N)-T(Q,X))*(1-S),ye=.899-.031*P+.142*B+.14*L,we=(.29-.5*P-.14*P*B-.105*C)*(1-S),be=T((4.92+he*.85+P*.56+B*.45)/f.aspect,2.62+.51*P+.46*B+.58*L+.28*he);if(be=be*(1-S)+S*T((5.5+.72*B)/f.aspect,2.92+1.65*he),b in _t){let O=Math.abs(ce)===90;Ce=0,we=O?-.27*B:0,ye=(O?.87:.747)+.23*T(B,L);let te=O?5.56+.76*B:2.96+1.64*he;be=T(te/f.aspect,(O?2.45:2.52)+.62*T(B,L))}if(b===6&&(ce=14,oe=33,ye=.95,we=1.55,Ce=0,be=T(3.36/f.aspect,2.56)),b===7&&(ce=167,oe=12,ye=1.11,we=-1.87,Ce=0,be=T(3.55/f.aspect,2.93)),E&&!$){ce=E.az,oe=E.el;let O=Math.abs(W(ce*ae)),te=Math.abs(I(ce*ae)),me=5.56+.76*B,Le=2.92+1.64*he,Ee=2.42+.69*T(B,L),ge=T((me*O+Le*te*.76)/f.aspect,Ee*I(oe*ae)+(me*te+Le*O)*W(oe*ae)),ve=E.blend;Ce*=1-ve,we+=(-.27*B-we)*ve,ye+=(.87-.12*te*I(oe*ae)+.22*T(B,L)-ye)*ve,be+=(ge-be)*ve}ce*=ae,oe*=ae;let _e=q*Math.pow(T(0,I(ce)*I(oe)),2.2);for(let[O,te,me,Le]of Tt){for(let ge of O)ge.visible=_e>.001&&!$&&b!==8,ge.material.opacity=_e*(.88+.77*(1-g.day));let Ee=T(0,-I(ce));for(let ge=0;ge<4;ge++){let ve=te[ge];ve.material.opacity=Y[ge]*Ee*(.49-.22*g.day),ve.visible=ve.material.opacity>.001&&!$}Le.material.opacity=de*Ee*.32,me.material.opacity=(fe+de*.83)*(.09+.13*(1-g.day)),Le.visible=de>.001&&!$,me.visible=fe+de>.001&&!$}let xe=E&&!$?W(oe)**4:b<5?S:0,De=M.qDolly.value=(24-10.72)*xe*xe;if(f.near=.018+.12*xe*xe,b===8)f.position.set(2.77,.68,1.92),f.lookAt(.905,.383,1.475),f.fov=27;else if($){let[O,te,me,Le,Ee,ge]=$,ve=(E?.az??Le)*ae,xt=(E?.el??Ee)*ae;f.position.set(O,te,me),f.lookAt(O+W(ve)*I(xt),te+W(xt),me+I(ve)*I(xt)),f.fov=2*Math.atan(ge/f.aspect)/ae}else{let O=10.72+De;f.position.set(Ce+O*I(oe)*W(ce),ye+O*W(oe),we+O*I(oe)*I(ce)),f.up.set(-W(oe)*W(ce),I(oe),-W(oe)*I(ce)),f.lookAt(Ce,ye,we),f.up.set(0,1,0),f.fov=2*Math.atan(be/(2*O))/ae}if(re.position.copy(f.position),V){let{width:O,height:te}=r;f.setViewOffset(O,te,O*V.x,te*V.y,O/V.scale,te/V.scale)}else f.view?.enabled?f.clearViewOffset():f.updateProjectionMatrix();Ft(j,R)};e.throwIfAborted(),m=new i.WebGLRenderer({canvas:r,alpha:!0,antialias:!0,preserveDrawingBuffer:!0,powerPreference:"default"}),m.toneMapping=i.ACESFilmicToneMapping,m.toneMappingExposure=1.09,d.colorSpace=i.SRGBColorSpace;let z=.014,M={winter:{value:0},qSeason:{value:0},qTravel:{value:0},qLight:{value:1},qAmber:{value:0},qClock:{value:0},qDolly:{value:0},qDrift:{value:0},qDrive:{value:0},qSnow:{value:0}},U=`
 float qHash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
 }
 float qN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(qHash(i),qHash(i+vec2(1,0)),f.x),mix(qHash(i+vec2(0,1)),qHash(i+1.),f.x),f.y);}
 `,se=`
 vec3 qAir(){
  vec3 color=qSeason<.5?vec3(.62,.752,.89):qSeason<1.5?vec3(.67,.815,.9):qSeason<2.5?vec3(.78,.854,.912):vec3(.59,.58,.555);
  return mix(vec3(.012,.026,.067),color,qLight)+qAmber*vec3(.46,.129,.023);
 }
 `,ue=` // Project every feature onto the same vertical section at the far bank.
 // The bank is fixed in world coordinates, only the water ripples over time.
 vec3 shoreHills(vec3 dir,vec3 base,float travel){
   float t=(88.+cameraPosition.x)/max(.21,-dir.x);
   float h=cameraPosition.y-${z}+t*dir.y;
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
`,re=new i.Mesh(new i.SphereGeometry(122,64,32),new i.MeshBasicMaterial({side:i.BackSide,depthWrite:!1,toneMapped:!1}));re.material.onBeforeCompile=l=>{H(l),l.vertexShader=`varying vec3 qDir;
`+l.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
qDir=position;`),l.fragmentShader=`uniform float qSeason,qLight,qAmber,qTravel;varying vec3 qDir;
`+U+se+ue+l.fragmentShader.replace("#include <map_fragment>",`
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
  `)},re.renderOrder=2,h.add(re),m.shadowMap.enabled=!0,m.shadowMap.type=i.PCFShadowMap,m.shadowMap.autoUpdate=!1;let ie=new i.DirectionalLight(16774371,2.7);ie.position.set(3.2,6,3.8),ie.castShadow=!0,Object.assign(ie.shadow.camera,{left:-3.65,right:3.65,top:3.65,bottom:-3.65,near:.6,far:16}),ie.shadow.camera.updateProjectionMatrix(),ie.shadow.mapSize.set(1024,1024),ie.shadow.radius=5.1,ie.shadow.normalBias=.007,ie.shadow.bias=-32e-5;let Se=new i.HemisphereLight(14543615,9670800,.64),G=new i.DirectionalLight(11325439,1.4);G.position.set(-4,3,-4),h.add(ie,Se,G),d.wrapS=d.wrapT=i.RepeatWrapping,d.anisotropy=4,d.repeat.set(3.5,26);let J=[[.625,.794,2.106],[.753,.81,1.986]],le=J.map(l=>"vec3("+l.join(",")+")"),st={value:0},Mt=`
 uniform float beamPower;
 const vec3 innerLens=${le[0]};
 const vec3 outerLens=${le[1]};
 `,Mi=Mt+`
 float lightOnRoad(vec2 ground,vec3 source,float spread){
   vec2 offset=ground-source.xz;
   float d=offset.y;
   float dy=source.y-${z};
   float width=.11+spread*max(d,0.);
   float crossSlope=(offset.x-.028*d)/width;
   float nearCut=smoothstep(.42,1.92,d/dy);
   float falloff=1./(1.+.055*d*d);
   return nearCut*exp(-crossSlope*crossSlope)*falloff;
 }
 `,Xe=je(),Lt=new Float32Array(16),zt=Kt(i),ze=new i.Mesh(new i.PlaneGeometry(244,244),new i.MeshStandardMaterial({map:d,roughness:.89,color:15461355}));ze.renderOrder=1,d.repeat.set(244/3,244/3),ze.rotation.x=-qe/2,ze.position.y=z-12e-5,ze.receiveShadow=!0,h.add(ze),ze.material.onBeforeCompile=l=>{H(l),l.vertexShader=`varying vec2 qr;
`+l.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
qr=position.xy;`),l.uniforms.beamPower=st,l.uniforms.doorSlides={value:zt},l.uniforms.doorBeams={value:Lt},l.fragmentShader=Jt+Mi+`uniform float qSeason,qClock,qTravel,qLight,qAmber; varying vec2 qr;
`+U+se+ue+l.fragmentShader.replace("#include <map_fragment>",`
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
   vec3 ray=normalize(vec3(qr.x,${z},-qr.y)-cameraPosition);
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
   `).replace("#include <roughnessmap_fragment>",`
   #include <roughnessmap_fragment>
   roughnessFactor-=qSeason<.5?.22:qSeason<1.5?.24:qSeason>2.5?.17:0.;
   `).replace("#include <colorspace_fragment>",`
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
   `)};let Li=Pt(1024,(l,c)=>{l.fillStyle="#acacac",l.fillRect(0,0,c,c),l.translate(c/2,c/2);for(let x of[369,385,390,458,462,467])l.beginPath(),l.arc(0,0,x,0,2*qe),l.strokeStyle=x%2?"#555":"#dadada",l.lineWidth=2,l.stroke();for(let[x,b,g,_]of[["SCORPION",0,37,.078],["PIRELLI",1.57,32,.055],["255/45 R20",qe,29,.048],["PIRELLI",-1.57,32,.055],["105 W  XL",2.4,17,.03],["RADIAL",-.97,15,.029]]){l.save(),l.rotate(b-(x.length-1)*_/2),l.font="italic 900 "+g+"px Arial",l.textAlign="center";for(let k of x)l.fillStyle="#e2e2e2",l.fillText(k,1,-412),l.fillStyle="#393939",l.fillText(k,0,-414),l.rotate(_);l.restore()}}),nt="vec3 qg=fract(floor(qp*1150.)*vec3(.1031,.103,.0973));qg+=dot(qg,qg.yzx+33.33);float dust=fract((qg.x+qg.y)*qg.z);",zi="diffuseColor.rgb*=.39+1.12*dust;float pile=sin(1670.*qp.x+qp.z*710.)*sin(qp.z*1800.);diffuseColor.rgb*=1.+pile*.2;",Pi=`
  float along=atan(qp.y,qp.x)*15.278875;
  float ax=abs(qp.z);
  float tile=along+(ax>.074?abs(ax-.095)*7.:qp.z<-.022?abs(ax-.033)*21.:qp.z*10.);
  float line=abs(fract(tile)-.5);
  float mask=1.-smoothstep(.032,.132,line);
  float grooved=1.-smoothstep(.36,.3685,length(qp.xy));
  diffuseColor.rgb*=(.73+.32*dust)*(1.-mask*.89)*(1.-grooved*.68);
 `,lt="normal=normalize(normal+vec3(dust-.5,fract(dust*6.)-.5,fract(dust*7.)-.5)*.24);",At="",Ze=l=>{let c=s.getObjectByName(l);if(!c)throw Error(l);return c},ct=["FL","RL","FR","RR"].map(l=>Ze("Door_"+l)),dt=Ze("Hood"),Ye=Ze("Tailgate"),Ai=["FL","RL","FR","RR"].map(l=>{let c=Ze("Wheel_"+l);return[c,c.quaternion.clone()]}),Di=new i.Vector3(1,0,0),pe={},Ke={value:0},Dt={value:new Float32Array(26)},Je;if(s.traverse(l=>{if(l.material?.name==="Dark_glass"&&(Je=l),l.material?.name==="Int_cloth")for(let c of l.parent.children)c.material?.name==="Panorama seal"&&c.geometry.attributes.position===l.geometry.attributes.position&&(c.material=l.material)}),Je){let l=Je.material;for(let c of Je.parent.children)c.material?.name==="Panorama seal"&&(c.material=l);Be(l,`
   vec2 panel=vec2(qp.x,qp.z+.588);
   vec2 delta=abs(panel)-vec2(.364-.05,.617-.05);
   float edge=length(max(delta,vec2(0.)))+min(max(delta.x,delta.y),0.)-.05;
   float aa=clamp(fwidth(edge)*.67,.0006,.006);
   float ceramic=smoothstep(-aa,aa,edge);
   diffuseColor.a=mix(opacity,1.,ceramic);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.003,.004,.005),ceramic);
  `)}let Et=new Set;s.traverse(l=>{let c=l.material;if(!c)return;pe[c.name]=c;let x=["Windows","Dark_glass","Glass_Light","Int_Transp"].includes(c.name);if(x?(c.depthWrite=!1,c.forceSinglePass=!0,l.renderOrder=c.name==="Glass_Light"?1:2):c.transparent&&(c.transparent=!1,c.alphaTest=.37),l.castShadow=!x&&c.name!=="Azure",l.receiveShadow=!x,!Et.has(c)&&(Et.add(c),c.name==="Light_Map"&&(c.onBeforeCompile=b=>{b.uniforms.rearPower=Dt,b.vertexShader=`varying vec2 rearXY;
`+b.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
rearXY=vec2(abs(position.x),position.y+modelMatrix[3].y);`),b.fragmentShader=`varying vec2 rearXY;uniform float rearPower[26];
`+b.fragmentShader.replace("#include <tonemapping_fragment>",`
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
    `)}),c.name==="Paint"&&(c.envMapIntensity=1.55,c.clearcoatRoughness=.094,c.roughness=.15),(c.name==="Windows"||c.name==="Dark_glass")&&(c.opacity=c.name==="Windows"?.46:.39,c.color.setRGB(.009,.015,.022),c.envMapIntensity=.8),c.name==="Headlamp"&&(c.color.setRGB(.46,.51,.57),c.customProgramCacheKey=()=>"Q5L-projectors-13",c.onBeforeCompile=b=>{b.uniforms.beamPower=st,b.vertexShader=`varying vec3 lampWorld;
`+b.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 lampWorld=(modelMatrix*vec4(position,1.)).xyz;`),b.fragmentShader=Mt+`varying vec3 lampWorld;
`+b.fragmentShader.replace("#include <emissivemap_fragment>",`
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
    `)}),c.name==="Azure"&&(c.toneMapped=!1,c.color.setRGB(.001,.002,.006),c.emissive.setRGB(.002,.063,1),c.envMapIntensity=0,c.metalness=.96,c.onBeforeCompile=b=>{b.vertexShader=`varying float fibre;
`+b.vertexShader.replace("#include <begin_vertex>",`
     #include <begin_vertex>
     fibre=abs(modelMatrix[3].z)>.5?.055:position.y>.65&&position.y<.8?.08:1.;
    `),b.fragmentShader=`varying float fibre;
`+b.fragmentShader.replace("#include <emissivemap_fragment>",`
     #include <emissivemap_fragment>
     totalEmissiveRadiance*=fibre;
    `)}),c.name==="Rubber"&&(c.map=Li,c.color.setRGB(.031,.033,.036),c.roughness=.71,Be(c,"diffuseColor.rgb=diffuse*texture2D(map,qp.xy/.75+.5).rgb;")),c.name==="Tread"&&Be(c,nt+Pi,lt+"normal=normalize(normal+vec3(.21,-.19,.12)*mask);"),c.name==="Int_cloth"&&(c.customProgramCacheKey=()=>"q5l-black-headliner-111",c.onBeforeCompile=b=>{b.uniforms.trimDay=M.qLight,b.vertexShader=`varying vec3 trimPosition;
`+b.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 trimPosition=position;`),b.fragmentShader=`uniform float trimDay;varying vec3 trimPosition;
`+b.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
      float blackTrim=smoothstep(1.025,1.08,trimPosition.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0065,.0067,.007),blackTrim);
     `).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.97,blackTrim);
     `).replace("#include <opaque_fragment>",`
      float illumination=dot(totalDiffuse+totalSpecular*.12,vec3(.2126,.7152,.0722));
      float blackValue=.0025+.014*illumination/(illumination+.012);
      blackValue+=.010*trimDay*smoothstep(1.40,1.52,trimPosition.y);
      outgoingLight=mix(outgoingLight,blackValue*vec3(.96,.98,1.),blackTrim);
      #include <opaque_fragment>`)}),["Velour","Piping"].includes(c.name)&&Be(c,nt+zi,lt),["Leather","Int_Leather","Int_Metal","carbon","Perforation"].includes(c.name)&&(c.envMapIntensity=.34,c.roughness=c.name==="carbon"?.32:.59,Be(c,nt+"diffuseColor.rgb*=.74+.28*dust;"+(c.name==="Perforation"?"vec2 h=vec2(qp.y*220.,(qp.x+.8*qp.z)*195.);h.x+=.5*mod(floor(h.y),2.);diffuseColor.rgb*=.18+.82*smoothstep(.15,.31,length(fract(h)-.5));":""),lt)),It(c,M.qLight,Ke),["carbon","Leather","Int_Leather","Velour","S chrome"].includes(c.name))){let b=c.onBeforeCompile;c.name==="S chrome"?(c.envMapIntensity=.78,c.roughness=.115,c.customProgramCacheKey=()=>c.name+"cab",c.onBeforeCompile=g=>{g.fragmentShader=g.fragmentShader.replace("#include <opaque_fragment>",`
      vec3 ref=reflect(-normalize(vViewPosition),normal);
      float band=.5+.5*sin(ref.y*10.+ref.x*2.7);
      float line=pow(max(0.,cos(ref.y*8.-.68*ref.x)),9.);
      outgoingLight=outgoingLight*(.32+.54*band)+vec3(.38,.41,.46)*(.11+.65*line);
      #include <opaque_fragment>`)}):c.onBeforeCompile=g=>{b(g),g.uniforms.qInside=Ke,c.name==="Int_Leather"&&(g.vertexShader=`varying float edgeLamp;
`+g.vertexShader.replace("#include <begin_vertex>",`
       #include <begin_vertex>
       edgeLamp=smoothstep(.0,.135,abs(modelMatrix[2].x));
      `),g.fragmentShader=`varying float edgeLamp;
`+g.fragmentShader.replace("#include <emissivemap_fragment>",`
       #include <emissivemap_fragment>
       vec3 loc=vec3(abs(qp.x),qp.y,qp.z);
       float warn=step(length(loc-vec3(.157,-.178,-.942)),.039)+step(length(loc-vec3(.133,-.107,-.700)),.032);
       float lensRed=smoothstep(.015,.095,diffuseColor.r-1.42*max(diffuseColor.g,diffuseColor.b));
       float redLevel=edgeLamp*warn*lensRed;
       totalEmissiveRadiance+=vec3(1.,.001,.003)*redLevel;
      `).replace("#include <colorspace_fragment>",`
       #include <colorspace_fragment>
       gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.046,.078),redLevel);
      `)),g.fragmentShader=`uniform float qInside;
`+g.fragmentShader.replace("#include <emissivemap_fragment>",`
      #include <emissivemap_fragment>
      float dash=exp(-abs(qp.y-.95)*82.)*smoothstep(.38,.50,qp.z)*(1.-smoothstep(.66,.78,qp.z));
      float feet=exp(-length(vec3(abs(qp.x)-.38,qp.y-.43,qp.z-.72))*6.);
      totalEmissiveRadiance+=qInside*vec3(.0005,.012,.29)*(.64*dash+.24*feet);`)}}});let Ei=Wt(pe,Ke),Vt=l=>{let c=document.createElement("canvas");c.width=c.height=256;let x=c.getContext("2d"),b=x.createRadialGradient(128,128,0,128,128,128);return l.forEach(([g,_])=>b.addColorStop(g,"rgba(255,255,255,"+_+")")),x.fillStyle=b,x.fillRect(0,0,256,256),new i.CanvasTexture(c)},Vi=Vt([[0,1],[.5,.9],[.75,.48],[1,0]]),et=Vt([[0,1],[.1,.76],[.32,.2],[.62,.06],[1,0]]),Ti=ei(i,ct,et,Lt),Ri=Pt(192,(l,c)=>{let x=l.createImageData(c,c),b=x.data,g=(_,k)=>W(7*_+k)*I(8*k-1.3*_)+.51*W(19*_+2*k)*I(16*k)+.23*W(37*k+12*_)*I(25*_);for(let _=0;_<c;_++)for(let k=0;k<c;k++){let E=2*k/c-1,V=2*_/c-1,$=(_*c+k)*4;b[$]=b[$+1]=b[$+2]=255,b[$+3]=T(0,1-E*E-V*V)**1.64*(158+74*g(E,V))}l.putImageData(x,0,0)}),Tt=[];for(let l of[-1,1]){let c=J.map(([_,k,E])=>{let V=ht(et,12641023,!0);return V.position.set(_*l,k,E+.004),V.material.depthTest=l<0,V.scale.set(.425,.35,1),V}),x=[[.77,.45],[.71,.51],[.62,.58],[.514,.64]].map(([_,k])=>{let E=ht(et,16712218,!0);return E.scale.set(.3,.21,1),Ye.add(E),E.position.set(_*l,-.57,-k),E}),b=Hi(.99,1.5,.63*l,-2.62,Vi,14945291,0);b.material.blending=i.AdditiveBlending;let g=ht(et,16716304,!0);g.scale.set(.62,.23,1),g.position.set(.62*l,.59,-2.31),Tt.push([c,x,b,g])}let Ht={value:null},Ne=null;u={dispose(){zt.dispose(),Ne?.baked.dispose(),Ne?.skyTex.dispose()}};for(let l of[pe.Paint,pe.Windows]){let c=l===pe.Paint;l.customProgramCacheKey=()=>c?"lacquer7":"tint7",l.onBeforeCompile=x=>{H(x),x.uniforms.sharpEnv=Ht,x.fragmentShader=`uniform sampler2D sharpEnv;uniform float winter,qLight,qAmber,qTravel;
`+x.fragmentShader.replace("#include <opaque_fragment>",`
    vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    vec2 suv=vec2(fract(atan(R.z,R.x)*.15915494+.5+mix(.624,.641,winter)),clamp(.507+asin(clamp(R.y,-1.,1.))*.31830989,.002,.998));
    suv.x=fract(suv.x+qTravel*.0056);vec3 forest=texture2D(sharpEnv,suv,.27).rgb;
    float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    vec3 envTint=mix(vec3(.39,.55,.88),vec3(.93,.96,1.),qLight)+qAmber*vec3(.64,.16,-.21);
    float strip=exp(-abs(R.y-.19)*9.)*.017+exp(-abs(R.y+.48)*13.)*.008;
    vec3 gloss=(forest*(.048+.12*grazing)+strip)*envTint;
    outgoingLight*=${c?".68":".92"};outgoingLight+=gloss*.71*${c?"1.":"1.38"};
    ${c?"outgoingLight*=1.+.38*(1.-qLight);":""}
    #include <opaque_fragment>`)}}let $i=`
 vec3 loadedTyre(vec3 p){
   float sag=.36875-sqrt(max(.01,.36875*.36875-p.z*p.z));
   float delta=${z}-sag;
   float blend=max(0.,.005-abs(delta));
   float lift=max(0.,delta)+blend*blend/.02;
   float r=length(p.yz);
   float side=smoothstep(.259,.315,r)*(1.-smoothstep(.336,.36875,r));
   float footprint=1.-smoothstep(.025,.149,abs(p.z));
   p.x+=sign(p.x)*.006*side*footprint*smoothstep(.092,.119,abs(p.x));
   p.y+=lift*smoothstep(.262,.363,-p.y);
   return p;
 }
 `;for(let l of[pe.Rubber,pe.Tread]){let c=l.onBeforeCompile;l.customProgramCacheKey=()=>l.name+"-load11",l.onBeforeCompile=x=>{c(x),x.vertexShader=$i+`varying vec3 axlePos;
`+x.vertexShader.replace("#include <defaultnormal_vertex>",`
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
    `).replace("#include <begin_vertex>",`
     #include <begin_vertex>
     transformed+=(axlePos-tyre)*Q;
    `),x.fragmentShader=`varying vec3 axlePos;
`+x.fragmentShader.replace("#include <opaque_fragment>",`
    float underWing=smoothstep(.126,.355,axlePos.y);
    float sidewall=smoothstep(.107,.126,abs(axlePos.x));
    float touching=1.-smoothstep(.0,.046,axlePos.y+.36875-${z});
    outgoingLight*=(1.-underWing*(.85-.44*sidewall))*(1.-.55*touching);
    #include <opaque_fragment>`)}}for(let l of[pe.Suspension,pe["Black optics"],pe.Paint]){let c=l.onBeforeCompile,x=l===pe.Paint;l.customProgramCacheKey=()=>l.name+"-inner11",l.onBeforeCompile=b=>{c(b),b.vertexShader=`varying vec3 wellPosition;
`+b.vertexShader.replace("#include <begin_vertex>",`
    #include <begin_vertex>
    wellPosition=(modelMatrix*vec4(position,1.)).xyz;
   `),b.fragmentShader=`varying vec3 wellPosition;
`+b.fragmentShader.replace("#include <opaque_fragment>",`
    vec3 wp=wellPosition;
    float dz=min(abs(wp.z-1.475),abs(wp.z+1.432));
    float radius=length(vec2(wp.y-.36875,dz));
    float pocket=smoothstep(.41,.545,abs(wp.x))*(1.-smoothstep(.44,.49,radius));
    float occlusion=pocket*(.65+.35*smoothstep(.19,.62,wp.y));
    ${x?`
    float lip=(1.-smoothstep(.435,.465,radius))*(1.-smoothstep(.924,.946,abs(wp.x)));
    outgoingLight*=1.-occlusion*lip*.87;
    `:`
    vec3 felt=vec3(.0012,.0014,.0018)+min(outgoingLight*.055,vec3(.003,.0036,.0045));
    outgoingLight=mix(outgoingLight,felt,occlusion);
    `}
    #include <opaque_fragment>`)}}let pt=new i.Mesh(new i.BoxGeometry(1.45,.065,1.22),new i.MeshStandardMaterial({color:1382170,roughness:.84}));pt.position.set(0,.35,1.52),pt.receiveShadow=!0,s.add(pt);let ft=[];for(let l of[-1,1]){let c=new i.PlaneGeometry(3.1,70,24,370),x=c.attributes.position;for(let g=0;g<x.count;g++){let _=x.getX(g),k=x.getY(g),E=l,V=.17+.045*W(k*1.6)+.052*W(k*.56+l)+.022*I(k*4+_*3),$=_+.15*W(k*1.17)+.055*I(k*3),A=V*Math.exp(-$*$*1.88)+.013*W(k*5+_*9)+.009*W(13*_-6*k)+.01*I(k*13)-.036,N=Math.min(1,(35-Math.abs(k))*.67);A=(A+.025)*N*N*(3-2*N)-.025,x.setXYZ(g,l*(3.92+_),A,k)}c.computeVertexNormals();let b=new i.Mesh(c,new i.MeshStandardMaterial({color:10531527,roughness:.98,side:i.DoubleSide}));b.material.transparent=!0,b.material.depthWrite=!1,b.renderOrder=-4,b.material.onBeforeCompile=g=>{g.vertexShader=`varying float bankY;
`+g.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 bankY=position.y;`),g.fragmentShader=`varying float bankY;
`+g.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
 diffuseColor.a*=smoothstep(.0,.092,bankY);`)},b.position.y=z,b.receiveShadow=!0;for(let g=-1;g<2;g++){let _=g?b.clone():b;_.userData.offset=g*70,ft.push(_),h.add(_)}}let ut=71036,ji=$t(4700,()=>[mt()*18-9,mt()*7,mt()*20-10]),jt=new i.MeshBasicMaterial({transparent:!0,depthWrite:!1,toneMapped:!1});jt.onBeforeCompile=l=>{H(l);let c=`uniform float qSeason,qClock,qDrive,qDrift,qDolly;varying vec2 qUV;varying float qA,qKind,qSeed;
`;l.vertexShader=c+l.vertexShader.replace("#include <project_vertex>",`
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
  `),l.fragmentShader=c+`uniform float qLight;
`+l.fragmentShader.replace("#include <map_fragment>",`
   diffuseColor.rgb=vec3(.82,.916,1.)*(.46+.54*qLight);
   diffuseColor.a=qA*(1.-smoothstep(.05,1.,dot(qUV,qUV)));
   if(qKind>1.5){
    diffuseColor.rgb=mix(vec3(.82,.085,.003),vec3(.92,.56,.05),fract(qSeed*361.))*(.21+.79*qLight);
    diffuseColor.a=qA*(1.-smoothstep(.65,.94,length(qUV)+.1*cos(5.*atan(qUV.y,qUV.x))));
   }
  `)};let Pe=new i.Mesh(ji,jt);Pe.frustumCulled=!1,Pe.renderOrder=8,h.add(Pe);let gt=new i.MeshBasicMaterial({map:Ri,color:16120063,depthWrite:!1,transparent:!0,toneMapped:!1});gt.onBeforeCompile=l=>{H(l),l.vertexShader=`uniform float qClock,qDrive;varying float puffAlpha;
`+l.vertexShader.replace("#include <project_vertex>",`
   float side=position.x,i=position.y;
   float u=fract(qClock*.57+i+(side+1.)*.14);
   vec3 center=vec3(side*(.613+.18*u)+.103*u*sin(i*25.+qClock*3.),
                    .223+.48*u*u+.068*u*sin(48.*i+qClock*3.),-2.37-u*(1.46+qDrive*1.1));
   vec4 mvPosition=modelViewMatrix*vec4(center,1.);
   float a=5.*i+qClock*(i-.51)*1.8;
   mvPosition.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*((uv-.5)*vec2(1.47,1.)*(.145+.71*u));
   puffAlpha=min(1.,u*7.)*pow(1.-u,1.13);
   gl_Position=projectionMatrix*mvPosition;
  `),l.fragmentShader=`varying float puffAlpha;
`+l.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
diffuseColor.a*=puffAlpha;`)};let Ae=new i.Mesh($t(30,l=>[l<15?-1:1,l%15/15,0]),gt);Ae.frustumCulled=!1,Ae.renderOrder=4,h.add(Ae);let tt=new i.Scene,Fe=document.createElement("canvas"),Me=new i.CanvasTexture(Fe);Me.generateMipmaps=!1,Me.minFilter=Me.magFilter;let Bt=new i.MeshBasicMaterial({map:Me,depthWrite:!1,depthTest:!1,toneMapped:!1});Bt.onBeforeCompile=l=>{l.vertexShader="void main(){gl_Position=vec4(position.xy,0.,1.);}",l.fragmentShader="uniform sampler2D map;void main(){gl_FragColor=texelFetch(map,ivec2(gl_FragCoord.xy),0);}"};let it=new i.Mesh(new i.PlaneGeometry(2,2),Bt);it.frustumCulled=!1,tt.add(it);let ot="",Nt=!!m.copyFramebufferToTexture;Nt&&tt.add(Pe,Ae),p=()=>v(tt);let Ge,vt=-1,bt="";if(m.extensions.has("KHR_parallel_shader_compile")){let l=t();Gt({...l,depth:0},0,0,0,0);let c=m.compileAsync(h,f);l.depth>.01&&(Ge=Rt()),await c,e.throwIfAborted()}return{dispose:y,render:Bi,resize(l,c){(r.width!==l||r.height!==c)&&(ot="",m.setSize(l,c,!1)),f.aspect=l/c}}}catch(z){throw y(),z}}var xi=["driver_door","rear_left_door","front_pass_door","rear_right_door","trunk"];function so(r,e){let t=(M,H="binary_sensor")=>r[H+"."+e+"_"+M]?.state,o=M=>{let H=t(M,"sensor");return H!=null&&H!==""&&Number.isFinite(+H)?T(0,+H):null},a=o("speed")??o("gnss_speed"),n=o("rpm"),i=t("guard"),s=t("connection")==="off",d=xi.map(M=>+(t(M)==="on")),h=T(...d.slice(2,4)),f=d[4]*(1-h),m=+(i==="off"),u=+(n>0),p=s?0:a||0,v=+(t("hood")==="on"),y=xi.concat("guard","hood").some(M=>!["on","off"].includes(t(M)))||n===null||a===null,z=s?"Нет связи":y?"Данные неполные":p>0?Math.round(p)+" км/ч":u?"Двигатель работает":m?"Снята с охраны":"Под охраной";return{values:[...d,m,s?0:u,+(p>0),h,f,T(...d,m,u),v],speed:p,sp:a,rpm:n,label:z,lost:s||y}}function no(r,e){let t=e;for(let o=r.length-1;o>=0;o--){let a=r[o].state;if(a==="unknown"||a==="unavailable"||a==null||a==="")continue;if(+a!=0)break;let n=Date.parse(r[o].last_changed||r[o].last_updated);n>0&&(t=t?K(n,t):n)}return t}function lo(r,e,t=Date.now()){let o=r.states["sun.sun"],a=o?.attributes||{},n="sensor."+e+"_rpm",i=r.config?.time_zone||"Europe/Moscow",s=new Intl.DateTimeFormat("en-GB",{month:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone:i}).formatToParts(new Date(t)),d=v=>+s.find(y=>y.type===v).value,h=d("hour")+d("minute")/60,f=Number.isFinite(a.elevation)?a.elevation:o?.state==="below_horizon"?-18:32*I((h-12.5)*qe/12),m=Number.isFinite(a.azimuth)?a.azimuth:h*15,u=Date.parse(r.states[n]?.last_changed)||0,p=Math.floor(d("month")%12/3);return{season:p,winter:p===0,elevation:f,azimuth:m,last:u,id:n}}function co(r,e,t,o=Date.now()){let a=e?.season??r.season??(r.winter?0:2),n=a===0,i=e?.el??r.elevation,s=K(1,T(0,(i+9)/21)),d=Math.exp(-((i-1)**2)/29),h=e?e.hours??0:r.last?(o-r.last)/36e5:0,f=n&&!t&&r.snow!==!1?h>(r.deep??24)?1:h>(r.light??1)?.46:0:0;return{season:a,winter:n,elevation:i,azimuth:e?.el===1?258:e?.el===31?163:r.azimuth,day:s*s*(3-2*s),amber:d,depth:f}}var ho={run:"Двигатель",drive:"Движение",unlock:"Снять с охраны",cabin:"Свет в салоне",front:"Фары",tail:"Задние фонари",fl:"Водительская",fr:"Передняя правая",rl:"Задняя левая",rr:"Задняя правая",hood:"Капот",gate:"Багажник"},_i=["M5 0H15Q20 0 20 5V13Q20 18 15 18H5Q0 18 0 13V5Q0 0 5 0Z","M6 4L12 0V18","M0 4Q0 0 5 0H15Q20 0 20 4V5Q20 9 15 9L5 10Q0 10 0 14V18H20","M0 4Q0 0 5 0H15Q20 0 20 4Q20 9 15 9H7M15 9Q20 9 20 13Q20 18 15 18H5Q0 18 0 14","M16 18V0H13L0 12V13H21","M19 0H1L0 9Q1 7 6 7H15Q20 7 20 12V13Q20 18 15 18H5Q0 18 0 15","M19 3Q19 0 14 0H5Q0 0 0 6V13Q0 18 5 18H15Q20 18 20 13Q20 8 15 8H5Q0 8 0 12","M0 0H20L6 18","M5 9Q0 9 0 4.5Q0 0 5 0H15Q20 0 20 4.5Q20 9 15 9H5Q0 9 0 13.5Q0 18 5 18H15Q20 18 20 13.5Q20 9 15 9","M1 15Q1 18 6 18H15Q20 18 20 12V5Q20 0 15 0H5Q0 0 0 5Q0 10 5 10H15Q20 10 20 6"];function Si(r,e){return r?(K(8e3,T(0,e))/1e3-4)*31.5:e<100?(T(0,e)-100)*1.23:(K(300,e)-100)*.615}function po(){let r=(d,h)=>[+(d*W(h*ae)).toFixed(2),+(-d*I(h*ae)).toFixed(2)],e=(d,h,f)=>"M"+r(d,h)+" A"+d+" "+d+" 0 "+(f-h>180?1:0)+" 1 "+r(d,f),t=(d,h,f)=>"M"+r(d,f)+"L"+r(h,f),o=(d,h,f,m,u=!1)=>{let p=String(d),v=Array.from(p,(y,z)=>'<path transform="translate('+((z-(p.length-1)/2)*27-10)+' -9)" d="'+_i[y]+'"/>').join("");return`<g transform="translate(${h} ${f}) scale(${m/18*(m<10?p.length===3?.65:.79:1)} ${m/18})" fill="none" stroke-width="${m<10?3.7:3.3}" stroke-linejoin="round"><g stroke="#07070c" transform="translate(2 4)" opacity=".7">${v}</g><g stroke="${u?"#ff263c":"#fffdf5"}">${v}</g></g>`};function a(d,h){let f=(d?"r":"s")+(h?"2":"1"),m="",u=d?40:20;for(let p=0;p<=u;p++){let v=d?p%5===0:!0,y=d?p*200:p<=10?p*10:100+20*(p-10),z=Si(d,y),M=d?y>=6600:[30,50,120].includes(y);if(d&&p===0||(v&&(d||p%2===0)&&(m+='<path d="'+t(68,111,z)+'" stroke="#101016" stroke-width=".92" opacity=".92"/>'),m+='<path d="'+t(114,v?108:110,z)+'" stroke="'+(M?"#ff253e":"#fffcf5")+'" stroke-width="'+(v?1.65:1.02)+'"/>',!v||!d&&h))continue;let[H,U]=r(d?89:p%2===0?92:97,z);m+=o(d?y/1e3:y,H,U,d?h?15:13.6:p%2===0?7.55:5.65,d&&y>=7e3)}return`<svg class="dial ${d?"tach":"speed"} ${h?"smallDials":"largeDials"}" viewBox="0 0 256 256">
  <g transform="translate(128 128)">
  <path d="${e(123,-146,146)}" stroke="#030305" stroke-width="10" fill="none"/>
  <path d="${e(123,-146,146)}" stroke="url(#chrome)" stroke-width="${h?4:2.9}" fill="none"/>
  ${d?'<path d="'+e(123,87,126)+'" stroke="#ff102b" stroke-width="3.4" fill="none"/>':""}
  <path d="${e(114,-144,144)}L${r(68,144)}A68 68 0 1 0 ${r(68,-144)}Z" fill="url(#silver)" stroke="#999" stroke-width=".6"/>
  <path d="${e(114,-144,144)}L${r(68,144)}A68 68 0 1 0 ${r(68,-144)}Z" fill="url(#bevel)"/>
  <path d="${e(111.5,-144,144)}" stroke="#fffef0" stroke-opacity=".27" stroke-width="5" fill="none"/>
  <path d="${e(109,-144,144)}" stroke="#fffef0" stroke-opacity=".6" stroke-width=".65" fill="none"/>
  <path d="${e(66,-145,145)}" stroke="#fffdf3" stroke-width="1.25" fill="none"/>
  ${m}
  ${d?`<path id="units${f}" d="M-77 90 A118 118 0 0 0 77 90" fill="none"/>
   <text font-size="${h?12:9}" letter-spacing=".35"><textPath href="#units${f}" startOffset="${h?50:69}%">1 / min x 1000</textPath></text>
   <text data-field="ready" x="${h?0:-66}" y="${h?98:69}" font-size="${h?12:8.5}"></text>
   <text data-field="rev" y="${h?15:49}" font-size="${h?38:24}" font-weight="550" transform="scale(1.09 1)"></text>
   <text data-field="mode" y="${h?35:63}" font-size="${h?13:10.4}" letter-spacing=".25"></text>`:`<g data-field="spd" transform="skewX(-5) scale(1.13 1.28)" fill="none" stroke="#fffaf4" stroke-width="3.7" stroke-linejoin="round"><path/><path/><path/></g>
    <text y="28" font-size="${h?14:10}">km/h</text>`}
  <g data-field="${d?"rev":"spd"}Pointer" class="pointer">
   <path d="M-2 -56L-.9 -121H.9L2 -56Z" transform="rotate(-3)" fill="#000" opacity=".46"/>
   <path d="M-2.1 -56L-1 -124H1L2.1 -56Z" fill="#ff0028" stroke="#ff4053" stroke-width=".42"/>
  </g></g></svg>`}let n='<path d="M-9 7h12M-8 7V-6q0-2 2-2h5q2 0 2 2V7M-8-2h9M1-1q3 0 3 3v2a1.8 1.8 0 0 0 3.6 0v-8L4-8M6-6v2h1" fill="none" stroke="currentColor" stroke-width="1.35"/>',i=(d,h)=>`<g transform="translate(${d} ${h})">
  ${n}<path d="M11 -5l6 5-6 5Z"/><text x="-46" y="9" font-size="10">0</text><text x="40" y="9" font-size="10">1/1</text>
  <path d="M-49 12H49" stroke="#fffcf4" stroke-width="1"/>
  <rect x="-49" y="14" width="98" height="4.6" fill="#999799"/><rect data-field="fuelBar" x="-49" y="14" width="98" height="4.6" fill="#fffbf2"/>
  <path d="M-24.5 14v5M0 14v5M24.5 14v5" stroke="#171618"/><text y="34" data-field="fuelMissing" font-size="12"></text>
 </g>`,s=(d,h,f,m,u,p,v)=>`<svg class="tile ${d}" viewBox="${h-m/2} ${f-u/2} ${m} ${u}"
  style="left:${(h-m/2)/8}%;top:${(f-u/2)*100/286}%;width:${m/8}%;--dx:${(p-h)*100/m}%;--dy:${(v-f)*100/u}%">`;return`<button id="viewKey" type="button" title="Переключить вид приборной панели">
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
 <g class="largeDials">${i(162,138)}</g>
 <g class="compactArt">
 <path class="fuelPlate" d="M69 56L112 32H192Q197 32 197 38L201 151L190 162Q144 122 98 162L82 151Z" fill="url(#fuelPlate)" stroke="#c6c3bb" stroke-width="1.1"/>
 <svg x="438" y="106" width="118" height="70" viewBox="58 82 706 420" overflow="hidden" style="mix-blend-mode:screen;filter:contrast(1.09)">
  <defs><clipPath id="clusterCarShape" clipPathUnits="userSpaceOnUse"><path d="M68 345L73 312L81 292Q95 252 126 237L214 209Q210 190 229 179Q246 168 260 176L313 124Q332 105 371 102Q520 81 635 98Q677 102 697 148L723 209Q741 222 746 254Q769 286 745 385Q741 432 711 431L685 409L605 436Q588 498 565 494L546 468L520 454L127 444L72 421Z"/></clipPath></defs>
  <image clip-path="url(#clusterCarShape)" id="carMini" width="802" height="518" href="${li}"/>
 </svg>
 </g>
 </svg>
 ${s("fuelGauge",137,100,128,64,284,94)}
 ${i(137,90)}
 </svg>
 ${s("enginePanel",497,199,144,60,514,92)}
 <g transform="translate(497 0)">
 <g stroke="#fff9ee" fill="none" stroke-width="1.65" transform="translate(-56 181)"><path d="M0 7h4l3-3h7l3 3h2v7h-3l-2-2H8l-1 2H4V7M10 4V1M6 1h8M1 5v8"/></g>
 <text x="56" y="195" text-anchor="end" font-size="14" data-field="temperature"></text>
 <rect x="-56" y="199" width="112" height="4.8" fill="#858485"/><rect x="-56" y="199" width="112" height="4.8" fill="#fff9ed" data-field="heatBar"/>
 <path d="M-42 199v5M-14 199v5M14 199v5M42 199v5" stroke="#111113"/>
 ${[60,90,120,150].map((d,h)=>'<text x="'+(-42+28*h)+'" y="217" font-size="12.2">'+d+"</text>").join("")}
 </g>
 </svg>
 <svg class="statusStrip" viewBox="0 0 800 64">
 <g class="annunciators" transform="translate(254 36)">
  <g data-field="lights" transform="translate(10 -14)" fill="none" stroke="#90ff62" stroke-width="1.6"><path d="M-3 -4Q-9 0-3 4H-2V-4ZM3 -4Q9 0 3 4H2V-4ZM-6 -4l-4 -2M-7 0h-4M-6 4l-4 2M6 -4l4 -2M7 0h4M6 4l4 2"/></g>
  <g data-field="brake" transform="translate(87 -14)" color="#ff394b"><path d="M-9-7Q-15 0-9 7M9-7Q15 0 9 7" fill="none" stroke="currentColor" stroke-width="1.7"/><circle r="8" fill="none" stroke="currentColor" stroke-width="1.7"/><text fill="currentColor" y="5" font-size="14" font-weight="650">P</text></g>
  <g class="demoOnly" transform="translate(219 -14)" fill="none" stroke="#ffe555" stroke-width="2.1"><path d="M-6 -7Q-12 0-6 6H6Q12 0 6-7M0-5V1M0 3V5M-6 8H6"/></g>
  <rect width="292" height="23" fill="url(#ribbon)"/><rect width="73" height="23" fill="url(#active)"/>
  <path d="M73 1V23M101 1V23M235 1V23M265 1V23M0 23H292" fill="none" stroke="#f8f2e8" stroke-opacity=".76" stroke-width=".8"/>
  <g transform="translate(14 12) scale(.87)">${n}</g>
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
 ${s("readings",400,254,400,64,400,153)}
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
 ${a(!0,!1)}${a(!1,!1)}${a(!0,!0)}${a(!1,!0)}
 </span></button>`}function fo(r,e,t,o){let a=h=>r.states[h]?.state,n=(h,f=0,m=1/0)=>{let u=a(h);return typeof u=="string"&&u.trim()!==""&&Number.isFinite(+u)&&+u>=f&&+u<=m?+u:null},i="sensor."+e+"_",s=h=>a("binary_sensor."+e+"_"+h),d=["off","unavailable","unknown"].includes(s("connection"));return{spd:d?null:n(i+"speed")??n(i+"gnss_speed"),rev:d?null:n(i+"rpm"),odo:n(i+"odometer"),fuel:n(t,0,100),litres:n(i+"fuel_level"),toFull:n(o),temp:n(i+"engine_temperature",-100,250),volts:n(i+"battery_voltage",0,40),outside:n(i+"outside_temperature",-90,80),brake:!d&&s("parking_brake")==="on",alarm:!d&&s("alarm")==="on",guard:s("guard"),lost:d,gps:!d&&s("gps")==="on",zone:r.config?.time_zone||"Europe/Moscow"}}var yi,wi,ki;function uo(r,e){let t=Math.floor(e/6e4);if(yi!==t||r!==wi){let o=new Intl.DateTimeFormat("ru-RU",{timeZone:r,weekday:"long",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(e)),a=i=>o.find(s=>s.type===i).value,n=a("weekday");ki={time:a("hour")+":"+a("minute"),day:n[0].toUpperCase()+n.slice(1),date:[a("day"),a("month"),a("year")].join(".")},yi=t,wi=r}return ki}function mo(r,e,t){let{spd:o,rev:a,odo:n,temp:i,fuel:s,litres:d,toFull:h,outside:f,brake:m,alarm:u,guard:p,lost:v,gps:y,volts:z}=e,M=uo(e.zone,Date.now()),H=!!(t&&(t.front??t.unlock));t&&(o=t.drive?t.speed:0,a=t.drive?Math.round(960+o*31):t.run?820:0,m=!t.drive,i=t.run?90:i,f=-1.5,y=!0,u=!1);let U=[o,a,n,i,s,d,h,z,f,m,u,p,v,y,H,!!t,M.time,M.date].join("|");if(r.lastValues===U)return;r.lastValues=U;let se=r.fields??={},ue=(G,J)=>(se[G]??=r.querySelectorAll('[data-field="'+G+'"]')).forEach(J),re=(G,J)=>ue(G,le=>{le.textContent!==J&&(le.textContent=J)}),$e=(G,J)=>ue(G,le=>le.style.visibility=J?"visible":"hidden"),ne=(G,J="",le=0)=>G==null?"—":G.toFixed(le).replace("-","−").replace(".",",")+J,We=G=>K(1,T(0,G));r.classList.toggle("simulation",!!t);for(let[G,J]of[["spd",o],["rev",a]])ue(G+"Pointer",le=>{le.style.opacity=J==null?0:1,J!=null&&(le.style.transform="rotate("+Si(G==="rev",J)+"deg)")});let je=o==null?"—":String(Math.min(999,Math.round(o)));ue("spd",G=>Array.from(G.children).forEach((J,le)=>{J.setAttribute("d",je[le]==="—"?"M0 9H20":_i[je[le]]||""),J.setAttribute("transform","translate("+((le-(je.length-1)/2)*27-10)+" -10)")})),re("volts",ne(z," В",1)),re("rev",t?t.drive?"D":"P":ne(a)),re("mode",t?"COMFORT":"об/мин"),re("ready",a>0?"READY":""),re("odo",ne(n)),re("temperature",ne(i," °C")),re("trip",t?"123,4 км":ne(i," °C")),re("outdoor",f==null?"— °C":ne(f," °C",1));let ie=ne(h," л",h!=null&&!Number.isInteger(h)?1:0);re("volume",h>0?"+"+ie:ie),ue("volume",G=>G.setAttribute("font-size",ie.length>4?"11.4":"13.2")),re("statusText",t?"Тест · Audi Q5L":v?"Нет связи":u?"Тревога":o>0?"В движении":a>0?"Мотор запущен":p==="on"?"Под охраной":p==="off"?"Без охраны":"Audi Q5L");for(let[G,J]of Object.entries(M))re(G,J);for(let[G,J]of Object.entries({brake:m,lights:H,motor:!t,ice:f!=null&&f<=4,satellite:y}))$e(G,J);ue("alarm",G=>G.style.stroke=u?"#ff273b":"currentColor"),ue("gps",G=>G.style.opacity=y?1:.4),ue("fuelBar",G=>G.style.transform="scaleX("+(s==null?0:We(s/100))+")"),re("fuelMissing",s==null?"—":""),ue("heatBar",G=>G.style.transform="scaleX("+(i==null?0:We((i-45)/120))+")");let Se=(t?"Тестовые данные. ":"")+"Скорость "+ne(o," км/ч")+", обороты "+ne(a," об/мин")+", пробег "+ne(n," км")+", топливо "+(s==null?ne(d," л"):ne(s," %"))+", до полного бака "+ie+", температура двигателя "+ne(i," °C")+", снаружи "+ne(f," °C",1)+", "+M.time;r.setAttribute("aria-label",Se),r.parentElement.title=Se+" · Нажмите, чтобы сменить вид"}var St=class extends HTMLElement{static getConfigElement(){return document.createElement("audi-q5l-editor")}static getStubConfig(e){return ri(e)}constructor(){super();let e=this.attachShadow({mode:"open"});e.innerHTML=`<style>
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
<div id="angles" role="group" aria-label="Ракурс автомобиля">${oo.map(([p,v])=>`<button type="button" data-camera="${p}" aria-pressed="false">${v}</button>`).join("")}</div>
<div class="grid">${Object.entries(ho).map(([p,v])=>"<label>"+v+'<input type="checkbox" role="switch" name="'+p+'"></label>').join("")}</div>
<label class="pace" hidden>Скорость<input type="range" min="5" max="30" step="5" value="25" aria-label="Скорость, км/ч"><output>25 км/ч</output></label>
<div class="weather">
<div role="group" aria-label="Сезон"><b>Сезон</b><button data-season="0">Зима</button><button data-season="1">Весна</button><button data-season="2">Лето</button><button data-season="3">Осень</button></div>
<div role="group" aria-label="Освещение"><b>Свет</b><button data-el="31">День</button><button data-el="1">Закат</button><button data-el="-22">Ночь</button></div>
<div role="group" aria-label="Время стоянки"><b>Стоянка</b><button data-hours="0">До 1 ч</button><button data-hours="3">От 1 ч</button><button data-hours="27">От 24 ч</button></div>
</div>
<button id="clear">Сбросить тест</button>
</section></div></div>
<div id="cluster">${po()}
<div id="tray"><div id="views" role="group" aria-label="Вид приборной панели">
<button>Шкалы</button><button>Компакт</button><button>Карта</button><button>Диагностика</button><button>Журнал</button></div>
<div id="drawer"><div id="navigator" inert></div><div id="combined" inert></div><div id="journal" inert></div></div></div></div><footer hidden>${["Авто","Под углом","Сзади ¾","Сверху","Демо","Салон","Мотор","Багажник"].map((p,v)=>'<button aria-pressed="'+(v===0)+'">'+p+"</button>").join("")}</footer>
</ha-card>`,this.instruments=e.querySelector("#cockpit");let t=e.querySelector("#viewKey"),o=e.querySelector("#navigator"),a=e.querySelector("#views"),n=[...a.children];this.configureMap=p=>{let v=p?.type==="custom:audi-route-map"&&p.entity?p:null;v!==this.mapCfg&&(this.mapCfg=v,this.routeCard=null,o.replaceChildren())};let i=async p=>{if(this.routeCard){this.ha&&(this.routeCard.hass=this.ha);return}o.textContent="Загружаю карту…";let v=setTimeout(()=>{!this.routeCard&&p===this.mapCfg&&(o.textContent="Карта недоступна. Обновите страницу.")},1e4);try{if(customElements.get("q5l-audi-route-map")||await customElements.whenDefined("q5l-audi-route-map"),this.instrumentView!==3||p!==this.mapCfg||this.routeCard)return;let y=document.createElement("q5l-audi-route-map");y.setConfig({...p,cockpit:!0}),o.replaceChildren(y),this.ha&&(y.hass=this.ha),this.routeCard=y}catch(y){o.textContent="Не удалось загрузить карту",console.error(y)}finally{clearTimeout(v)}},s=e.querySelector("#journal");this.combined=e.querySelector("#combined"),this.configurePanels=p=>{this.childConfigs=p.cards||[],this.childrenHA=[],this.combined.replaceChildren(),this.logCfg=p.journal?.type==="custom:audi-activity-card"?p.journal:null,this.logCard=null,s.replaceChildren(),this.mainViews=this.mapCfg?[1,2,3]:[1,2],this.detailViews=[],this.childConfigs.length&&this.detailViews.push(4),this.logCfg&&this.detailViews.push(5)};let d=p=>{if(!this.logCard){let v=document.createElement("q5l-audi-activity-card");v.setConfig(p),this.logCard=v}this.ha&&(this.logCard.hass=this.ha),this.logCard.parentNode!==s&&s.replaceChildren(this.logCard)},h=[o,this.combined,s];this.drawer=e.querySelector("#drawer"),this.updateLayout=()=>{if(!this.isConnected||!this.instrumentView)return;let p=h[this.instrumentView-3],v=n[this.instrumentView-1],y=p?p.offsetHeight:0,z=v.offsetWidth,M=v.offsetLeft+z*.12,H=v.offsetTop+v.offsetHeight-2;!z&&!a.hidden||(this.drawer.style.height=y+"px",a.style.setProperty("--indicator","translate("+M+"px,"+H+"px) scaleX("+z*.76+")"))},this.layoutObserver=new ResizeObserver(this.updateLayout),this.observeLayout=()=>{if(this.layoutObserver.disconnect(),!this.isConnected)return;this.layoutObserver.observe(a);let p=h[this.instrumentView-3];p&&this.layoutObserver.observe(p,{box:"border-box"}),this.updateLayout()};let f=()=>this.modes[(this.modes.indexOf(this.instrumentView)+1)%this.modes.length];this.applyView=(p=this.options.initial_view)=>{let v=p>=4&&this.detailViews.length>0;this.modes=v?this.detailViews:this.mainViews,this.instrumentView=p=this.modes.includes(p)?p:this.modes[0],v||(this.lastMain=p),a.setAttribute("aria-label",v?"Данные автомобиля":"Вид приборной панели"),n.forEach((M,H)=>{M.hidden=!this.modes.includes(H+1),M.setAttribute("aria-pressed",String(p===H+1))}),this.drawer.classList.toggle("open",p>=3),this.instruments.classList.toggle("compact",p!==1),this.instruments.classList.toggle("navigation",p>=3),t.classList.toggle("short",p>=3),h.forEach((M,H)=>M.toggleAttribute("inert",p!==H+3));let y=["крупные шкалы","компактные шкалы","карту","диагностику","журнал"][f()-1],z=v?" · удерживать для возврата к приборам":this.detailViews.length?" · удерживать для просмотра данных автомобиля":"";if(t.setAttribute("aria-label","Приборная панель"+(this.modes.length>1?" · показать "+y:"")+z),t.setAttribute("aria-describedby","cockpit"),clearTimeout(this.depart),p!==5&&this.logCard&&(this.depart=setTimeout(()=>this.logCard?.remove(),480)),p===3&&i(this.mapCfg),p===4&&(this.mountDetails(),this.ha))for(let M of this.childrenHA)M.hass=this.ha;p===5&&d(this.logCfg),this.observeLayout()},n.forEach((p,v)=>p.onclick=()=>{p.hidden||this.applyView(v+1)});let m=()=>{this.detailViews.length&&this.applyView(this.instrumentView>=4?this.lastMain||1:this.detailViews[0])};this.c=e.querySelector("canvas"),this.mode=0,this.model=e.querySelector("#model"),this.lab=e.querySelector("#lab"),this.cameras=e.querySelector("footer"),this.btn=[...this.cameras.querySelectorAll("button")],this.check=e.querySelector("#check"),this.panel=e.querySelector("#panel"),this.inputs=[...e.querySelectorAll(".grid input")],this.pace=e.querySelector(".pace"),this.range=e.querySelector(".pace input"),this.choices=[...e.querySelectorAll(".weather button")];for(let p of this.choices)p.onclick=()=>{let[v]=Object.keys(p.dataset),y=+p.dataset[v],z=this.sim;z&&(z[v]=y,v==="hours"&&(z.run=!1,z.drive=!1),v==="season"&&y!==0&&(z.hours=0),this.syncTest())};this.angles=[...this.panel.querySelectorAll("[data-camera]")],this.check.onclick=()=>this.testMode(!this.sim),e.querySelector("#clear").onclick=()=>this.testMode(!0),this.inputs.forEach(p=>p.onchange=()=>this.change(p.name,p.checked)),this.range.oninput=()=>{this.sim.speed=+this.range.value,this.syncTest()};let u=p=>{(this.zoom||this.orbit||p!==this.mode&&(p>=5||this.mode>=5))&&this.fade();let v=this.demo&&p===4;p===4&&this.sim&&this.testMode(!1),this.endDemo(),p===4&&!v?(this.select(0),this.btn[4].textContent="Стоп",this.demoStart=this.t,this.demo=!0,this.model.setAttribute("aria-pressed","true")):v||(this.select(p),this.sim&&p===6&&this.change("hood",!0),this.sim&&p===7&&this.change("gate",!0)),this.start()};this.btn.forEach((p,v)=>p.onclick=()=>u(v));for(let p of this.angles)p.onclick=()=>{if(!this.sim)return;let v=Number(p.dataset.camera);u(v===this.mode&&!this.orbit&&!this.zoom?0:v)};this.cancelPress=[yt(t,()=>{this.modes.length>1&&this.applyView(f())},m),yt(this.model,()=>u(4),()=>{(!this.preview||this.options.show_tests)&&this.testMode(!this.sim)},(p,v)=>this.rotateView(p,v),()=>!!this.sim),Zt(this.model,(p,v,y,z=0,M=0)=>{let H=this.model.getBoundingClientRect();if(!H.width||!H.height)return;let U=v==null?.5:(v-H.left)/H.width,se=y==null?.5:(y-H.top)/H.height;this.zoom=p?Xt(this.zoom,p,U,se,z/H.width,M/H.height):null,this.start()})],e.addEventListener("webglcontextlost",p=>{p.target===this.c&&(p.preventDefault(),this.stop(),this.request?.abort(),this.request=null,this.r?.dispose(),this.r=null)},!0),e.addEventListener("webglcontextrestored",p=>{p.target===this.c&&this.visible&&this.init()},!0),this.t=0,this.dist=0,this.v=0,this.sizeObserver=new ResizeObserver(()=>this.size()),this.watch=new IntersectionObserver(([p])=>{this.visible=p.isIntersecting,this.visible?(this.init(),this.size()):this.stop()})}rotateView(e,t){if(!this.orbit){this.demo&&(this.endDemo(),this.select(0)),this.mode>=6&&this.mode<=8&&(this.fade(),this.select(this.mode===7?2:1));let i=Ue[this.mode],s=this.a||[],[d,h]=i?i.slice(3):qi(this.mode,s[8]||0,s[9]||0,T(...s.slice(0,4),0));this.orbit={az:d,el:h,blend:0};for(let f of[...this.angles,...this.btn])f.setAttribute("aria-pressed","false")}let o=this.orbit,a=!!Ue[this.mode],n=(a?120:200)/T(1,this.model.clientWidth)/T(1,this.zoom?.scale||1);o.az=(o.az+e*n*(a?1:-1))%360,o.el=K(a?70:90,T(a?-75:1,o.el+t*n)),o.blend=K(1,o.blend+Math.hypot(e,t)*n/32),this.start()}fade(){let e=this.c;if(!this.r||!e.animate||matchMedia("(prefers-reduced-motion: reduce)").matches)return;let t=document.createElement("canvas");t.width=e.width,t.height=e.height;let o=t.getContext("2d");if(!o)return;o.drawImage(e,0,0);let a=this.cover;a?.isConnected&&(o.globalAlpha=+getComputedStyle(a).opacity,o.drawImage(a,0,0),a.remove()),t.style.cssText="position:absolute;top:0;left:0;pointer-events:none",t.ariaHidden="true",e.after(t),this.cover=t;let n=t.animate({opacity:[1,0]},{duration:510,easing:"cubic-bezier(.36,0,.22,1)"});n.onfinish=n.oncancel=()=>{t.remove(),this.cover===t&&(this.cover=null)}}status(){let e=this.shadowRoot.querySelector("span"),t=this.sim,o=this.data;this.demo||(this.refreshDials(),e.textContent=t?"Тест · "+(t.drive?t.speed+" км/ч":t.run?"Мотор запущен":t.unlock?"Без охраны":"Под охраной"):Ue[this.mode]?"Салон · "+He.find(([a])=>a===this.mode)[1]:this.mode===8?"Осмотр · Колесо":this.mode>=5&&this.mode<=7?"Осмотр · "+this.btn[this.mode].textContent:o?.label||"",e.style.setProperty("--dot",t?"#1767bd":o?.lost?"#c48128":o?.values[5]?"#547199":"#23836b"))}syncLab(){let e=!!this.sim;this.cameras.hidden=!this.preview||e,this.lab.inert=!e&&!(this.preview&&this.options?.show_tests),this.panel.hidden=this.preview&&!e,this.model.setAttribute("aria-expanded",String(e)),this.check.setAttribute("aria-expanded",String(e)),this.check.textContent=e?"Вернуться к данным HA":"Проверка сценариев"}testMode(e){(this.zoom||this.orbit||this.mode>=5)&&this.fade(),this.sim=e?{speed:25,season:this.weather?.season??0,el:this.weather?.elevation>8?31:this.weather?.elevation>-7?1:-22,hours:0}:null,this.syncLab(),this.endDemo(),e?this.syncTest():this.start()}change(e,t){let o=this.sim;o&&(o[e]=t,e==="tail"&&t&&!this.orbit&&this.mode===0&&!o.gate&&(this.fade(),this.select(2),this.c.scrollIntoView?.({block:"center",behavior:"smooth"})),e==="drive"&&t&&(o.run=!0),e==="run"&&!t&&(o.drive=!1),this.syncTest())}syncTest(){let e=this.sim,t=!!(e.fr||e.rr),o=e.front??e.unlock,a=e.tail??(o||e.run),n=e.cabin??(e.unlock||e.run||e.fl||e.rl||e.fr||e.rr||e.gate),i={front:o,tail:a,cabin:n};this.inputs.forEach(s=>s.checked=!!(i[s.name]??e[s.name])),(e.run||e.drive)&&(e.hours=0);for(let s of this.choices||[]){let[d]=Object.keys(s.dataset);s.setAttribute("aria-pressed",String(+e[d]==+s.dataset[d])),s.disabled=d==="hours"&&e.season!==0}this.pace.hidden=!e.drive,this.range.value=e.speed,this.panel.querySelector("output").textContent=e.speed+" км/ч",e.values=[e.fl,e.rl,e.fr,e.rr,e.gate,o,e.run,e.drive,t,e.gate&&!t,n,e.hood,a].map(s=>+!!s),this.status(),this.start()}endDemo(){this.demo=!1,this.model.setAttribute("aria-pressed","false"),this.btn[4].textContent="Демо",this.select(this.options?.camera||0)}select(e){this.zoom=null,this.orbit=null,this.mode=e,this.btn.forEach((t,o)=>t.setAttribute("aria-pressed",String(e===o)));for(let t of this.angles)t.setAttribute("aria-pressed",String(e===Number(t.dataset.camera)));this.status()}get preview(){return this._preview===!0}set preview(e){let t=e===!0;t!==this.preview&&(this.cancelPress.forEach(o=>o()),this.sim&&this.testMode(!1),this._preview=t,this.syncControls(),t||(this.endDemo(),this.start()))}get editMode(){return this.preview}set editMode(e){this.preview=e}syncControls(){this.preview&&!this.options?.show_tests&&this.sim&&this.testMode(!1),this.syncLab()}getCardSize(){return(this.preview?9:8)+([0,0,0,6,9,7][this.instrumentView]||0)}setConfig(e){let t=JSON.stringify(e);if(t===this.configStamp)return;let o=this.options,a=Ie(e),n=o&&o.prefix===a.prefix,i=n&&o.initial_view===a.initial_view;this.options=a,this.entityPrefix=a.prefix,this.shadowRoot.querySelector("header strong").textContent=a.name,this.model.setAttribute("aria-label",a.name+" в 3D · демо · перетащить для поворота · масштаб колесом или двумя пальцами · удерживать для проверки сценариев"),n||(this.cancelPress.forEach(s=>s()),this.sim=null,this.endDemo(),this.lastMain=1,this.instrumentView=null),this.syncControls(),n&&o.camera!==a.camera&&this.select(a.camera),this.configureMap(a.route_map),this.configurePanels({...a,cards:ai(a)}),this.applyView(i?this.instrumentView:void 0),this.fuelId=a.fuel_percent,this.toFullId=a.fuel_to_full,this.sig=null,n||(this.data=null,this.a=null,this.progress=null,this.parking=null),this.ha&&(this.hass=this.ha),this.configStamp=t,this.isConnected&&this.size()}async mountDetails(){let e=this.childConfigs;if(!e?.length||this.childrenHA.length||this.instrumentView!==4)return;let t=this.combined;try{if(e[0].type==="q5l-diagnostics"){let a=document.createElement("q5l-diagnostics");a.style.gridColumn="1/-1",a.setConfig(this.options),this.childrenHA=[a],t.replaceChildren(a),this.ha&&(a.hass=this.ha);return}if(customElements.get("button-card")||(t.textContent="Для этих карточек диагностики нужен Button Card. Можно выбрать встроенную диагностику в редакторе.",await customElements.whenDefined("button-card")),e!==this.childConfigs||this.instrumentView!==4||this.childrenHA.length)return;let o=e.map(a=>{if(a.type!=="custom:button-card")throw Error("Неизвестный тип карточки");let n=document.createElement("button-card"),i={...a.styles,card:[...a.styles?.card||[],{border:"0"},{background:"transparent"},{"border-radius":"0"},{"clip-path":"none"},{"backdrop-filter":"none"},{"-webkit-backdrop-filter":"none"},{"box-shadow":"none"},{padding:"clamp(9px, 3cqw, 16px)"}]};return n.setConfig({...a,styles:i}),this.ha&&(n.hass=this.ha),n});t.replaceChildren(...o),this.childrenHA=o}catch(o){t.textContent="Ошибка загрузки диагностики",console.error(o)}}refreshDials(e){this.instruments&&this.telemetry&&mo(this.instruments,this.telemetry,e||this.sim)}recoverParking(e,t){let o=this.weather,a=Date.now(),n=o.id+"@"+o.last;if(!o.winter||t.rpm!==0||t.speed>0||!e.callApi||o.last&&a-o.last>(o.deep??24)*36e5)return;if(this.parking?.key===n){o.last=this.parking.since;return}let i=this.parking={key:n,since:o.last};if(this.data?.rpm>0)return;let s=new Date(a-((o.deep??24)+1)*36e5).toISOString(),d=new URLSearchParams({filter_entity_id:o.id,end_time:new Date(a).toISOString(),no_attributes:"1",minimal_response:"1",significant_changes_only:"0"});e.callApi("GET","history/period/"+s+"?"+d).then(h=>{this.parking!==i||!this.ha||this.data.rpm!==0||this.weather.id!==o.id||this.weather.last!==i.since||(this.weather.last=i.since=no(h?.[0]||[],i.since),this.start())}).catch(()=>{this.parking===i&&(this.parking=null)})}set hass(e){let t=this.entityPrefix||"audi",o=e.states["sun.sun"],a=si(e.states,this.options),n={states:a,config:e.config},i=so(a,t),s=a["sensor."+t+"_rpm"]?.last_changed,d=JSON.stringify([i,o?.state,o?.attributes?.elevation,o?.attributes?.azimuth,s,e.config?.time_zone]);if(this.ha=e,this.instrumentView===3&&this.routeCard&&(this.routeCard.hass=e),this.instrumentView===4)for(let f of this.childrenHA)f.hass=e;this.instrumentView===5&&this.logCard&&(this.logCard.hass=e),this.telemetry=fo(n,t,this.fuelId,this.toFullId);let h=this.options?.tank_capacity;if(h){let f=this.telemetry;f.fuel==null&&f.litres!=null&&(f.fuel=K(100,f.litres*100/h)),f.toFull==null&&f.fuel!=null&&(f.toFull=Math.max(0,Math.round(h-(f.litres??h*f.fuel/100))))}this.demo||this.refreshDials(),d!==this.sig&&(this.weather=ni(lo(n,t),this.options),this.recoverParking(e,i),!this.sim&&this.data&&(i.values.slice(0,5).join()!=this.data.values.slice(0,5).join()||i.values[11]!==this.data.values[11]||this.demo&&i.values.join()!=this.data.values.join())&&this.endDemo(),this.sig=d,this.data=i,this.status(),this.a??=i.values.slice(),this.start())}stash(){if(!this.r)return;ke?.drop();let e=this.c,t=this.r;this.r=null,e.replaceWith(this.c=e.cloneNode(!1));let o=()=>{clearTimeout(a),ke=null,t.dispose()},a=setTimeout(o,6e4);ke={c:e,r:t,drop:o,timer:a}}async init(){if(this.request||this.r||!this.isConnected)return;let e=this.request=new AbortController,t=this.shadowRoot.querySelector("small");if(ke&&ke.c.getContext("webgl2")?.isContextLost()&&ke.drop(),ke){let{c:o,r:a,timer:n}=ke;clearTimeout(n),ke=null,this.watch.unobserve(this.c),this.sizeObserver.unobserve(this.c),this.c.replaceWith(o),this.c=o,this.r=a,this.sizeObserver.observe(o),this.watch.observe(o),this.request=null,t.textContent="",this.size();return}t.textContent="Загружаю 3D-модель…";try{let o=await ao(this.c,e.signal,()=>this.lightingFor((this.sim||this.data)?.values));if(e.signal.aborted||this.request!==e){o.dispose();return}this.r=o,t.textContent="",this.isConnected?this.size():this.stash()}catch(o){e.signal.aborted||(t.textContent="3D недоступно · "+o.message,console.error(o))}finally{this.request===e&&(this.request=null)}}connectedCallback(){clearTimeout(this.free),clearTimeout(this.wake);let e=()=>{this.ha&&(this.sig=null,this.hass=this.ha),this.wake=setTimeout(e,60040-Date.now()%6e4)};this.wake=setTimeout(e,60040-Date.now()%6e4),this.observeLayout(),this.sizeObserver.observe(this.c),this.watch.observe(this.c)}disconnectedCallback(){this.cancelPress.forEach(e=>e()),this.layoutObserver.disconnect(),clearTimeout(this.depart),this.cover?.remove(),this.cover=null,clearTimeout(this.wake),this.ha=null,this.parking=null,this.sig=null,this.sim=null,this.syncLab(),this.endDemo(),this.stop(),this.visible=!1,this.sizeObserver.disconnect(),this.watch.disconnect(),this.stash(),this.request&&(this.free=setTimeout(()=>{this.request?.abort(),this.request=null},3e3))}size(){if(!this.c.clientWidth||!this.c.clientHeight)return;let e=K(this.options?.resolution||3,devicePixelRatio||1,1600/T(1,this.c.clientWidth));this.r?.resize(T(1,Math.round(this.c.clientWidth*e)),T(1,Math.round(this.c.clientHeight*e))),this.start()}stop(){cancelAnimationFrame(this.rafId),this.rafId=0,this.last=0}start(){this.isConnected&&this.data&&this.r&&this.visible&&!this.rafId&&(this.rafId=requestAnimationFrame(e=>this.tick(e)))}lightingFor(e){let t=this.weather||{elevation:35,azimuth:160};return co(t,this.sim,!e||e[6]||e[7]||this.demo||!this.sim&&this.data.rpm==null)}tick(e){this.rafId=0;let t=this.last?K(.05,T(0,(e-this.last)/1e3)):1/60;this.last=e,this.t+=t;let o=(this.sim||this.data).values.slice(),a=this.sim?this.sim.drive?this.sim.speed:0:this.data.speed;if(this.demo){let s=this.t-this.demoStart;if(s>=30)this.endDemo();else{let d=this.shadowRoot.querySelector("span"),h="Демо · "+Math.ceil(30-s)+" с";d.textContent!==h&&(d.textContent=h,this.btn[4].setAttribute("aria-pressed","true"),this.btn[0].setAttribute("aria-pressed","false")),a=s>19&&s<23?27:0,this.refreshDials({drive:a>0,speed:a,run:s>1&&s<23.4}),o=[+(s>1&&s<4||s>12&&s<15),+(s>2&&s<4.4||s>12&&s<15),+(s>11.5&&s<15.2),+(s>11.6&&s<15),+(s>6.7&&s<9),+(s<23.6),+(s>1&&s<23.4),+(a>0),+(s>11.5&&s<15.2),+(s>4.5&&s<10.1),+(s<23.6),+(s>24&&s<28)]}}(this.mode||this.orbit)&&(o[8]=+(this.mode===3),o[9]=+(this.mode===2||this.mode===7),!this.sim&&(Ue[this.mode]||this.mode===6||this.mode===7)&&(o[10]=1,this.mode===6&&(o[11]=1),this.mode===7&&(o[4]=1))),o.length===12&&o.push(T(o[5],o[6])),this.a.length===12&&this.a.push(T(this.a[5],this.a[6]));let n=!1;this.progress??=this.a.map(s=>s);for(let s=0;s<o.length;s++){let d=this.progress[s],h=o[s];if(h===d||(n=!0,s===12&&h&&this.sim&&!this.orbit&&this.mode===2&&this.a[9]<.98)||!this.orbit&&!this.mode&&h===1&&(s===4&&o[9]&&this.a[9]<.35||(s===2||s===3)&&this.a[8]<.51)||!this.orbit&&!this.mode&&h===0&&(s===8&&T(this.a[2],this.a[3])>.45||s===9&&!o[8]&&this.a[4]>.52))continue;let f=t/[.94,.94,.94,.94,1.32,.42,.82,.71,1.48,1.62,.65,1.36,this.a[4]>.44?.42:1.9][s];d=this.progress[s]=h?K(1,d+f):T(0,d-f),this.a[s]=s===12?d:d*d*(3-2*d)}this.v+=(K(9,a/3.6)-this.v)*(1-Math.exp(-t*5)),!a&&this.v<.008&&(this.v=0),this.dist+=t*this.v;let i=this.lightingFor(o);if(i.winter||(this.depth=0),this.depth??=i.depth,this.depth!==i.depth){let s=t*(i.depth>this.depth?.84:.68);this.depth+=T(-s,K(s,i.depth-this.depth)),Math.abs(this.depth-i.depth)<.001&&(this.depth=i.depth),n=!0}i.depth=i.winter?this.depth:0;try{this.r.render(this.a,this.t,this.dist,this.mode,i,!n&&!this.v&&!this.a[7],this.options?.oled,this.orbit,this.zoom)}catch(s){this.shadowRoot.querySelector("small").textContent="Ошибка 3D · "+s.message,this.stop(),console.error(s);return}this.demo||n||this.a[6]||this.a[7]||this.v||i.season!==1?this.start():this.last=0}};customElements.get("audi-q5l-3d")||(customElements.define("audi-q5l-3d",St),(window.customCards??=[]).push({type:"audi-q5l-3d",name:"Audi Q5L",description:"3D-модель, приборная панель, карта, диагностика и журнал",preview:!0}));
