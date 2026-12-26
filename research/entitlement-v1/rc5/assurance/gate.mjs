export function gate(base,result,stable,isolated) {
  const {metrics:m,families}=result
  const failures=[]
  if(m.recallAt3<0.90) failures.push('recall')
  if(m.recallAt3<base.metrics.recallAt3+0.05) failures.push('gain')
  if(m.mrrAt3<0.80) failures.push('rr')
  if(m.multiComplete<0.80) failures.push('multi')
  if(m.falseHitRate>0.05) failures.push('negatives')
  if(m.invalidRate!==0) failures.push('invalid')
  if(!isolated || m.leakage!==0) failures.push('leakage')
  if(!stable) failures.push('replay')
  for(const [name,before] of Object.entries(base.families)){
    const after=families[name]
    if(before.answerable>=10 && after.recallAt3<before.recallAt3-0.10) failures.push('loss/'+name)
    if(before.negative>=10 && after.falseHitRate>before.falseHitRate+0.10) failures.push('rise/'+name)
  }
  return {pass:!failures.length,failures}
}
