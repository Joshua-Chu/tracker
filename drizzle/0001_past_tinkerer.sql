CREATE TABLE `capital_additions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`amount` real NOT NULL,
	`note` text,
	`created_at` integer DEFAULT (unixepoch())
);
