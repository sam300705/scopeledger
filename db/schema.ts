import { blob, sqliteTable, text, integer, uniqueIndex, index } from "drizzle-orm/sqlite-core";
export const workspaces = sqliteTable("workspaces", {
 timezone:text("timezone").notNull().default("UTC"), brand:text("brand").notNull().default("#24564A"), monogram:text("monogram").notNull().default(""), archivedAt:text("archived_at"), settingsVersion:integer("settings_version").notNull().default(0),
 authMode:text("auth_mode").notNull().default("sites"),
 id:text("id").primaryKey(), owner_id:text("owner_id").notNull(), name:text("name").notNull(), currency:text("currency").notNull(), created_at:text("created_at").notNull(), demo:integer("demo").notNull().default(0)
},t=>[index("idx_workspaces_owner").on(t.owner_id)]);
export const members = sqliteTable("members", {
 principal:text("principal").references(()=>users.id),
 id:text("id").primaryKey(), workspace_id:text("workspace_id").notNull().references(()=>workspaces.id), email:text("email").notNull(), role:text("role").notNull(), created_at:text("created_at").notNull()
},t=>[uniqueIndex("membership_principal").on(t.workspace_id,t.principal),uniqueIndex("idx_members_workspace_email").on(t.workspace_id,t.email),index("idx_members_email").on(t.email)]);
export const projects = sqliteTable("projects", {
 lifecycle:text("lifecycle").notNull().default("active"), archivedAt:text("archived_at"), revision:integer("revision").notNull().default(1), plan:text("plan").notNull().default("{}"),
 id:text("id").primaryKey(), workspace_id:text("workspace_id").notNull().references(()=>workspaces.id), name:text("name").notNull(), client:text("client").notNull(), client_email:text("client_email").notNull(), scope:text("scope").notNull(), budget:integer("budget").notNull(), rate:integer("rate").notNull(), due_date:text("due_date").notNull(), created_at:text("created_at").notNull()
},t=>[index("idx_projects_workspace").on(t.workspace_id)]);
export const changes = sqliteTable("changes", {
 baseline:text("baseline_id").references(()=>baselineVersions.id),
 id:text("id").primaryKey(), workspace_id:text("workspace_id").notNull().references(()=>workspaces.id), project_id:text("project_id").notNull().references(()=>projects.id), title:text("title").notNull(), description:text("description").notNull(), source:text("source").notNull(), minutes:integer("minutes").notNull(), rate:integer("rate").notNull(), amount:integer("amount").notNull(), delay_days:integer("delay_days").notNull(), due_date:text("due_date").notNull(), status:text("status").notNull().default("pending"), approver:text("approver").notNull().default(""), evidence:text("evidence").notNull().default(""), created_by:text("created_by").notNull(), created_at:text("created_at").notNull(), updated_at:text("updated_at").notNull(), version:integer("version").notNull().default(1)
},t=>[index("idx_changes_workspace").on(t.workspace_id),index("idx_changes_project").on(t.project_id)]);
export const events = sqliteTable("events", {
 id:text("id").primaryKey(), workspace_id:text("workspace_id").notNull().references(()=>workspaces.id), entity_id:text("entity_id").notNull(), action:text("action").notNull(), actor:text("actor").notNull(), detail:text("detail").notNull(), created_at:text("created_at").notNull()
},t=>[index("idx_events_workspace_created").on(t.workspace_id,t.created_at)]);

export const users = sqliteTable("users", {
 displayName:text("display_name"),
  id: text("id").primaryKey(),
  issuer: text("issuer").notNull(),
  subject: text("subject").notNull(),
  email: text("email").notNull(),
  createdAt: text("created_at").notNull(),
}, t => [uniqueIndex("users_subject").on(t.issuer,t.subject)]);

export const sessions = sqliteTable("sessions", {
  digest: text("digest").primaryKey(),
  userId: text("user_id").notNull().references(()=>users.id),
  audience: text("audience").notNull(),
  expiresAt: integer("expires_at").notNull(),
}, t => [index("sessions_expiry").on(t.expiresAt)]);

