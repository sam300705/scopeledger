CREATE TABLE `deletion_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`requested_at` text NOT NULL,
	`cancelled_at` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `deletion_user` ON `deletion_requests` (`user_id`,`cancelled_at`);--> statement-breakpoint
ALTER TABLE `users` ADD `display_name` text;--> statement-breakpoint
ALTER TABLE `workspaces` ADD `timezone` text DEFAULT 'UTC' NOT NULL;--> statement-breakpoint
ALTER TABLE `workspaces` ADD `brand` text DEFAULT '#24564A' NOT NULL;--> statement-breakpoint
ALTER TABLE `workspaces` ADD `monogram` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `workspaces` ADD `archived_at` text;--> statement-breakpoint
ALTER TABLE `workspaces` ADD `settings_version` integer DEFAULT 0 NOT NULL;