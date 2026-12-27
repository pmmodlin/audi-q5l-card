export const binary = {
 guard:'Охрана',connection:'Связь',alarm:'Тревога',ignition:'Зажигание',parking_brake:'Стояночный тормоз',gps:'GPS',
 driver_door:'Дверь водителя',front_pass_door:'Передняя правая дверь',rear_left_door:'Задняя левая дверь',
 rear_right_door:'Задняя правая дверь',trunk:'Багажник',hood:'Капот',central_lock:'Центральный замок',valet:'Сервисный режим'
}
export const sensors = {
 speed:'Скорость, км/ч',gnss_speed:'Скорость по GPS, км/ч',rpm:'Обороты, об/мин',odometer:'Пробег, км',
 engine_temperature:'Температура двигателя, °C',outside_temperature:'Температура воздуха, °C',
 battery_voltage:'Напряжение, В',fuel_level:'Остаток топлива, л'
}
export const idFor=(prefix,k)=>(Object.hasOwn(binary,k)?'binary_sensor.':'sensor.')+prefix+'_'+k
export function defaultConfig(hass){
 const prefixes=Object.keys(hass?.states||{}).map(k=>/^binary_sensor\.(.+)_driver_door$/.exec(k)?.[1]).filter(Boolean)
 const prefix=prefixes.length===1?prefixes[0]:'audi'
 return {name:'Audi Q5L',prefix,oled:3,show_tests:false,grid_options:{columns:'full',rows:'auto'}}
}
const choice=(value,values,fallback)=>values.includes(value)?value:fallback
export const cameras=[
 [0,'Авто'],[9,'Спереди'],[10,'Сзади'],[11,'Слева'],[12,'Справа'],[3,'Сверху'],
 [1,'Под углом'],[2,'Сзади ¾'],[5,'Салон · центр'],[13,'Водитель'],[14,'Пассажир'],[15,'Задний ряд']
]
const bounded=(n,a,b,d)=>Number.isFinite(n)&&n>=a&&n<=b?n:d
export function resolveConfig(c={}){
 const prefix=/^[a-z0-9_]+$/.test(c.prefix||'')?c.prefix:'audi'
 const ids={},overrides=[]
 for(const key of [...Object.keys(binary),...Object.keys(sensors)]){
  const base=idFor(prefix,key)
  ids[key]=c.entities?.[key]||base
  if(ids[key]!==base)overrides.push([base,ids[key]])
 }
 const light=bounded(c.snow_after,0,168,1)
 const tracker=c.route_map?.entity||'device_tracker.'+prefix
 const cards=Array.isArray(c.cards)?c.cards:[]
 return {
  name:String(c.name||'Audi Q5L'),prefix,ids,overrides,tracker,
  oled:choice(c.oled,[1,2,3,4],3),camera:choice(c.camera,cameras.map(([id])=>id),0),
  initial_view:choice(c.initial_view,[1,2,3,4,5],1),resolution:choice(c.resolution,[1,1.5,2,3],3),
  season:choice(c.season,[0,1,2,3],null),light:choice(c.light,[31,1,-22],null),
  snow:c.snow!==false,lightHours:light,deepHours:Math.max(light+1,bounded(c.snow_deep_after,1,720,24)),
  show_tests:c.show_tests===true, tank_capacity:bounded(c.tank_capacity,1,250,null),
  fuel_percent:c.fuel_percent||idFor(prefix,'fuel_percent'),
  fuel_to_full:c.fuel_to_full||(c.fuel_percent?.endsWith('_fuel_percent')?c.fuel_percent.replace(/_fuel_percent$/,'_fuel_to_full'):idFor(prefix,'fuel_to_full')),
  route_map:c.show_map===false?null:{...c.route_map,type:'custom:audi-route-map',entity:tracker,ids,default_zoom:bounded(c.route_map?.default_zoom,1,20,15)},
  journal:c.show_journal===false?null:{...c.journal,type:'custom:audi-activity-card',ids,tracker},
  details:c.show_diagnostics!==false,useCards:c.use_cards!==false,cards
 }
}
export function diagnostics(o){
 if(!o.details)return []
 return o.useCards&&o.cards.length?o.cards:[{type:'q5l-diagnostics'}]
}
export function mappedStates(states,options){
 if(!options?.overrides.length)return states
 const proxy=Object.create(states)
 for(const [k,id] of options.overrides)Object.defineProperty(proxy,k,{value:states[id]})
 return proxy
}
export function configureClimate(w,o){
 if(!o)return w
 const season=o.season??w.season
 return {...w,season,winter:season===0,elevation:o.light??w.elevation,
  snow:o.snow,light:o.lightHours,deep:o.deepHours,id:o.ids.rpm}
}
