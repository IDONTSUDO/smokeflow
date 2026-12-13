CREATE TABLE "Recipe" (
  "id" SERIAL PRIMARY KEY,
  "name" VARCHAR(200) NOT NULL CHECK (length(trim("name")) > 0)
);

CREATE TABLE "RecipeComponent" (
  "recipeId" INTEGER NOT NULL REFERENCES "Recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "storageId" INTEGER NOT NULL REFERENCES "Storage"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "quantity" DECIMAL(16,6) NOT NULL CHECK ("quantity" > 0),
  PRIMARY KEY ("recipeId", "storageId")
);
CREATE INDEX "RecipeComponent_storageId_idx" ON "RecipeComponent" ("storageId");
