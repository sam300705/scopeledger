import {z} from "zod";
import {date,projectInput,type Project} from "@/lib/domain";

export const lifecycle=z.enum(["active","paused","completed"]);
export const plan=z.object({
  description:z.string().trim().max(2000),
  lead:z.string().min(1).max(160),
  team:z.array(z.string().min(1).max(160)).max(30),
  milestones:z.array(z.object({
    title:z.string().trim().min(1).max(120),due:date,done:z.boolean(),
  }).strict()).max(30),
}).strict();
const key=z.object({id:z.string().min(1).max(160),revision:z.number().int().positive()});
export const update=z.discriminatedUnion("action",[
  key.extend({action:z.literal("archive")}).strict(),
  key.extend({action:z.literal("restore")}).strict(),
  key.extend({action:z.literal("edit"),lifecycle,plan,...projectInput.pick({name:true,rate:true}).shape}).strict(),
]);
export type Details=Project&{plan:z.infer<typeof plan>};
