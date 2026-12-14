CREATE TABLE `baseline_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`project_id` text NOT NULL,
	`source_id` text NOT NULL,
	`parent_id` text,
	`version` integer NOT NULL,
	`revision` integer NOT NULL,
	`decisions` text NOT NULL,
	`effective_date` text NOT NULL,
	`reason` text NOT NULL,
	`reviewer` text NOT NULL,
	`reviewed_at` text NOT NULL,
	`published_by` text,
	`published_at` text,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`source_id`) REFERENCES `contract_sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `project_baselines` ON `baseline_versions` (`workspace_id`,`project_id`,`version`);--> statement-breakpoint
CREATE UNIQUE INDEX `baseline_source` ON `baseline_versions` (`workspace_id`,`project_id`,`source_id`);--> statement-breakpoint
CREATE TABLE `contract_sources` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`project_id` text NOT NULL,
	`filename` text NOT NULL,
	`kind` text NOT NULL,
	`sha256` text NOT NULL,
	`original` blob NOT NULL,
	`predecessor` text,
	`revision` integer NOT NULL,
	`status` text NOT NULL,
	`clauses` text,
	`issue` text,
	`uploaded_by` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `source_hash` ON `contract_sources` (`workspace_id`,`project_id`,`sha256`);--> statement-breakpoint
CREATE UNIQUE INDEX `source_successor` ON `contract_sources` (`workspace_id`,`project_id`,`predecessor`);--> statement-breakpoint
CREATE INDEX `project_sources` ON `contract_sources` (`workspace_id`,`project_id`,`created_at`);