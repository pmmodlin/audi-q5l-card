const {min,max}=Math

// Update the 26 shared GPU uniforms in place, without allocating per frame.
export function rearLights(power,phase,trunk,oled=3){
  const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
  // Outer and inner fins, then three OLED tiles going inwards.
  // The return stroke fills each tile before leaving the chosen segments on.
  const ramp=t=>smooth((phase*1.9-t)/.085)
  const mix=smooth(trunk/.44),hi=1-mix,lo=mix*smooth(phase)
  power[0]=hi*(ramp(0)-ramp(.21)+ramp(1.81))
  power[5]=hi*(ramp(.11)-ramp(.33)+ramp(1.71))
  power[4]=lo
  power[6]=.36+.415*min(1,max(0,(phase*1.9-.68)/1.02))
  power[7]=hi
  // Each bit selects top, outer end, inner end, foot, hatching, centre.
  const lead=[1,24,3,33][oled-1],final=[31,39,21,28][oled-1]
  for(let i=0;i<3;i++){
   const a=ramp(.29+i*.19),b=ramp(1.39-i*.31),c=ramp(1.72-i*.31)
   power[i+1]=hi*(.62*a+.38*b)
   for(let k=0;k<6;k++)
    power[8+6*i+k]=hi*((lead>>k&1)*(a-b)+b-c+(final>>k&1)*c)
  }
  return lo
}
