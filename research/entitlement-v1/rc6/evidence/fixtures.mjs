export function passage(text, id='Atlas', revision='r1', startByte=0) {
  return {id,revision,startByte,endByte:startByte+Buffer.byteLength(text),text};
}
export const hit = ({id,revision,startByte,endByte}) => ({id,revision,startByte,endByte});
export const query = (query,...passages) => ({query,passages,k:3});
