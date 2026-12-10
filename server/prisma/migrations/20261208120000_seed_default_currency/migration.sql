-- New accounts get EUR as their currency (UsersService.saveNewUser), and
-- registration fails if it is missing. Seeds it only into an empty
-- currencies table, as in a fresh local database: one that already holds the
-- currencies is left as it is.
INSERT INTO `currencies` (`id`, `code`, `description`, `symbol`, `priority`, `created_at`, `updated_at`)
SELECT UUID(), 'EUR', 'Euro', '€', 1, NOW(), NOW()
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `currencies`);
