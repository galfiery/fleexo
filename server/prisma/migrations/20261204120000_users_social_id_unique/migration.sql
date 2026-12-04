-- CreateIndex
CREATE UNIQUE INDEX `users_google_id_unique` ON `users`(`google_id`);

-- CreateIndex
CREATE UNIQUE INDEX `users_apple_id_unique` ON `users`(`apple_id`);