export const organizationInvites = sqliteTable("organization_invites", {
  id: text("id").primaryKey(),
  workspace: text("workspace_id").notNull().references(()=>workspaces.id),
  email: text("email").notNull(),
  role: text("role").notNull(),
  created: text("created_at").notNull(),
  expires: integer("expires_at").notNull(),
  inviter: text("inviter").notNull(),
}, t => [uniqueIndex("invite_recipient").on(t.workspace,t.email),index("invite_email").on(t.email,t.expires)]);

export const contractSources = sqliteTable("contract_sources", {
 objectKey:text("object_key"),lease:text("lease"),available:integer("available_at").notNull().default(0),attempts:integer("attempts").notNull().default(0),
  id:text("id").primaryKey(),
  workspace:text("workspace_id").notNull().references(()=>workspaces.id),
  project:text("project_id").notNull().references(()=>projects.id),
  filename:text("filename").notNull(),
  kind:text("kind").notNull(),
  sha256:text("sha256").notNull(),
  original:blob("original",{mode:"buffer"}).notNull(),
  predecessor:text("predecessor"),
  revision:integer("revision").notNull(),
  status:text("status").notNull(),
  clauses:text("clauses"),
  issue:text("issue"),
  uploadedBy:text("uploaded_by").notNull(),
  created:text("created_at").notNull(),
},t=>[
  index("pending_documents").on(t.status,t.available),
  uniqueIndex("source_hash").on(t.workspace,t.project,t.sha256),
  uniqueIndex("source_successor").on(t.workspace,t.project,t.predecessor),
  index("project_sources").on(t.workspace,t.project,t.created),
]);

export const baselineVersions = sqliteTable("baseline_versions", {
  id:text("id").primaryKey(),
  workspace:text("workspace_id").notNull().references(()=>workspaces.id),
  project:text("project_id").notNull().references(()=>projects.id),
  source:text("source_id").notNull().references(()=>contractSources.id),
  parent:text("parent_id"),
  version:integer("version").notNull(),
  revision:integer("revision").notNull(),
  decisions:text("decisions").notNull(),
  effective:text("effective_date").notNull(),
  reason:text("reason").notNull(),
  reviewer:text("reviewer").notNull(),
  reviewedAt:text("reviewed_at").notNull(),
  publishedBy:text("published_by"),
  publishedAt:text("published_at"),
},t=>[
  uniqueIndex("project_baselines").on(t.workspace,t.project,t.version),
  uniqueIndex("baseline_source").on(t.workspace,t.project,t.source),
]);

export const analysisRuns = sqliteTable("analysis_runs", {
  id:text("id").primaryKey(),
  workspace:text("workspace_id").notNull().references(()=>workspaces.id),
  project:text("project_id").notNull().references(()=>projects.id),
  change:text("change_id").notNull().references(()=>changes.id),
  baseline:text("baseline_id").references(()=>baselineVersions.id),
  sequence:integer("sequence").notNull(),
  result:text("result").notNull(),
  actor:text("actor").notNull(),
  created:text("created_at").notNull(),
},t=>[uniqueIndex("request_analyses").on(t.workspace,t.project,t.change,t.sequence)]);

export const analysisReviews = sqliteTable("analysis_reviews", {
  id:text("id").primaryKey(),
  analysis:text("analysis_id").notNull().references(()=>analysisRuns.id),
  decisions:text("decisions").notNull(),
  actor:text("actor").notNull(),
  created:text("created_at").notNull(),
},t=>[uniqueIndex("reviewed_analysis").on(t.analysis)]);

export const deletionRequests=sqliteTable("deletion_requests",{
 id:text("id").primaryKey(),
 user:text("user_id").notNull().references(()=>users.id),
 requested:text("requested_at").notNull(),
 cancelled:text("cancelled_at"),
},t=>[index("deletion_user").on(t.user,t.cancelled)]);

