import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {defaultConfig, resolveConfig, mappedStates, configureClimate, diagnostics} from '../src/config.js'
import {unpackModel,modelSize,modelDigest} from '../src/model.js'
import {rearLights} from '../src/oled.js'

import {Object3D,Vector3,MeshStandardMaterial,ShaderLib} from 'three'
import {aluminium} from '../src/aluminium.js'
import {openingLevel,interiorLights} from '../src/interior-lights.js'
import {hinges,setBeam} from '../src/door-lights.js'
import {zoomFrame} from '../src/zoom.js'

test('Auto-select only a unique vehicle, keep scenario switches off',()=>{
 const states={'binary_sensor.example_driver_door':{}}
 assert.equal(defaultConfig({states}).prefix,'example')
 states['binary_sensor.other_driver_door']={}
 assert.equal(defaultConfig({states}).prefix,'audi')
 assert.equal(resolveConfig().show_tests,false)
 assert.equal(resolveConfig().initial_view,1)
 assert.equal(resolveConfig({initial_view:0}).initial_view,1)
 assert.equal(resolveConfig({initial_view:2}).initial_view,2)
})

test('Allow exterior and cabin presets on startup without opening the hood or tailgate',()=>{
 for(const camera of [0,1,2,3,5,9,10,11,12,13,14,15]){
  assert.equal(resolveConfig({camera}).camera,camera)
 }
 for(const camera of [4,6,7,8,16])assert.equal(resolveConfig({camera}).camera,0)
})

test('Resolve replacements without changing Home Assistant data',()=>{
 const states={'sensor.example_rpm':{state:'0'},'sensor.demo':{state:'910'}}
 const o=resolveConfig({prefix:'example',entities:{rpm:'sensor.demo'},fuel_percent:'sensor.aux_fuel_percent'})
 assert.equal(mappedStates(states,o)['sensor.example_rpm'].state,'910')
 assert.equal(states['sensor.example_rpm'].state,'0')
 assert.equal(o.fuel_to_full,'sensor.aux_fuel_to_full')
 assert.equal(o.tracker,'device_tracker.example')
 assert.equal(configureClimate({},o).id,'sensor.demo')
})

test('Disable optional views and use built-in diagnostics without extra plugins',()=>{
 const o=resolveConfig({show_map:false,show_journal:false,show_diagnostics:false})
 assert.equal(o.route_map,null)
 assert.equal(o.journal,null)
 assert.deepEqual(diagnostics(o),[])
 assert.equal(diagnostics(resolveConfig())[0].type,'q5l-diagnostics')
 const cards=[{type:'entities',entities:[]}]
 assert.deepEqual(diagnostics(resolveConfig({cards})),cards)
 assert.equal(diagnostics(resolveConfig({cards,use_cards:false}))[0].type,'q5l-diagnostics')
})

test('Keep the snow thresholds ordered and support manual winter and night',()=>{
 const o=resolveConfig({snow_after:3,snow_deep_after:2,season:0,light:-22})
 assert.ok(o.lightHours<o.deepHours)
 const w=configureClimate({season:2,elevation:30},o)
 assert.ok(w.winter)
 assert.equal(w.elevation,-22)
})

test('Four OLED signatures, reversible animation and smooth tailgate crossover',()=>{
 const p=new Float32Array(26), seen=new Set()
 for(let n=1;n<=4;n++){
  for(let i=0;i<=200;i++){
   rearLights(p,i/200,0,n)
   assert.ok(p.every(v=>v>=0&&v<=1))
   assert.equal(p[4],0)
  }
  seen.add(p.slice(8).join())
  for(let i=0;i<=100;i++){
   rearLights(p,1,i/100,n)
   assert.ok(Math.abs(p[0]+p[4]-1)<1e-6)
  }
  assert.equal(p[4],1)
  assert.ok(p.slice(8).every(v=>v===0))
  rearLights(p,0,0,n)
  assert.ok(p.slice(0,6).every(v=>v===0))
  assert.ok(p.slice(8).every(v=>v===0))
 }
 assert.equal(seen.size,4)
})

const packed=gunzipSync(readFileSync('dist/q5l-s21.bin'))
const transport=packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.length)
const model=Buffer.from(unpackModel(transport))

test('Transport restores the exact previous model and rejects truncated input',()=>{
 assert.equal(model.length,modelSize)
 assert.equal(createHash('sha256').update(model).digest('base64'),modelDigest)
 assert.equal(modelDigest,'1lcTA0095RxsbF5hDLk7cqoTjTypOxfSOgsq/+a2QV0=')
 assert.throws(()=>unpackModel(transport.slice(0,-1)))
})

test('Packaged model is self-contained and matches the cache digest',()=>{
 const b=model
 const gltf=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
 assert.equal(b.toString('ascii',0,4),'glTF')
 assert.ok([...gltf.images,...gltf.buffers].every(v=>!v.uri))
 assert.ok(gltf.asset.copyright.includes('CC BY-NC-SA 4.0'))
 assert.ok(readFileSync('dist/audi-q5l-card.js','utf8').includes(createHash('sha256').update(b).digest('base64')))
})

