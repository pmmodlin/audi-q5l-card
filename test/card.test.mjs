import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {defaultConfig, resolveConfig, mappedStates, configureClimate, diagnostics} from '../src/config.js'
import {rearLights} from '../src/oled.js'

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

test('Packaged model is self-contained and matches the cache digest',()=>{
 const b=gunzipSync(readFileSync('dist/q5l-s20.bin'))
 const gltf=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
 assert.equal(b.toString('ascii',0,4),'glTF')
 assert.ok([...gltf.images,...gltf.buffers].every(v=>!v.uri))
 assert.ok(gltf.asset.copyright.includes('CC BY-NC-SA 4.0'))
 assert.ok(readFileSync('dist/audi-q5l-card.js','utf8').includes(createHash('sha256').update(b).digest('base64')))
})
