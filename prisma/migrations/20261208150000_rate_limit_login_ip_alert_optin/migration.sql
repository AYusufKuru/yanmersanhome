-- AlterTable
ALTER TABLE "LoginAttempt" ADD COLUMN     "ip" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "StockAlert" ADD COLUMN     "confirmToken" TEXT,
ADD COLUMN     "confirmedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "RateLimitHit" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RateLimitHit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RateLimitHit_key_createdAt_idx" ON "RateLimitHit"("key", "createdAt");

-- CreateIndex
CREATE INDEX "RateLimitHit_createdAt_idx" ON "RateLimitHit"("createdAt");

-- CreateIndex
CREATE INDEX "LoginAttempt_ip_success_createdAt_idx" ON "LoginAttempt"("ip", "success", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "StockAlert_confirmToken_key" ON "StockAlert"("confirmToken");


-- Sign-ups made before the opt-in existed were given through the same form.
UPDATE "StockAlert" SET "confirmedAt" = "createdAt" WHERE "confirmedAt" IS NULL;
