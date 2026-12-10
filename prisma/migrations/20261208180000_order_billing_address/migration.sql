-- Billing address; null means "same as the delivery address".
ALTER TABLE "Order" ADD COLUMN "billingName" TEXT,
ADD COLUMN "billingCity" TEXT,
ADD COLUMN "billingDistrict" TEXT,
ADD COLUMN "billingAddressLine" TEXT,
ADD COLUMN "billingPostalCode" TEXT;
