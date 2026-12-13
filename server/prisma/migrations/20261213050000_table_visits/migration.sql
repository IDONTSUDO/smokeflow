-- AlterTable
ALTER TABLE "public"."Storage" ALTER COLUMN "actualBalance" SET DATA TYPE DECIMAL(16,6);

-- CreateTable
CREATE TABLE "public"."TableVisit" (
    "id" SERIAL NOT NULL,
    "floor" INTEGER NOT NULL,
    "tableId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "activeKey" TEXT,
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "TableVisit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ShiftOrder" (
    "id" SERIAL NOT NULL,
    "visitId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "waiterId" INTEGER NOT NULL,
    "lines" JSONB NOT NULL,
    "requestId" UUID NOT NULL,

    CONSTRAINT "ShiftOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."_ClientToShiftOrder" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_ClientToShiftOrder_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "TableVisit_activeKey_key" ON "public"."TableVisit"("activeKey");

-- CreateIndex
CREATE UNIQUE INDEX "ShiftOrder_requestId_key" ON "public"."ShiftOrder"("requestId");

-- CreateIndex
CREATE INDEX "ShiftOrder_visitId_idx" ON "public"."ShiftOrder"("visitId");

-- CreateIndex
CREATE INDEX "_ClientToShiftOrder_B_index" ON "public"."_ClientToShiftOrder"("B");

-- AddForeignKey
ALTER TABLE "public"."ShiftOrder" ADD CONSTRAINT "ShiftOrder_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "public"."TableVisit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_ClientToShiftOrder" ADD CONSTRAINT "_ClientToShiftOrder_A_fkey" FOREIGN KEY ("A") REFERENCES "public"."Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_ClientToShiftOrder" ADD CONSTRAINT "_ClientToShiftOrder_B_fkey" FOREIGN KEY ("B") REFERENCES "public"."ShiftOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

