CREATE TABLE IF NOT EXISTS "public"."StorageAttachment" (
    "storageId" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    CONSTRAINT "StorageAttachment_pkey" PRIMARY KEY ("storageId", "kind"),
    CONSTRAINT "StorageAttachment_storageId_fkey" FOREIGN KEY ("storageId")
        REFERENCES "public"."Storage"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
