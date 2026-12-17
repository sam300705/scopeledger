CREATE TABLE `account_events` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`action` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `account_history` ON `account_events` (`user_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `closed_accounts` (
	`user_id` text PRIMARY KEY NOT NULL,
	`request_id` text NOT NULL,
	`closed_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`request_id`) REFERENCES `deletion_requests`(`id`) ON UPDATE no action ON DELETE no action
);

--> statement-breakpoint
CREATE TRIGGER account_session_started AFTER INSERT ON sessions
BEGIN
  INSERT INTO account_events VALUES(lower(hex(randomblob(16))),NEW.user_id,'Session started',strftime('%Y-%m-%dT%H:%M:%fZ','now'));
END;
--> statement-breakpoint
CREATE TRIGGER account_session_ended AFTER DELETE ON sessions
BEGIN
  INSERT INTO account_events VALUES(lower(hex(randomblob(16))),OLD.user_id,'Session removed',strftime('%Y-%m-%dT%H:%M:%fZ','now'));
END;
--> statement-breakpoint
CREATE TRIGGER close_account AFTER INSERT ON closed_accounts
BEGIN
  DELETE FROM sessions WHERE user_id=NEW.user_id;
  DELETE FROM notification_reads WHERE reader=NEW.user_id;
  UPDATE users SET display_name=NULL,email='closed-'||NEW.user_id||'@invalid.invalid',issuer='closed',subject=NEW.user_id WHERE id=NEW.user_id;
  INSERT INTO account_events VALUES(lower(hex(randomblob(16))),NEW.user_id,'Account closed',NEW.closed_at);
END;
