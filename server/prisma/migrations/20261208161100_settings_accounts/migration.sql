ALTER TABLE "public"."Settings"
    ADD COLUMN "userId" INTEGER,
    ADD COLUMN "revision" INTEGER NOT NULL DEFAULT 1;

CREATE UNIQUE INDEX "Settings_userId_key" ON "public"."Settings"("userId");

ALTER TABLE "public"."Settings"
    ADD CONSTRAINT "Settings_userId_fkey" FOREIGN KEY ("userId")
    REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Preserve the legacy table even where the previous migration version removed it.
CREATE TABLE IF NOT EXISTS "public"."UserSettings" (
    "userId" INTEGER NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "building" JSONB NOT NULL,
    CONSTRAINT "UserSettings_pkey" PRIMARY KEY ("userId"),
    CONSTRAINT "UserSettings_userId_fkey" FOREIGN KEY ("userId")
        REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

INSERT INTO "public"."Settings" ("userId", "revision", "building")
SELECT "userId", "revision", "building" FROM "public"."UserSettings"
ON CONFLICT ("userId") DO NOTHING;
