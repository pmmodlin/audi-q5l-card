// Q5L transport only. GLB header, JSON, alignment and images stay verbatim.
// Each tightly packed accessor owns one view. Signed deltas are separated
// into byte planes for gzip. Repeated float tuples use a one-byte lookback.
export const modelSize=15402940
export const modelDigest='1lcTA0095RxsbF5hDLk7cqoTjTypOxfSOgsq/+a2QV0='

export function layout(data){
 const header=new DataView(data)
 const length=header.getUint32(12,true)
 if(header.getUint32(0,true)!==0x46546c67||header.getUint32(8,true)!==modelSize||length>modelSize-28)throw Error('GLB')
 const {accessors,bufferViews}=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,length)))
 const used=new Set()
 return accessors.map(a=>{
  const v=bufferViews[a.bufferView],offset=28+length+(v.byteOffset||0)
  const indices=a.componentType===5123
  const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],count=a.count
  if(used.has(a.bufferView)||a.byteOffset||a.sparse||v.byteStride||!width||
     (indices?width!==1:a.componentType!==5126)||!Number.isSafeInteger(count)||count<=0||
     count*width*(indices?2:4)!==v.byteLength||offset+v.byteLength>modelSize)throw Error('GLB accessor')
  used.add(a.bufferView)
  return {offset,width,count,indices}
 })
}

export function unpackModel(data){
 const views=layout(data)
 let refs=modelSize
 for(const {count,indices} of views)if(!indices)refs+=count
 if(data.byteLength!==refs)throw Error('Повреждён архив 3D-модели')
 const bytes=new Uint8Array(data),out=data.slice(0,modelSize)
 let ref=modelSize
 for(const {offset,width,count,indices} of views){
  if(indices){
   const dst=new Uint16Array(out,offset,count)
   let next=0
   for(let i=0;i<count;i++){
    const n=bytes[offset+i]|bytes[offset+count+i]<<8
    dst[i]=next+((n>>>1)^-(n&1))
    next=Math.max(next,dst[i]+1)
   }
  }else{
   // Interpret float bit patterns as integers, never round the values.
   const dst=new Uint32Array(out,offset,count*width),plane=count*width
   let prev=-1,row=0
   for(let i=0;i<count;i++){
    const back=bytes[ref++],base=i*width
    if(back){
     if(back>i)throw Error('GLB reference')
     for(let j=0;j<width;j++)dst[base+j]=dst[base+j-back*width]
    }else{
     for(let j=0;j<width;j++){
      const p=offset+j*count+row
      const n=bytes[p]|bytes[p+plane]<<8|bytes[p+plane*2]<<16|bytes[p+plane*3]<<24
      dst[base+j]=(prev<0?0:dst[prev+j])+((n>>>1)^-(n&1))
     }
     prev=base
     row++
    }
   }
  }
 }
 return out
}
