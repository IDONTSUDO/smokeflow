ALTER TABLE "TableVisit" ADD COLUMN "timerName" VARCHAR(80),
  ADD COLUMN "timerComment" VARCHAR(300);
CREATE TABLE "TimerTemplate" (
  "id" SERIAL PRIMARY KEY,
  "name" VARCHAR(80) NOT NULL,
  "minutes" INTEGER NOT NULL CHECK ("minutes" BETWEEN 1 AND 120)
);
CREATE UNIQUE INDEX "TimerTemplate_name_minutes_key" ON "TimerTemplate" (lower("name"), "minutes");
INSERT INTO "TimerTemplate" ("name", "minutes") VALUES
  ('Принять заказ', 5), ('Проверить угли', 10), ('Принести счёт', 1);
