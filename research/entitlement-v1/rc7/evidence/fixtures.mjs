export const p=(text,id='Oak',revision='v1',startByte=0)=>
  ({id,revision,text,startByte,endByte:startByte+Buffer.byteLength(text)});
export const hit=({id,revision,startByte,endByte})=>({id,revision,startByte,endByte});
export const q=(query,passages)=>({query,passages,k:3});
