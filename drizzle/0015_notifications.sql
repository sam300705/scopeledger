CREATE TABLE `notification_preferences` (
	`workspace_id` text PRIMARY KEY NOT NULL,
	`email` integer DEFAULT 0 NOT NULL,
	`reminders` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `notification_reads` (
	`notice_id` text NOT NULL,
	`reader` text NOT NULL,
	FOREIGN KEY (`notice_id`) REFERENCES `notifications`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `notice_read` ON `notification_reads` (`notice_id`,`reader`);--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`entity_id` text NOT NULL,
	`topic` text NOT NULL,
	`created_at` text NOT NULL,
	`state` text DEFAULT 'queued' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`available_at` integer DEFAULT 0 NOT NULL,
	`lease` text,
	`failures` text DEFAULT '[]' NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `notice_jobs` ON `notifications` (`state`,`available_at`);--> statement-breakpoint
CREATE INDEX `notice_workspace` ON `notifications` (`workspace_id`,`created_at`,`id`);
--> statement-breakpoint
CREATE TRIGGER notify_event AFTER INSERT ON events
WHEN NEW.action IN ('Change requested','Invitation created','Client approved','Client rejected','Client comment','Client revision','Client clarification','Document ready','Document processing failed','Document quarantined')
BEGIN
  INSERT INTO notifications(id,workspace_id,entity_id,topic,created_at)
  VALUES('event:'||NEW.id,NEW.workspace_id,NEW.entity_id,NEW.action,NEW.created_at);
END;
--> statement-breakpoint
CREATE TRIGGER notify_issue AFTER INSERT ON proposal_issues
BEGIN
  INSERT INTO notifications(id,workspace_id,entity_id,topic,created_at)
  SELECT 'issue:'||NEW.proposal_id,workspace_id,NEW.proposal_id,'Proposal issued',NEW.issued_at FROM proposals WHERE id=NEW.proposal_id;
END;
