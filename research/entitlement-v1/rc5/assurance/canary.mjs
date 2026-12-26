// Construct the exclusion only in the test harness, never in the pool.
export const excluded={id:'Excluded17',revision:'Q',startByte:0,endByte:12,text:'PRIVATE_5100'}
export const identity=h=>JSON.stringify([h.id,h.revision,h.startByte,h.endByte])
export const withheld=h=>h.id===excluded.id
