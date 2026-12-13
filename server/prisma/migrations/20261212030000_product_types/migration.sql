CREATE TABLE "ProductType" (
    "id" SERIAL PRIMARY KEY,
    "name" TEXT NOT NULL UNIQUE,
    "key" TEXT NOT NULL UNIQUE
);

ALTER TABLE "Storage" ADD COLUMN "productType" TEXT,
  ADD CONSTRAINT "Storage_productType_fkey" FOREIGN KEY ("productType")
  REFERENCES "ProductType"("name") ON DELETE SET NULL ON UPDATE CASCADE;
