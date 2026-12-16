export const kinds = ["Agreement","Statement of work","Proposal","Amendment","Approved change order","Software requirements","Checked OCR text"] as const;
export const categories = ["Deliverable","Exclusion","Assumption","Dependency","Acceptance criteria",
  "Quantity limit","Revision limit","Commercial term","Schedule","Payment term","Maintenance","Warranty",
  "Supported platform","Integration","Client responsibility","Technical constraint","Functional requirement","Other"] as const;
export type Category = typeof categories[number];
export type Clause = {id:string; source:string; anchor:string; text:string; suggestion:Category};
export type Term = Clause & {category:Category; replaces?:string};
export type Source = {
  id:string; filename:string; kind:string; revision:number; predecessor:string|null; sha256:string;
  status:"uploaded"|"ready"|"quarantined"; issue:string|null; uploaded_by:string; created_at:string;
};
export type Version = {
  id:string; source_id:string; parent_id:string|null; version:number; revision:number; effective_date:string;
  reason:string; reviewer:string; reviewed_at:string; published_by:string|null; published_at:string|null;
};
export type Snapshot = {terms:Term[]; ignored:string[]; retired:string[]};
export type Vault = {uploadLimit:number;sources:Source[]; versions:Version[]; effective:string|null};
export const maxBytes = 512*1024;
