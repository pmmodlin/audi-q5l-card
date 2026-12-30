// node scripts/pack-model.mjs input.glb output.bin
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {layout,unpackModel,modelDigest} from '../src/model.js'

const input=readFileSync(process.argv[2])
assert.equal(createHash('sha256').update(input).digest('base64'),modelDigest)
const raw=input.buffer.slice(input.byteOffset,input.byteOffset+input.length)
const packed=Buffer.from(input),refs=[]
for(const {offset,width,count,indices} of layout(raw)){
 if(indices){
  const src=new Uint16Array(raw,offset,count)
  let next=0
  for(let i=0;i<count;i++){
   const d=(src[i]-next)<<16>>16,n=(d<<1)^(d>>31)
   packed[offset+i]=n
   packed[offset+count+i]=n>>>8
   next=Math.max(next,src[i]+1)
  }
 }else{
  const src=new Uint32Array(raw,offset,width*count),recent=new Map(),table=Buffer.alloc(count)
  refs.push(table)
  packed.fill(0,offset,offset+src.byteLength)
  let row=0,prev=-1
  for(let i=0;i<count;i++){
   const base=i*width,start=offset+base*4,key=input.toString('hex',start,start+width*4)
   const back=i-recent.get(key)
   recent.set(key,i)
   if(back<=255){table[i]=back;continue}
   for(let j=0;j<width;j++){
    const d=src[base+j]-(prev<0?0:src[prev+j]),n=(d<<1)^(d>>31)
    for(let b=0;b<4;b++)packed[offset+(b*width+j)*count+row]=n>>>(b*8)
   }
   prev=base
   row++
  }
 }
}
const archive=gzipSync(Buffer.concat([packed,...refs]),{level:9})
const bytes=gunzipSync(archive)
assert.deepEqual(Buffer.from(unpackModel(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))),input)
writeFileSync(process.argv[3],archive)
console.log(input.length,archive.length)
