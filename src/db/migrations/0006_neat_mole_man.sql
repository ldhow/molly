CREATE TABLE `coin_grants` (
	`id` text PRIMARY KEY NOT NULL,
	`source` text NOT NULL,
	`amount` integer NOT NULL,
	`granted_at` integer NOT NULL,
	`local_date` text NOT NULL
);
