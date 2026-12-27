// Only the satin trim and the machined faces of the rims are unpainted
// aluminium. The adjacent black spokes, brake steel and chrome are separate.
export function aluminium(material,daylight,cabin){
 const trim=material.name==='S aluminium'
 if(!trim&&material.name!=='Polished edge'&&material.name!=='Diamond cut')return
 material.color.setRGB(.90,.92,.95)
 material.metalness=1
 material.roughness=trim?.235:.165
 material.envMapIntensity=trim?.73:1.55
 material.customProgramCacheKey=()=>trim?'satin-aluminium':'machined-aluminium'
 material.onBeforeCompile=shader=>{
  shader.uniforms.silverDay=daylight
  if(trim)shader.uniforms.silverCabin=cabin
  shader.fragmentShader='uniform float silverDay;\n'+(trim?'uniform float silverCabin;\n':'')+
   shader.fragmentShader.replace('#include <opaque_fragment>',`
    // Keep the environment reflections. Recover the light from the horizon
    // and overhead sky lost in the small prefiltered environment texture.
    vec3 eye=normalize(vViewPosition);
    vec3 reflected=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
    float horizon=reflected.y+.16*reflected.x-.08*reflected.z;
    float sky=smoothstep(-.25,.25,horizon);
    float highlight=exp(-abs(horizon-.21)*${trim?'13.':'16.'});
    float bevel=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
    float fill=${trim?'.16+.84*silverDay+.33*silverCabin*(1.-silverDay)':'.11+.89*silverDay'};
    vec3 silver=vec3(.87,.935,1.);
    float luminance=dot(outgoingLight,vec3(.2126,.7152,.0722));
    vec3 surface=mix(outgoingLight,silver*luminance,.52);
    ${trim?`
    // The side windows cast broad reflections with darker borders on satin trim.
    float windowEdge=dot(reflected,vec3(.58,.68,-.45));
    float windowLight=smoothstep(.03,.24,windowEdge)*(1.-smoothstep(.27,.53,windowEdge));
    float shade=.185+.37*windowLight+.16*bevel;
    outgoingLight=surface*shade+silver*fill*(.085+.08*sky+.27*windowLight+.68*highlight+.28*bevel);`:`
    outgoingLight=surface+silver*fill*(.09+.13*sky+.71*highlight+.24*bevel);`}
    #include <opaque_fragment>`)
 }
}
