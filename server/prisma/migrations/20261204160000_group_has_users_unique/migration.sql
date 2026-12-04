-- Remove duplicate memberships before adding the unique index: for each
-- (group, user) keep only the earliest row, since join order decides who
-- inherits ownership. Duplicate rows carry no other data.
DELETE `d` FROM `group_has_users` AS `d`
JOIN `group_has_users` AS `k`
  ON `k`.`group_id` = `d`.`group_id`
 AND `k`.`user_id` = `d`.`user_id`
 AND (`k`.`created_at` < `d`.`created_at`
      OR (`k`.`created_at` = `d`.`created_at` AND `k`.`id` < `d`.`id`));

-- CreateIndex
CREATE UNIQUE INDEX `group_has_users_group_user_unique` ON `group_has_users`(`group_id`, `user_id`);
