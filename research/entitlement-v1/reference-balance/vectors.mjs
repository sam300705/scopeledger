// Locked hand arithmetic. Target indices are one-based. States are [G,H,C,A].
const M = Number.MAX_SAFE_INTEGER;
export const publicActs = [
  ['grant',8], ['reserve',5], ['release',2,2], ['release',1,2],
  ['convert',2,2], ['consume',3], ['reverse',1,6]
];
export const valid = [
  [publicActs, [[8,0,0,8],[8,5,0,3],[8,3,0,5],[8,2,0,6],
    [8,0,2,6],[8,0,5,3],[8,0,4,4]]],
  [[['grant',3],['grant',4],['amend',2],['reserve',6],['convert',2,4],
    ['release',1,4],['convert',3,4],['consume',4],['reverse',1,8],
    ['reverse',3,8],['amend',-4]],
   [[3,0,0,3],[7,0,0,7],[9,0,0,9],[9,6,0,3],[9,4,2,3],[9,3,2,4],
    [9,0,5,4],[9,0,9,0],[9,0,8,1],[9,0,5,4],[5,0,5,0]]],
  [[['grant',M],['reserve',M],['convert',M,2]],
   [[M,0,0,M],[M,M,0,0],[M,0,M,0]]],
  [[['grant',1],['amend',-1]],[[1,0,0,1],[0,0,0,0]]]
];
export const invalid = [
  [], [['amend',1]], [['grant',0]], [['grant',1.5]], [['grant',M+1]],
  [['grant',M],['grant',1]], [['grant',1],['amend',0]],
  [['grant',1],['consume',2],['grant',1]],
  [['grant',2],['reserve',2],['amend',-1]],
  [['grant',3],['reserve',1],['reserve',2],['release',2,2]],
  [['grant',3],['reserve',2],['convert',1,2],['release',2,2]],
  [['grant',3],['reserve',2],['release',1,2],['convert',2,2]],
  [['grant',3],['consume',1],['consume',2],['reverse',2,2]],
  [['grant',3],['consume',3],['reverse',2,2],['reverse',2,2]],
  [['grant',2],['reserve',2],['convert',2,2],['reverse',1,3]],
  [['grant',3],['release',1,3],['reserve',2]],
  [['grant',2],['release',1,2]], [['grant',2],['convert',1]],
  [['grant',2],['consume',1],['release',1,2]],
  [['grant',2],['reserve',1],['reverse',1,2]],
  [['grant',1],['consume',-1]]
];
