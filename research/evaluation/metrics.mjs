import {labels} from "../annotation/schema.mjs";
import {agreement,count,rate} from "../reviewer/agreement.mjs";

const total=(rows,fn)=>rows.reduce((sum,r)=>sum+fn(r),0);
const correct=({ref,pred})=>ref.label===pred.label;
const uncertain=r=>r.label==="AMBIGUOUS"||r.label==="INSUFFICIENT_EVIDENCE";
const split=r=>r.covered!==null;
const valid=r=>r.status==="valid";
// A future adapter can explicitly decline a decision without inventing a label.
// Retain it in decision and quantity coverage, never in the five-way matrix.
const submitted=r=>valid(r)||r.status==="abstained";
function average(rates){
  const defined=rates.filter(r=>r.percent!==null);
  return defined.length?total(defined,r=>r.percent)/defined.length:null;
}

function classification(rows,answers){
  // Rows = reference, columns = prediction. No fabricated category for absent submissions.
  const pairs=answers.map(({ref,pred})=>({A:ref,B:pred}));
  const {matrix,agreement:accuracy}=agreement(pairs,"label",labels);
  const perClass=Object.fromEntries(labels.map((label,i)=>{
    const hits=matrix[i][i];
    const support=total(matrix[i],x=>x),predicted=total(matrix,row=>row[i]);
    return [label,{support,predicted,precision:rate(hits,predicted),recall:rate(hits,support),
      f1:rate(2*hits,support+predicted)}];
  }));
  const classes=Object.values(perClass);
  const submissions=rows.filter(submitted);
  const unknown=submissions.filter(r=>uncertain(r.ref));
  const abstained=count(unknown,r=>!valid(r)||uncertain(r.pred));
  return {
    labels,matrix,perClass,accuracy,accuracyScheduled:rate(accuracy.count,rows.length),
    // Predictions of an absent class contribute zero F1. No reference support means no recall.
    macroF1:average(classes.map(c=>c.f1)),balancedAccuracy:average(classes.map(c=>c.recall)),
    inclusionRecall:perClass.IN_SCOPE.recall,exclusionAccuracy:perClass.OUT_OF_SCOPE.recall,
    partialAccuracy:perClass.PARTIALLY_IN_SCOPE.recall,ambiguityRecognition:perClass.AMBIGUOUS.recall,
    insufficientRecognition:perClass.INSUFFICIENT_EVIDENCE.recall,
    invalid:rate(count(rows,r=>r.status==="invalid"),rows.length),
    missing:rate(count(rows,r=>r.status==="missing"),rows.length),
    modelAbstention:rate(count(submissions,r=>!valid(r)),submissions.length),
    decisionCoverage:rate(count(answers,r=>!uncertain(r.pred)),submissions.length),
    appropriateAbstention:rate(abstained,unknown.length),
    unsupportedCertainty:rate(unknown.length-abstained,unknown.length)
  };
}

// Keep Goal 2 eligible (all submissions on numeric references) distinct from
// answered (both splits present). Missing/invalid cases never count as deliberate deferrals.
export function quantities(rows){
  const submissions=rows.filter(submitted);
  const eligible=submissions.filter(r=>split(r.ref)),unknown=submissions.filter(r=>!split(r.ref));
  const numeric=r=>valid(r)&&split(r.pred);
  const answered=eligible.filter(numeric),deferred=eligible.filter(r=>!numeric(r));
  const covered=rows=>total(rows,r=>r.ref.covered);
  const excess=rows=>total(rows,r=>r.ref.excess);
  const delta=r=>r.pred.excess-r.ref.excess;
  const wrongful=total(answered,r=>Math.max(0,delta(r)));
  const missed=total(answered,r=>Math.max(0,-delta(r)));
  const exact=count(answered,r=>delta(r)===0);
  const full=answered.filter(r=>r.ref.excess===0);
  const known=rows.filter(r=>r.deficit!=null);
  return {
    scheduled:rows.length,eligible:eligible.length,answered:answered.length,
    numericCoverage:rate(answered.length,eligible.length),
    exactAnswered:rate(exact,answered.length),exactEligible:rate(exact,eligible.length),
    correctCovered:total(answered,r=>Math.min(r.pred.covered,r.ref.covered)),
    wrongfulUnitsAnswered:rate(wrongful,covered(answered)),wrongfulUnitsEligible:rate(wrongful,covered(eligible)),
    missedUnitsAnswered:rate(missed,excess(answered)),missedUnitsEligible:rate(missed,excess(eligible)),
    overCases:rate(count(answered,r=>delta(r)>0),answered.length),
    underCases:rate(count(answered,r=>delta(r)<0),answered.length),
    fullyCoveredMarkedExtra:rate(count(full,r=>r.pred.excess>0),full.length),
    unsupportedSplits:rate(count(unknown,numeric),unknown.length),
    deferredCases:deferred.length,deferredCovered:covered(deferred),deferredExcess:excess(deferred),
    priorDeficit:known.length?total(known,r=>r.deficit):null,knownDeficitCases:known.length
  };
}

// Optional future adapter field probability means P(the submitted five-way label is correct).
// Binary Brier and ten fixed equal-width reliability bins, with p=1 in the final bin.
function calibration(answers){
  const observed=answers.filter(r=>r.probability!=null);
  if(!observed.length)return {probabilities:0,brier:null,calibrationError:null};
  const bins=Array(10).fill(0);
  let loss=0;
  for(const r of observed){
    const p=r.probability;
    if(!Number.isFinite(p)||p<0||p>1)throw Error("Invalid correctness probability");
    const error=p-Number(correct(r));
    loss+=error*error;
    bins[Math.min(9,Math.floor(p*10))]+=error;
  }
  return {probabilities:observed.length,brier:loss/observed.length,
    calibrationError:total(bins,Math.abs)/observed.length};
}

function confidence(answers,submissions){
  const levels=["high","medium","low"];
  const distribution=Object.fromEntries(levels.map(level=>{
    const bin=answers.filter(r=>r.pred.confidence===level);
    return [level,rate(count(bin,correct),bin.length)];
  }));
  const high=distribution.high;
  const curve=levels.map((threshold,i)=>{
    const selected=answers.filter(r=>!uncertain(r.pred)&&levels.indexOf(r.pred.confidence)<=i);
    return {threshold,coverage:rate(selected.length,submissions),
      risk:rate(count(selected,r=>!correct(r)),selected.length)};
  });
  return {distribution,highConfidenceError:rate(high.total-high.count,high.total),curve,...calibration(answers)};
}

// Assignment, citation and split validity are checked at ingestion. Keep every
// row, including repeated whole-family draws, without re-keying by item ID.
export function metrics(rows){
  const answers=rows.filter(valid);
  const units=new Set(rows.map(r=>r.packet.unit).filter(u=>u!==null));
  return {
    classification:classification(rows,answers),
    units:Object.fromEntries([...units].map(unit=>[unit,quantities(rows.filter(r=>r.packet.unit===unit))])),
    confidence:confidence(answers,count(rows,submitted))
  };
}
