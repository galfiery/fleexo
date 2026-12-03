-- DropIndex
DROP INDEX `verification_token_unique_idx` ON `email_verification_tokens`;

-- AlterTable
ALTER TABLE `email_verification_tokens` ADD COLUMN `attempts` TINYINT NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX `email_verification_tokens_email_idx` ON `email_verification_tokens`(`email`);
