CREATE TABLE "UserSettings" (
    "userId" INTEGER NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "building" JSONB NOT NULL,
    CONSTRAINT "UserSettings_pkey" PRIMARY KEY ("userId"),
    CONSTRAINT "UserSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
