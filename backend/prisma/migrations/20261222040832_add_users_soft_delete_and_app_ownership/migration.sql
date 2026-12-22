-- AlterTable
ALTER TABLE `apps` ADD COLUMN `deletedAt` DATETIME(3) NULL,
    ADD COLUMN `userId` CHAR(36) NULL;

-- CreateTable
CREATE TABLE `users` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `password` VARCHAR(255) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    INDEX `users_deletedAt_idx`(`deletedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `apps_userId_idx` ON `apps`(`userId`);

-- CreateIndex
CREATE INDEX `apps_deletedAt_idx` ON `apps`(`deletedAt`);

-- AddForeignKey
ALTER TABLE `apps` ADD CONSTRAINT `apps_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
