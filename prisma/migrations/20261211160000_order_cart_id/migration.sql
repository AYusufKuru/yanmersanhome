-- Cart an order came from, so the cart is emptied only after payment.
ALTER TABLE "Order" ADD COLUMN "cartId" TEXT;

CREATE INDEX "Order_cartId_idx" ON "Order"("cartId");
