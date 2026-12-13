CREATE TABLE "ProductCategory" (
    "id" SERIAL PRIMARY KEY,
    "name" TEXT NOT NULL UNIQUE,
    "key" TEXT NOT NULL UNIQUE
);

ALTER TABLE "Storage" ADD COLUMN "category" TEXT,
  ADD CONSTRAINT "Storage_category_fkey" FOREIGN KEY ("category")
  REFERENCES "ProductCategory"("name") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "ProductBrand" (
    "id" SERIAL PRIMARY KEY,
    "name" TEXT NOT NULL UNIQUE,
    "key" TEXT NOT NULL UNIQUE
);

ALTER TABLE "Storage" ADD COLUMN "brand" TEXT,
  ADD CONSTRAINT "Storage_brand_fkey" FOREIGN KEY ("brand")
  REFERENCES "ProductBrand"("name") ON DELETE SET NULL ON UPDATE CASCADE;