test('Each projection follows its door and stays parallel to its lower edge',()=>{
 const beams=new Float32Array(16)
 const glb=model
 const {nodes}=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
 for(const [i,name] of ['FL','RL','FR','RR'].entries()){
  const door=new Object3D(),side=i<2?1:-1
  door.position.fromArray(nodes.find(n=>n.name==='Door_'+name).translation)
  const update=f=>{
   door.rotation.y=hinges[i]*f
   return setBeam(beams,i,door,new Vector3(-side*(i%2?.11:.142),-.36,i%2?-.37:-.55),f)
  }
  assert.equal(update(0),0)
  assert.ok(update(.07)>0&&update(.07)<1)
  const j=4*i
  let center
  for(const f of [.25,.5,.75,1]){
   update(f)
   const axis=new Vector3(0,0,-1).applyQuaternion(door.quaternion)
   const heading=beams[j+2]
   const slide=new Vector3(-Math.sin(heading),0,-Math.cos(heading))
   assert.ok(Math.abs(slide.dot(axis)+side)<1e-6)
   const local=door.worldToLocal(new Vector3(beams[j],0,beams[j+1]))
   center??=local
   assert.ok(local.distanceTo(center)<1e-6)
  }
  update(.65)
  const before=beams[4*i]
  assert.equal(update(1),1)
  assert.ok(side*beams[4*i]>1.1&&side*(beams[4*i]-before)>0)
  assert.equal(beams[4*i+3],1)
 }
 for(let i=0;i<8;i++)assert.ok(Math.abs(beams[i]-(i%4===0?-1:1)*beams[i+8])<1e-6||i%4===2)
 setBeam(beams,1,null,null,0)
 assert.deepEqual([3,7,11,15].map(i=>beams[i]),[1,0,1,1])
})

test('Zoom preserves its anchor, follows a two-finger pan and stays bounded',()=>{
 const frame=zoomFrame(null,2,.75,.25)
 assert.deepEqual(frame,{scale:2,x:.375,y:.125})
 assert.deepEqual(zoomFrame(frame,1,.65,.25,-.1,0),{scale:2,x:.425,y:.125})
 assert.equal(zoomFrame(frame,.5,.75,.25),null)
 assert.equal(zoomFrame(frame,.01,0,0).scale,.7)
 assert.deepEqual(zoomFrame(frame,100,1,0,-1,1),{scale:4,x:.75,y:0})
})

test('Door and cargo lamps light up smoothly and go dark at closure',()=>{
 assert.equal(openingLevel(0),0)
 assert.equal(openingLevel(.11),.5)
 assert.equal(openingLevel(.22),1)
 assert.equal(openingLevel(1),1)
 for(let i=1;i<=100;i++)assert.ok(openingLevel(i/100)>=openingLevel((i-1)/100))
})

test('Each overhead diffuser and its seat follow only the matching door',()=>{
 const materials=Object.fromEntries(['Int_Leather','Leather','Perforation','Dark_glass','Int_Transp']
  .map(name=>[name,new MeshStandardMaterial({name})]))
 const inside={value:0},update=interiorLights(materials,inside)
 const uniforms=[]
 for(const m of Object.values(materials)){
  if(m.name==='Dark_glass'||m.name==='Int_Transp'){
   assert.equal(m.defines.Q5_SEAT_LIGHT,undefined)
   continue
  }
  const shader={...ShaderLib.standard,uniforms:{}}
  m.onBeforeCompile(shader)
  assert.equal(m.defines.Q5_SEAT_LIGHT,1)
  uniforms.push(shader.uniforms.readingPower)
 }
 for(let door=0;door<4;door++){
  const doors=[0,0,0,0]
  doors[door]=1
  update([...doors,0])
  for(const light of uniforms)assert.deepEqual([...light.value],doors)
 }
 inside.value=1
 update([1,.11,1,1,1])
 assert.deepEqual([...uniforms[0].value],[1,.5,1,1])
 update([1,0,1,1,1])
 assert.deepEqual([...uniforms[0].value],[1,0,1,1])
 update([0,0,0,0,1])
 assert.deepEqual([...uniforms[0].value],[0,0,0,0])
})

test('Silver finish respects material boundaries and keeps cabin lighting off the wheels',()=>{
 const day={value:1},inside={value:0}
 const trim=new MeshStandardMaterial({name:'S aluminium'})
 const rim=new MeshStandardMaterial({name:'Polished edge'})
 for(const name of ['S chrome','Black lacquer','Wheel steel','Brake steel','carbon','Paint']){
  const m=new MeshStandardMaterial({name})
  const before=m.toJSON(),compile=m.onBeforeCompile
  aluminium(m,day,inside)
  assert.deepEqual(m.toJSON(),before)
  assert.equal(m.onBeforeCompile,compile)
 }
 for(const m of [trim,rim])aluminium(m,day,inside)
 assert.ok(trim.roughness>rim.roughness)
 assert.equal(trim.metalness,1)
 assert.equal(rim.metalness,1)
 interiorLights({[trim.name]:trim},inside)
 for(const m of [trim,rim]){
  const shader={...ShaderLib.standard,uniforms:{}}
  m.onBeforeCompile(shader)
  assert.equal(shader.uniforms.silverDay,day)
  assert.equal(shader.uniforms.silverCabin,m===trim?inside:undefined)
  assert.equal(shader.uniforms.trimPower,m===trim?inside:undefined)
 }
})

test('Cargo and cabin lighting update independently on the original trim',()=>{
 const trim=new MeshStandardMaterial(),roof=new MeshStandardMaterial()
 const inside={value:0},original=roof.onBeforeCompile
 const update=interiorLights({Int_Leather:trim,Dark_glass:roof},inside)
 const shader={...ShaderLib.standard,uniforms:{}}
 trim.onBeforeCompile(shader)
 assert.equal(roof.onBeforeCompile,original)
 assert.ok(shader.fragmentShader.includes('outgoingLight+=localLight('))
 const {cargoPower,trimPower}=shader.uniforms
 update([0,0,0,0,1])
 assert.deepEqual([cargoPower.value,trimPower.value],[1,0])
 inside.value=1
 update([0,0,0,0,0])
 assert.deepEqual([cargoPower.value,trimPower.value],[0,1])
})
