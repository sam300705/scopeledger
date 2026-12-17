CREATE TABLE `retired_sources` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`project_id` text NOT NULL,
	`sha256` text NOT NULL,
	`removed_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `retired_by_project` ON `retired_sources` (`workspace_id`,`project_id`);
--> statement-breakpoint
CREATE TRIGGER retire_source AFTER DELETE ON contract_sources
BEGIN
  INSERT INTO retired_sources(id,workspace_id,project_id,sha256,removed_at)
  VALUES(OLD.id,OLD.workspace_id,OLD.project_id,OLD.sha256,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
END;
