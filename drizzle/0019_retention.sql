CREATE TABLE `closed_organizations` (
	`workspace_id` text PRIMARY KEY NOT NULL,
	`closed_at` text NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `source_retention` (
	`workspace_id` text PRIMARY KEY NOT NULL,
	`days` integer NOT NULL,
	`revision` integer NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE no action
);

--> statement-breakpoint
CREATE TRIGGER enforce_source_retention BEFORE DELETE ON contract_sources
WHEN EXISTS(SELECT 1 FROM source_retention r WHERE r.workspace_id=OLD.workspace_id
  AND r.days>0 AND (julianday(OLD.created_at) IS NULL OR julianday('now')<julianday(OLD.created_at)+r.days))
BEGIN
  SELECT RAISE(IGNORE);
END;
--> statement-breakpoint
CREATE TRIGGER close_organization AFTER INSERT ON closed_organizations
BEGIN
  UPDATE workspaces SET name='Closed organization',owner_id='closed:'||id,brand='#24564A',monogram='',
    settings_version=settings_version+1 WHERE id=NEW.workspace_id;
  UPDATE notifications SET state='cancelled',lease=NULL WHERE workspace_id=NEW.workspace_id AND state IN ('retry','queued','running');
END;
--> statement-breakpoint
CREATE TRIGGER prevent_closed_restore BEFORE UPDATE OF archived_at ON workspaces
WHEN EXISTS(SELECT 1 FROM closed_organizations WHERE workspace_id=OLD.id)
BEGIN
  SELECT RAISE(IGNORE);
END;
--> statement-breakpoint
CREATE TRIGGER prevent_closed_project BEFORE INSERT ON projects
WHEN EXISTS(SELECT 1 FROM closed_organizations WHERE workspace_id=NEW.workspace_id)
BEGIN
  SELECT RAISE(ABORT,'Organization closed');
END;
