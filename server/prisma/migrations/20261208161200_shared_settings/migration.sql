BEGIN;

ALTER TABLE "public"."Settings" ADD COLUMN "scope" TEXT;
CREATE UNIQUE INDEX "Settings_scope_key" ON "public"."Settings"("scope");
ALTER TABLE "public"."Settings"
    ADD CONSTRAINT "Settings_scope_check" CHECK ("scope" IS NULL OR "scope" = 'global');

-- Prefer an existing unowned plan. Otherwise use the most recently inserted account plan.
-- Advance the revision beyond all old plans so already open editors must reload before saving.
UPDATE "public"."Settings"
SET "scope" = 'global',
    "revision" = (SELECT MAX("revision") + 1 FROM "public"."Settings")
WHERE "id" = (
    SELECT "id" FROM "public"."Settings"
    ORDER BY ("userId" IS NULL) DESC, "id" DESC
    LIMIT 1
);

ALTER TABLE "public"."Settings" DROP CONSTRAINT "Settings_userId_fkey";
DROP INDEX "public"."Settings_userId_key";
ALTER TABLE "public"."Settings" DROP COLUMN "userId";

ALTER TABLE "public"."UserSettings" DROP CONSTRAINT "UserSettings_userId_fkey";
ALTER TABLE "public"."UserSettings" RENAME TO "SettingsArchive";
ALTER TABLE "public"."SettingsArchive" RENAME COLUMN "userId" TO "sourceUserId";
ALTER TABLE "public"."SettingsArchive" RENAME CONSTRAINT "UserSettings_pkey" TO "SettingsArchive_pkey";

COMMIT;
