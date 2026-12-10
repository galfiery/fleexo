-- The built-in categories every user sees (owner_id and wallet_id null). The
-- app translates them by code (pages.expenses.categories.<code>), and NONE is
-- where transactions go when their category is deleted. Seeded only when
-- there are no built-in categories yet, as in a fresh local database: one
-- that already holds them is left as it is.
INSERT INTO `expense_categories` (`id`, `code`, `description`, `owner_id`, `wallet_id`, `icon`, `color`, `is_income`, `created_at`, `updated_at`)
SELECT UUID(), seed.code, seed.description, NULL, NULL, seed.icon, seed.color, seed.is_income, NOW(), NOW()
FROM (
  SELECT 'FOOD' AS code, 'Groceries' AS description, '🛒' AS icon, '#4CAF50' AS color, 0 AS is_income
  UNION ALL SELECT 'TRANS', 'Transport', '🚌', '#2196F3', 0
  UNION ALL SELECT 'HOME', 'Home', '🏠', '#795548', 0
  UNION ALL SELECT 'SHOP', 'Shopping', '🛍️', '#E91E63', 0
  UNION ALL SELECT 'FUN', 'Entertainment', '🎉', '#9C27B0', 0
  UNION ALL SELECT 'GAS', 'Fuel', '⛽', '#FF9800', 0
  UNION ALL SELECT 'CLOTHES', 'Clothing', '👕', '#00BCD4', 0
  UNION ALL SELECT 'HOTEL', 'Hotel', '🏨', '#3F51B5', 0
  UNION ALL SELECT 'SAVI', 'Savings', '🐷', '#8BC34A', 0
  UNION ALL SELECT 'SUBS', 'Subscriptions', '🔁', '#673AB7', 0
  UNION ALL SELECT 'NONE', 'Other', '📦', '#9E9E9E', 0
  UNION ALL SELECT 'INCOME', 'Income', '💰', '#009688', 1
) AS seed
WHERE NOT EXISTS (
  SELECT 1 FROM `expense_categories` WHERE `owner_id` IS NULL
);
