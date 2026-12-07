PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_product_costs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`branch_id` integer NOT NULL,
	`product_name` text NOT NULL,
	`cost` text NOT NULL,
	`creation` text NOT NULL,
	FOREIGN KEY (`branch_id`) REFERENCES `branchs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_product_costs`("id", "branch_id", "product_name", "cost", "creation") SELECT "id", "branch_id", "product_name", "cost", "creation" FROM `product_costs`;--> statement-breakpoint
DROP TABLE `product_costs`;--> statement-breakpoint
ALTER TABLE `__new_product_costs` RENAME TO `product_costs`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `product_costs_branch_idx` ON `product_costs` (`branch_id`);