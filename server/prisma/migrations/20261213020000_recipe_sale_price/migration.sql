ALTER TABLE "Recipe" ADD COLUMN "salePrice" DECIMAL(12,2) CHECK ("salePrice" >= 0);
