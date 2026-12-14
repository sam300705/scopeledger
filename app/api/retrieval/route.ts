import {z} from "zod";
import {context} from "@/features/contracts/access";
import {verifyEvidence} from "@/features/retrieval/verify";
import {body,failure,json} from "@/lib/server";

const selection=z.object({
  version:z.string().uuid(),
  ids:z.array(z.string().max(44).min(1)).max(10).refine(ids=>new Set(ids).size===ids.length),
}).strict();

// The browser proposes IDs only. Never treat index content or client-supplied text as evidence.
export async function POST(request:Request) {
  try {
    const {keys}=await context(request);
    const {version,ids}=selection.parse(await body(request));
    const items=await verifyEvidence(keys,version,ids);
    return json({version,items});
  } catch(error){return failure(error);}
}
