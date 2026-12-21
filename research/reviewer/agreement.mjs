export const rate=(count,total)=>({count,total,percent:total?100*count/total:null});
export const count=(list,test)=>list.filter(test).length;

export function agreement(pairs,field,labels){
  const matrix=labels.map(a=>labels.map(b=>count(pairs,p=>p.A[field]===a&&p.B[field]===b)));
  const n=pairs.length;
  const matches=count(pairs,p=>p.A[field]===p.B[field]);
  const expected=labels.reduce((sum,l)=>sum+count(pairs,p=>p.A[field]===l)*count(pairs,p=>p.B[field]===l),0);
  return {labels,matrix,agreement:rate(matches,n),kappa:n*n===expected?null:(matches*n-expected)/(n*n-expected)};
}
