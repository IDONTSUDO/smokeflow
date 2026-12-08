CREATE TABLE IF NOT EXISTS "public"."Settings" (
    "id" SERIAL NOT NULL,
    "building" JSONB NOT NULL,
    CONSTRAINT "Settings_pkey" PRIMARY KEY ("id")
);
