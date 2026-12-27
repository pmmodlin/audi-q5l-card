// Q5L GLB coordinates in metres. Only the opaque interior and its controls
// receive this light. No specular images of the emitters on the panoramic roof.
const interiorShader=`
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
`

export function openingLevel(open){
 const t=Math.min(1,Math.max(0,open/.22))
 return t*t*(3-2*t)
}

export function interiorLights(mats,inside){
 const cargo={value:0},reading={value:new Float32Array(4)}
 const seats=['Int_Leather','Leather','Perforation']
 for(const name of [...seats,'carbon','Int_Transp','S aluminium','Int_Metal']){
  const material=mats[name]
  if(!material)continue
  const base=material.onBeforeCompile
  if(seats.includes(name))material.defines.Q5_SEAT_LIGHT=1
  const key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-interior'
  material.onBeforeCompile=shader=>{
   base(shader)
   shader.uniforms.trimPower=inside
   shader.uniforms.cargoPower=cargo
   shader.uniforms.readingPower=reading
   shader.vertexShader='varying vec3 trimPoint;varying float hingeZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    trimPoint=position;
    hingeZ=modelMatrix[3].z;
   `)
   shader.fragmentShader=interiorShader+shader.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight+=localLight(diffuseColor.rgb,normal);
    #include <opaque_fragment>
   `)
  }
 }
 // Same order as the animated hinges (FL, RL, FR, RR), then the tailgate.
 return progress=>{
  for(let i=0;i<4;i++)reading.value[i]=openingLevel(progress[i])
  cargo.value=openingLevel(progress[4])
 }
}
