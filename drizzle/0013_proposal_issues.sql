CREATE TABLE `proposal_issues` (
	`proposal_id` text PRIMARY KEY NOT NULL,
	`change_id` text NOT NULL,
	`sequence` integer NOT NULL,
	`contact_id` text NOT NULL,
	`recipient` text NOT NULL,
	`email` text NOT NULL,
	`issuer` text NOT NULL,
	`issued_at` text NOT NULL,
	`expires` text NOT NULL,
	`zone` text NOT NULL,
	`revoked_at` text,
	`revoked_by` text,
	FOREIGN KEY (`proposal_id`) REFERENCES `proposals`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`change_id`) REFERENCES `changes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`contact_id`) REFERENCES `client_contacts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`recipient`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`issuer`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`revoked_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `issued_version` ON `proposal_issues` (`change_id`,`sequence`);