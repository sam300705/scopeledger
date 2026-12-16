CREATE TABLE `inference_usage` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`actor` text NOT NULL,
	`change_id` text NOT NULL,
	`sequence` integer NOT NULL,
	`started` integer NOT NULL,
	`status` text NOT NULL,
	`reserved_micros` integer NOT NULL,
	`actual_micros` integer,
	`input_tokens` integer,
	`output_tokens` integer,
	`model` text,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `usage_window` ON `inference_usage` (`workspace_id`,`started`);--> statement-breakpoint
CREATE INDEX `usage_change` ON `inference_usage` (`change_id`,`sequence`);
--> statement-breakpoint
INSERT INTO inference_usage(id,workspace_id,actor,change_id,sequence,started,status,reserved_micros,model)
SELECT id,workspace_id,'legacy',change_id,sequence,unixepoch(created_at)*1000,'completed',0,json_extract(result,'$.model_identifier')
FROM analysis_runs WHERE json_extract(result,'$.mode')='provider';
