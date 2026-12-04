-- CreateTable
CREATE TABLE `group_invites` (
    `id` CHAR(36) NOT NULL,
    `group_id` CHAR(36) NOT NULL,
    `created_by` CHAR(36) NOT NULL,
    `token_hash` CHAR(64) NOT NULL,
    `expires_at` TIMESTAMP(0) NOT NULL,
    `used_at` TIMESTAMP(0) NULL,
    `used_by` CHAR(36) NULL,
    `revoked_at` TIMESTAMP(0) NULL,
    `created_at` TIMESTAMP(0) NOT NULL,

    UNIQUE INDEX `group_invites_token_hash_unique`(`token_hash`),
    INDEX `group_invites_group_idx`(`group_id`),
    INDEX `group_invites_created_by_idx`(`created_by`),
    INDEX `group_invites_used_by_idx`(`used_by`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- AddForeignKey
ALTER TABLE `group_invites` ADD CONSTRAINT `group_invites_group_fk` FOREIGN KEY (`group_id`) REFERENCES `groups`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `group_invites` ADD CONSTRAINT `group_invites_created_by_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `group_invites` ADD CONSTRAINT `group_invites_used_by_fk` FOREIGN KEY (`used_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;
