// The generator embeds this same self-contained function in each offline form.
export function validate(packet, response) {
  const fail = message => { throw Error(message); };
  const fields = ["reviewer","id","version","references","completeness","reason","confidence",
    "decision","covered","excess","reviewedAt","elapsedMs","work"];
  if (!response || Object.keys(response).length !== fields.length || !fields.every(field=>Object.hasOwn(response,field)))
    fail("Unexpected or missing response fields.");
  for (const field of ["reviewer","id","version"])
    if (response[field] !== packet[field]) fail("Assignment or version mismatch.");
  const {references,completeness,reason,confidence,decision,covered,excess,reviewedAt,elapsedMs,work}=response;
  if (!Array.isArray(references) || references.length===0 || new Set(references).size!==references.length ||
      references.some(ref=>!packet.records.some(row=>row.anchor===ref)))
    fail("Select one or more distinct visible records.");
  if (!["complete","incomplete","uncertain"].includes(completeness) ||
      !["low","medium","high"].includes(confidence) ||
      !["rounds","separate","unclear"].includes(work))
    fail("Choose completeness, work treatment and confidence.");
  if (decision==="unknown") {
    if (reason==="missing" && completeness==="complete") fail("Missing evidence requires incomplete or uncertain history.");
    if (covered!==null || excess!==null) fail("Leave both quantities blank for unknown.");
    if (!["missing","conflict","identity","unit","trigger","correction","other"].includes(reason))
      fail("Choose the reason you cannot determine the split.");
  } else if (decision==="split") {
    if (completeness!=="complete" || work==="unclear" || !["register","adjustment","warranty"].includes(reason))
      fail("A split requires complete evidence, clear work treatment and a calculation reason.");
    if (![covered,excess].every(n=>Number.isSafeInteger(n)&&n>=0) || covered+excess!==packet.demand)
      fail("Enter whole, nonnegative quantities totaling the requested rounds.");
  } else fail("Choose a split or unknown.");
  if (!Number.isSafeInteger(elapsedMs) || elapsedMs<0 || typeof reviewedAt!=="string" ||
      !Number.isFinite(Date.parse(reviewedAt)) || new Date(reviewedAt).toISOString()!==reviewedAt)
    fail("Invalid review time.");
  return response;
}
