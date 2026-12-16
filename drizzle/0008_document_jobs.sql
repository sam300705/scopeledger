CREATE TABLE `object_cleanup` (
	`object_key` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`project_id` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `contract_sources` ADD `object_key` text;--> statement-breakpoint
ALTER TABLE `contract_sources` ADD `lease` text;--> statement-breakpoint
ALTER TABLE `contract_sources` ADD `available_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `contract_sources` ADD `attempts` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX `pending_documents` ON `contract_sources` (`status`,`available_at`);