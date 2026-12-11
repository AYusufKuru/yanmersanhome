-- Default shipping terms: 70 TL, free from 800 TL. Only fills settings that
-- were never set (fee 0 and no limit); values entered in the admin panel stay.
INSERT INTO "SiteSetting" ("id", "shippingFee", "freeShippingLimit", "updatedAt")
VALUES ('default', 70, 800, NOW())
ON CONFLICT ("id") DO UPDATE
SET "shippingFee" = 70, "freeShippingLimit" = 800, "updatedAt" = NOW()
WHERE "SiteSetting"."shippingFee" = 0
  AND "SiteSetting"."freeShippingLimit" IS NULL;
