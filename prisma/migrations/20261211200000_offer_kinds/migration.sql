-- Offer kinds, scope and options. Existing offers keep their behaviour:
-- QUANTITY_PERCENT on the selected products.
CREATE TYPE "OfferKind" AS ENUM ('QUANTITY_PERCENT', 'CHEAPEST_DISCOUNT', 'BUNDLE_PRICE', 'SPEND_DISCOUNT');
CREATE TYPE "OfferScope" AS ENUM ('ALL', 'CATEGORIES', 'PRODUCTS');

ALTER TABLE "Offer"
  ADD COLUMN "name" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "kind" "OfferKind" NOT NULL DEFAULT 'QUANTITY_PERCENT',
  ADD COLUMN "scope" "OfferScope" NOT NULL DEFAULT 'PRODUCTS',
  ADD COLUMN "rewardQuantity" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "amount" DECIMAL(12,2),
  ADD COLUMN "minSubtotal" DECIMAL(12,2),
  ADD COLUMN "maxApplications" INTEGER,
  ADD COLUMN "combinesWithCoupon" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "startsAt" TIMESTAMP(3),
  ADD COLUMN "endsAt" TIMESTAMP(3),
  ALTER COLUMN "minQuantity" SET DEFAULT 2,
  ALTER COLUMN "percent" SET DEFAULT 0;

CREATE TABLE "OfferCategory" (
    "offerId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,

    CONSTRAINT "OfferCategory_pkey" PRIMARY KEY ("offerId","categoryId")
);

CREATE INDEX "OfferCategory_categoryId_idx" ON "OfferCategory"("categoryId");

ALTER TABLE "OfferCategory" ADD CONSTRAINT "OfferCategory_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "Offer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OfferCategory" ADD CONSTRAINT "OfferCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Order" ADD COLUMN "offerSummary" TEXT;
