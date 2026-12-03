-- Baseline: the schema production already had when Prisma Migrate was adopted.
-- Never edit. Existing databases mark it as applied instead of running it (see README).

CREATE TABLE `currencies` (
  `id` char(36) NOT NULL,
  `code` varchar(45) NOT NULL,
  `description` varchar(45) NOT NULL,
  `created_at` timestamp NOT NULL,
  `updated_at` timestamp NOT NULL,
  `symbol` char(10) NOT NULL,
  `priority` int DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `email_verification_tokens` (
  `id` char(36) NOT NULL,
  `email` varchar(255) NOT NULL,
  `token` varchar(6) NOT NULL,
  `expires_at` timestamp NOT NULL,
  `created_at` timestamp NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `verification_token_unique_idx` (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `migrations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `timestamp` bigint NOT NULL,
  `name` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `user_settings` (
  `id` char(36) NOT NULL,
  `weekly_budget` decimal(10,2) NOT NULL,
  `monthly_budget` decimal(10,2) NOT NULL,
  `yearly_budget` decimal(10,2) NOT NULL,
  `created_at` timestamp NOT NULL,
  `updated_at` timestamp NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `users` (
  `id` char(36) NOT NULL,
  `alias` varchar(200) DEFAULT NULL,
  `first_name` varchar(150) NOT NULL,
  `last_name` varchar(150) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL,
  `updated_at` timestamp NOT NULL,
  `is_active` tinyint NOT NULL,
  `currency_id` char(36) NOT NULL,
  `google_id` varchar(255) DEFAULT NULL,
  `apple_id` varchar(255) DEFAULT NULL,
  `app_version` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `user_currency_fk` (`currency_id`),
  CONSTRAINT `user_currency_fk` FOREIGN KEY (`currency_id`) REFERENCES `currencies` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `groups` (
  `id` char(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `icon` varchar(191) NOT NULL,
  `color` varchar(25) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL,
  `updated_at` timestamp NOT NULL,
  `owner_id` char(36) NOT NULL,
  `currency_id` char(36) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `user_group_fk_idx` (`owner_id`),
  KEY `group_currency_fk` (`currency_id`),
  CONSTRAINT `group_currency_fk` FOREIGN KEY (`currency_id`) REFERENCES `currencies` (`id`),
  CONSTRAINT `user_group_fk` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `notifications` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `type` varchar(50) NOT NULL,
  `params` json DEFAULT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `read_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL,
  PRIMARY KEY (`id`),
  KEY `notifications_user_unread_idx` (`user_id`,`is_read`),
  KEY `notifications_user_created_idx` (`user_id`,`created_at`),
  CONSTRAINT `notifications_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `password_reset_tokens` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `token` char(36) NOT NULL,
  `expires_at` timestamp NOT NULL,
  `used` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token_unique_idx` (`token`),
  KEY `user_reset_token_fk_idx` (`user_id`),
  CONSTRAINT `user_reset_token_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `subscriptions` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `status` varchar(255) NOT NULL,
  `started_at` timestamp NOT NULL,
  `canceled_at` timestamp NULL DEFAULT NULL,
  `last_event_at` timestamp NULL DEFAULT NULL,
  `current_period_end` timestamp NOT NULL,
  `payment_provider` varchar(255) NOT NULL,
  `provider_sub_id` varchar(255) NOT NULL,
  `provider_app_user_id` varchar(255) DEFAULT NULL,
  `store` varchar(20) DEFAULT NULL,
  `environment` varchar(20) DEFAULT NULL,
  `billing_period` varchar(10) DEFAULT NULL,
  `price` decimal(10,2) DEFAULT NULL,
  `currency` varchar(3) DEFAULT NULL,
  `created_at` timestamp NOT NULL,
  `updated_at` timestamp NOT NULL,
  `plan_id` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_subscriptions_user_id` (`user_id`),
  UNIQUE KEY `subscriptions_user_unique` (`user_id`),
  CONSTRAINT `fk_subscriptions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `wallets` (
  `id` char(36) NOT NULL,
  `title` varchar(255) NOT NULL,
  `is_default` tinyint(1) NOT NULL DEFAULT '0',
  `owner_id` char(36) NOT NULL,
  `created_at` timestamp NOT NULL,
  `updated_at` timestamp NOT NULL,
  PRIMARY KEY (`id`),
  KEY `wallets_owner_fk` (`owner_id`),
  CONSTRAINT `wallets_owner_fk` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `webhook_events` (
  `id` char(36) NOT NULL,
  `provider` varchar(50) NOT NULL,
  `provider_event_id` varchar(255) NOT NULL,
  `event_type` varchar(100) NOT NULL,
  `raw_app_user_id` varchar(255) DEFAULT NULL,
  `user_id` char(36) DEFAULT NULL,
  `status` varchar(20) NOT NULL,
  `error_message` text,
  `payload` json DEFAULT NULL,
  `created_at` timestamp NOT NULL,
  `processed_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `webhook_events_provider_event_unique` (`provider`,`provider_event_id`),
  KEY `webhook_events_user_id_idx` (`user_id`),
  KEY `webhook_events_status_idx` (`status`),
  CONSTRAINT `webhook_events_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `expense_categories` (
  `id` char(36) NOT NULL,
  `code` varchar(45) NOT NULL,
  `description` varchar(45) NOT NULL,
  `owner_id` char(36) DEFAULT NULL,
  `wallet_id` char(36) DEFAULT NULL,
  `icon` varchar(191) NOT NULL,
  `color` varchar(25) NOT NULL,
  `is_income` tinyint(1) DEFAULT NULL,
  `created_at` timestamp NOT NULL,
  `updated_at` timestamp NOT NULL,
  PRIMARY KEY (`id`),
  KEY `expense_categories_owner_fk` (`owner_id`),
  KEY `expense_categories_wallet_fk` (`wallet_id`),
  CONSTRAINT `expense_categories_owner_fk` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`),
  CONSTRAINT `expense_categories_wallet_fk` FOREIGN KEY (`wallet_id`) REFERENCES `wallets` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `group_has_users` (
  `id` char(36) NOT NULL,
  `group_id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `created_at` timestamp NOT NULL,
  `updated_at` timestamp NOT NULL,
  PRIMARY KEY (`id`),
  KEY `group_fk_idx` (`group_id`),
  KEY `user_fk_idx` (`user_id`),
  CONSTRAINT `group_has_users_group_fk` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`),
  CONSTRAINT `group_has_users_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `budgets` (
  `id` char(36) NOT NULL,
  `owner_id` char(36) NOT NULL,
  `category_id` char(36) NOT NULL,
  `title` varchar(255) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `frequency` varchar(255) NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `type` varchar(255) NOT NULL,
  `day_of_week` tinyint(1) DEFAULT NULL,
  `day_of_month` tinyint DEFAULT NULL,
  `threshold_notified` tinyint(1) NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL,
  `updated_at` timestamp NOT NULL,
  `wallet_id` char(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `budget_owner_fk_idx` (`owner_id`),
  KEY `budget_category_fk_idx` (`category_id`),
  KEY `wallet_budget_fk` (`wallet_id`),
  CONSTRAINT `budget_category_fk` FOREIGN KEY (`category_id`) REFERENCES `expense_categories` (`id`),
  CONSTRAINT `budget_owner_fk` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`),
  CONSTRAINT `wallet_budget_fk` FOREIGN KEY (`wallet_id`) REFERENCES `wallets` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `recurring_transactions` (
  `id` char(36) NOT NULL,
  `owner_id` char(36) NOT NULL,
  `category_id` char(36) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `amount` decimal(10,2) NOT NULL,
  `is_income` tinyint(1) NOT NULL DEFAULT '0',
  `currency_id` char(36) NOT NULL,
  `wallet_id` char(36) DEFAULT NULL,
  `group_id` char(36) DEFAULT NULL,
  `budget_id` char(36) DEFAULT NULL,
  `frequency` varchar(20) NOT NULL,
  `start_date` date NOT NULL,
  `next_occurrence_date` date NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL,
  `updated_at` timestamp NOT NULL,
  PRIMARY KEY (`id`),
  KEY `recurring_owner_fk_idx` (`owner_id`),
  KEY `recurring_category_fk_idx` (`category_id`),
  KEY `recurring_currency_fk_idx` (`currency_id`),
  KEY `recurring_wallet_fk_idx` (`wallet_id`),
  KEY `recurring_group_fk_idx` (`group_id`),
  KEY `recurring_budget_fk_idx` (`budget_id`),
  KEY `recurring_due_idx` (`is_active`,`next_occurrence_date`),
  CONSTRAINT `recurring_budget_fk` FOREIGN KEY (`budget_id`) REFERENCES `budgets` (`id`),
  CONSTRAINT `recurring_category_fk` FOREIGN KEY (`category_id`) REFERENCES `expense_categories` (`id`),
  CONSTRAINT `recurring_currency_fk` FOREIGN KEY (`currency_id`) REFERENCES `currencies` (`id`),
  CONSTRAINT `recurring_group_fk` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`),
  CONSTRAINT `recurring_owner_fk` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`),
  CONSTRAINT `recurring_wallet_fk` FOREIGN KEY (`wallet_id`) REFERENCES `wallets` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `expenses` (
  `id` char(36) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `owner_id` char(36) NOT NULL,
  `category_id` char(36) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `is_income` tinyint(1) DEFAULT NULL,
  `wallet_id` char(36) DEFAULT NULL,
  `currency_id` char(36) NOT NULL,
  `date` date NOT NULL,
  `group_id` char(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL,
  `updated_at` timestamp NOT NULL,
  `is_recurrent` tinyint(1) NOT NULL,
  `recurring_transaction_id` char(36) DEFAULT NULL,
  `budget_id` char(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `expense_recurring_occurrence_unique` (`recurring_transaction_id`,`date`),
  KEY `owner_fk_idx` (`owner_id`),
  KEY `category_fk_idx` (`category_id`),
  KEY `currency_fk_idx` (`currency_id`),
  KEY `group_fk_idx` (`group_id`),
  KEY `expenses_wallet_fk` (`wallet_id`),
  KEY `expense_budget_fk` (`budget_id`),
  CONSTRAINT `expense_budget_fk` FOREIGN KEY (`budget_id`) REFERENCES `budgets` (`id`),
  CONSTRAINT `expense_category_fk` FOREIGN KEY (`category_id`) REFERENCES `expense_categories` (`id`),
  CONSTRAINT `expense_currency_fk` FOREIGN KEY (`currency_id`) REFERENCES `currencies` (`id`),
  CONSTRAINT `expense_group_fk` FOREIGN KEY (`group_id`) REFERENCES `groups` (`id`),
  CONSTRAINT `expense_owner_fk` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`),
  CONSTRAINT `expense_recurring_fk` FOREIGN KEY (`recurring_transaction_id`) REFERENCES `recurring_transactions` (`id`),
  CONSTRAINT `expenses_wallet_fk` FOREIGN KEY (`wallet_id`) REFERENCES `wallets` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `expense_has_users` (
  `id` char(36) NOT NULL,
  `expense_id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `created_at` timestamp NOT NULL,
  `updated_at` timestamp NOT NULL,
  PRIMARY KEY (`id`),
  KEY `expense_fk_idx` (`expense_id`),
  KEY `user_fk_idx` (`user_id`),
  CONSTRAINT `expense_has_users_expense_id_fk` FOREIGN KEY (`expense_id`) REFERENCES `expenses` (`id`),
  CONSTRAINT `expense_has_users_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
