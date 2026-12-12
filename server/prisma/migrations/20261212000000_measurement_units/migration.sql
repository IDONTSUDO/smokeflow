CREATE TABLE "MeasurementUnit" (
    "id" SERIAL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "key" TEXT NOT NULL UNIQUE
);

INSERT INTO "MeasurementUnit" ("name", "key")
SELECT MIN(trim("unitsOfMeasurement")), lower(trim("unitsOfMeasurement"))
FROM "Storage"
WHERE length(trim("unitsOfMeasurement")) BETWEEN 1 AND 50
GROUP BY lower(trim("unitsOfMeasurement"));
