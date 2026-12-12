CREATE TABLE "public"."MessengerIntegration" (
    "provider" TEXT NOT NULL,
    "token" TEXT NOT NULL DEFAULT '',
    "chatId" TEXT NOT NULL DEFAULT '',
    CONSTRAINT "MessengerIntegration_pkey" PRIMARY KEY ("provider")
);
