CREATE TABLE `product_costs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`branch_id` integer NOT NULL,
	`product_name` text NOT NULL,
	`cost` real NOT NULL,
	`creation` text NOT NULL,
	FOREIGN KEY (`branch_id`) REFERENCES `branchs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `product_costs_branch_idx` ON `product_costs` (`branch_id`);