ALTER TABLE "Client"
    ALTER COLUMN "phone" DROP NOT NULL,
    ALTER COLUMN "fullName" DROP NOT NULL,
    ADD COLUMN "isTelegrammMessengerIntegrate" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "isMaxMessengerIntegrate" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "isBlockMessages" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "userIsBlockBotTelegramm" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "userIsBlockBotMax" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "username" TEXT,
    ADD COLUMN "telegrammMessengerUserName" TEXT,
    ADD COLUMN "maxMessengerUserName" TEXT;
