CREATE TABLE `client_projects` (
	`project_id` text PRIMARY KEY NOT NULL,
	`client_id` text NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `linked_projects` ON `client_projects` (`client_id`);--> statement-breakpoint
CREATE TABLE `clients` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`company` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`preferences` text DEFAULT '' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `clients_workspace` ON `clients` (`workspace_id`,`company`);--> statement-breakpoint
CREATE TABLE `client_contacts` (
	`id` text PRIMARY KEY NOT NULL,
	`client_id` text NOT NULL,
	`email` text NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`role` text DEFAULT 'Contact' NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`decision_maker` integer DEFAULT 0 NOT NULL,
	`billing` integer DEFAULT 0 NOT NULL,
	`can_approve` integer DEFAULT 0 NOT NULL,
	`principal` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`principal`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `client_email` ON `client_contacts` (`client_id`,`email`);
--> statement-breakpoint
-- Group only identical company and mailbox pairs inside one organization.
INSERT INTO clients(id,workspace_id,company,created_at)
 SELECT min(id),workspace_id,client,min(created_at) FROM projects
 GROUP BY workspace_id,client,lower(trim(client_email));
--> statement-breakpoint
INSERT INTO client_contacts(id,client_id,email,created_at)
 SELECT c.id,c.id,lower(trim(p.client_email)),c.created_at
 FROM clients c JOIN projects p ON p.id=c.id AND p.workspace_id=c.workspace_id;
--> statement-breakpoint
INSERT INTO client_projects(project_id,client_id)
 SELECT p.id,c.id FROM projects p JOIN clients c ON c.workspace_id=p.workspace_id AND c.company=p.client
 JOIN client_contacts t ON t.client_id=c.id AND t.email=lower(trim(p.client_email));
