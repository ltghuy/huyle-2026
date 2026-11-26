CREATE TABLE `plant_tends` (
	`id` text PRIMARY KEY NOT NULL,
	`tender_id` text,
	`owner_id` text NOT NULL,
	`date` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`tender_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `plant_tends_once` ON `plant_tends` (`tender_id`,`owner_id`,`date`);--> statement-breakpoint
CREATE INDEX `plant_tends_owner` ON `plant_tends` (`owner_id`,`date`);--> statement-breakpoint
ALTER TABLE `account_progress` ADD `plant_days` integer;--> statement-breakpoint
ALTER TABLE `account_progress` ADD `plant_last_date` text;