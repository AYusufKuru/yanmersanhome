-- Price history: the storefront shows an old price only when it is the
-- lowest price of the 30 days before the current one.
CREATE TABLE "ProductPrice" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "price" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductPrice_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ProductPrice_productId_createdAt_idx" ON "ProductPrice"("productId", "createdAt");

ALTER TABLE "ProductPrice" ADD CONSTRAINT "ProductPrice_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Today's prices are the only known history, so no old price is shown until
-- a real price change is recorded.
INSERT INTO "ProductPrice" ("id", "productId", "price", "createdAt")
SELECT 'pp_' || md5("id"), "id", "price", CURRENT_TIMESTAMP
FROM "Product";
