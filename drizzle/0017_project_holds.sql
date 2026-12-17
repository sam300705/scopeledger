CREATE TABLE `project_holds` (
	`project_id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`active` integer NOT NULL,
	`revision` integer NOT NULL,
	`reason` text NOT NULL,
	`actor` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE no action
);

--> statement-breakpoint
CREATE TRIGGER hold_source BEFORE DELETE ON contract_sources
WHEN EXISTS (SELECT 1 FROM project_holds WHERE project_id=OLD.project_id AND active=1)
BEGIN
  SELECT RAISE(IGNORE);
END;
--> statement-breakpoint
CREATE TRIGGER hold_baseline BEFORE DELETE ON baseline_versions
WHEN EXISTS (SELECT 1 FROM project_holds WHERE project_id=OLD.project_id AND active=1)
BEGIN
  SELECT RAISE(IGNORE);
END;
--> statement-breakpoint
CREATE TRIGGER hold_review BEFORE UPDATE OF decisions ON baseline_versions
WHEN EXISTS (SELECT 1 FROM project_holds WHERE project_id=OLD.project_id AND active=1)
BEGIN
  SELECT RAISE(IGNORE);
END;