export const clients=sqliteTable("clients",{
 id:text("id").primaryKey(),
 workspace:text("workspace_id").notNull().references(()=>workspaces.id),
 company:text("company").notNull(),
 notes:text("notes").notNull().default(""),
 preferences:text("preferences").notNull().default(""),
 version:integer("version").notNull().default(1),
 created:text("created_at").notNull(),
},t=>[index("clients_workspace").on(t.workspace,t.company)]);

export const contacts=sqliteTable("client_contacts",{
 id:text("id").primaryKey(),
 client:text("client_id").notNull().references(()=>clients.id),
 email:text("email").notNull(),
 name:text("name").notNull().default(""),
 role:text("role").notNull().default("Contact"),
 active:integer("active").notNull().default(1),
 decision:integer("decision_maker").notNull().default(0),
 billing:integer("billing").notNull().default(0),
 approval:integer("can_approve").notNull().default(0),
 principal:text("principal").references(()=>users.id),
 created:text("created_at").notNull(),
},t=>[uniqueIndex("client_email").on(t.client,t.email)]);

export const clientProjects=sqliteTable("client_projects",{
 project:text("project_id").primaryKey().references(()=>projects.id),
 client:text("client_id").notNull().references(()=>clients.id),
},t=>[index("linked_projects").on(t.client)]);

export const objectCleanup=sqliteTable("object_cleanup",{
 key:text("object_key").primaryKey(),
 workspace:text("workspace_id").notNull(),
 project:text("project_id").notNull(),
 created:integer("created_at").notNull(),
});

export const inferenceUsage=sqliteTable("inference_usage",{
 id:text("id").primaryKey(),
 workspace:text("workspace_id").notNull().references(()=>workspaces.id),
 actor:text("actor").notNull(),
 change:text("change_id").notNull(),
 sequence:integer("sequence").notNull(),
 started:integer("started").notNull(),
 status:text("status").notNull(),
 reserved:integer("reserved_micros").notNull(),
 actual:integer("actual_micros"),
 input:integer("input_tokens"),
 output:integer("output_tokens"),
 model:text("model"),
},t=>[index("usage_window").on(t.workspace,t.started),index("usage_change").on(t.change,t.sequence)]);

export const estimates=sqliteTable("estimates",{
 id:text("id").primaryKey(),
 workspace:text("workspace_id").notNull().references(()=>workspaces.id),
 project:text("project_id").notNull().references(()=>projects.id),
 change:text("change_id").notNull().references(()=>changes.id),
 review:text("review_id").references(()=>analysisReviews.id),
 baseline:text("baseline_id").references(()=>baselineVersions.id),
 sequence:integer("sequence").notNull(),
 currency:text("currency").notNull(),
 snapshot:text("snapshot").notNull(),
 actor:text("actor").notNull(),
 created:text("created_at").notNull(),
},t=>[uniqueIndex("estimate_sequence").on(t.change,t.sequence)]);

export const ledger=sqliteTable("ledger",{
 id:text("id").primaryKey(),
 workspace:text("workspace_id").notNull().references(()=>workspaces.id),
 project:text("project_id").notNull().references(()=>projects.id),
 change:text("change_id").notNull().references(()=>changes.id),
 sequence:integer("sequence").notNull(),
 currency:text("currency").notNull(),
 entry:text("entry").notNull(),
 actor:text("actor").notNull(),
 created:text("created_at").notNull(),
},t=>[uniqueIndex("ledger_sequence").on(t.change,t.sequence)]);

export const proposals=sqliteTable("proposals",{
 id:text("id").primaryKey(),
 workspace:text("workspace_id").notNull().references(()=>workspaces.id),
 project:text("project_id").notNull().references(()=>projects.id),
 change:text("change_id").notNull().references(()=>changes.id),
 estimate:text("estimate_id").notNull().references(()=>estimates.id),
 sequence:integer("sequence").notNull(),
 snapshot:text("snapshot").notNull(),
 actor:text("actor").notNull(),
 created:text("created_at").notNull(),
},t=>[uniqueIndex("proposal_sequence").on(t.change,t.sequence)]);

