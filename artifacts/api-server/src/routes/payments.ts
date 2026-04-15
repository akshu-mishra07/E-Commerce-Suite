import { Router, type IRouter } from "express";
import Razorpay from "razorpay";
import crypto from "crypto";
import { db, ordersTable, cartItemsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreatePaymentOrderBody, VerifyPaymentBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return null;
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

router.post("/payments/create-order", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreatePaymentOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const razorpay = getRazorpay();
  const keyId = process.env.RAZORPAY_KEY_ID ?? "";

  if (!razorpay || !keyId) {
    const razorpayOrderId = `demo_${Date.now()}`;
    await db.update(ordersTable).set({ razorpayOrderId }).where(eq(ordersTable.id, parsed.data.orderId));
    res.json({
      razorpayOrderId,
      amount: parsed.data.amount * 100,
      currency: "INR",
      keyId: "demo_key",
    });
    return;
  }

  try {
    const order = await razorpay.orders.create({
      amount: Math.round(parsed.data.amount * 100),
      currency: "INR",
      receipt: `order_${parsed.data.orderId}`,
    });

    await db.update(ordersTable).set({ razorpayOrderId: order.id }).where(eq(ordersTable.id, parsed.data.orderId));

    res.json({
      razorpayOrderId: order.id,
      amount: Number(order.amount),
      currency: order.currency,
      keyId,
    });
  } catch (err) {
    logger.error({ err }, "Razorpay order creation failed");
    res.status(500).json({ error: "Payment order creation failed" });
  }
});

router.post("/payments/verify", requireAuth, async (req, res): Promise<void> => {
  const parsed = VerifyPaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId } = parsed.data;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (keySecret) {
    const body = `${razorpayOrderId}|${razorpayPaymentId}`;
    const expected = crypto.createHmac("sha256", keySecret).update(body).digest("hex");
    if (expected !== razorpaySignature) {
      res.status(400).json({ error: "Invalid payment signature" });
      return;
    }
  }

  const [order] = await db
    .update(ordersTable)
    .set({
      paymentStatus: "paid",
      status: "confirmed",
      razorpayPaymentId,
    })
    .where(eq(ordersTable.id, orderId))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, order.userId));

  const fullOrder = {
    id: order.id,
    userId: order.userId,
    userName: "",
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    totalAmount: Number(order.totalAmount),
    shippingAddress: order.shippingAddress,
    razorpayOrderId: order.razorpayOrderId,
    items: [],
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };

  res.json({ success: true, order: fullOrder });
});

export default router;