export const issues=sqliteTable("proposal_issues",{
 proposal:text("proposal_id").primaryKey().references(()=>proposals.id),
 change:text("change_id").notNull().references(()=>changes.id),
 sequence:integer("sequence").notNull(),
 contact:text("contact_id").notNull().references(()=>contacts.id),
 recipient:text("recipient").notNull().references(()=>users.id),
 email:text("email").notNull(),
 issuer:text("issuer").notNull().references(()=>users.id),
 issued:text("issued_at").notNull(),
 expires:text("expires").notNull(),
 zone:text("zone").notNull(),
 revoked:text("revoked_at"),
 revokedBy:text("revoked_by").references(()=>users.id),
},t=>[uniqueIndex("issued_version").on(t.change,t.sequence)]);

export const responses=sqliteTable("proposal_responses",{
 id:text("id").primaryKey(),
 proposal:text("proposal_id").notNull().references(()=>issues.proposal),
 sequence:integer("sequence").notNull(),
 recipient:text("recipient").notNull().references(()=>users.id),
 action:text("action").notNull(),
 message:text("message").notNull(),
 created:text("created_at").notNull(),
},t=>[uniqueIndex("proposal_response_sequence").on(t.proposal,t.sequence)]);

export const notices=sqliteTable("notifications",{
 id:text("id").primaryKey(),
 workspace:text("workspace_id").notNull().references(()=>workspaces.id),
 entity:text("entity_id").notNull(),
 topic:text("topic").notNull(),
 created:text("created_at").notNull(),
 state:text("state").notNull().default("queued"),
 attempts:integer("attempts").notNull().default(0),
 available:integer("available_at").notNull().default(0),
 lease:text("lease"),
 failures:text("failures").notNull().default("[]"),
},t=>[index("notice_jobs").on(t.state,t.available),index("notice_workspace").on(t.workspace,t.created,t.id)]);

export const noticeReads=sqliteTable("notification_reads",{
 notice:text("notice_id").notNull().references(()=>notices.id),
 reader:text("reader").notNull(),
},t=>[uniqueIndex("notice_read").on(t.notice,t.reader)]);

export const noticePreferences=sqliteTable("notification_preferences",{
 workspace:text("workspace_id").primaryKey().references(()=>workspaces.id),
 email:integer("email").notNull().default(0),
 reminders:integer("reminders").notNull().default(1),
});

export const retiredSources=sqliteTable("retired_sources",{
 id:text("id").primaryKey(),
 workspace:text("workspace_id").notNull(),
 project:text("project_id").notNull(),
 digest:text("sha256").notNull(),
 removed:text("removed_at").notNull(),
},t=>[index("retired_by_project").on(t.workspace,t.project)]);

export const holds=sqliteTable("project_holds",{
 project:text("project_id").primaryKey().references(()=>projects.id),
 workspace:text("workspace_id").notNull().references(()=>workspaces.id),
 active:integer("active").notNull(),
 revision:integer("revision").notNull(),
 reason:text("reason").notNull(),
 actor:text("actor").notNull(),
 updated:text("updated_at").notNull(),
});

export const accountEvents=sqliteTable("account_events",{
 id:text("id").primaryKey(),
 user:text("user_id").notNull().references(()=>users.id),
 action:text("action").notNull(),
 created:text("created_at").notNull(),
},t=>[index("account_history").on(t.user,t.created)]);

export const closedAccounts=sqliteTable("closed_accounts",{
 user:text("user_id").primaryKey().references(()=>users.id),
 request:text("request_id").notNull().references(()=>deletionRequests.id),
 closed:text("closed_at").notNull(),
});

export const sourceRetention=sqliteTable("source_retention",{
 workspace:text("workspace_id").primaryKey().references(()=>workspaces.id),
 days:integer("days").notNull(),
 revision:integer("revision").notNull(),
 updated:text("updated_at").notNull(),
});

export const closedOrganizations=sqliteTable("closed_organizations",{
 workspace:text("workspace_id").primaryKey().references(()=>workspaces.id),
 closed:text("closed_at").notNull(),
});
