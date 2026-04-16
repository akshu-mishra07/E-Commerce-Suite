import { Router, type IRouter } from "express";
import { db, ordersTable, orderItemsTable, cartItemsTable, productsTable, usersTable, couponUsesTable, couponsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import {
  CreateOrderBody,
  GetOrderParams,
  UpdateOrderStatusParams,
  UpdateOrderStatusBody,
  ListOrdersQueryParams,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin } from "../lib/auth";
import { createNotification } from "./notifications";

const router: IRouter = Router();

async function buildOrder(orderId: number) {
  const [order] = await db
    .select({ order: ordersTable, user: usersTable })
    .from(ordersTable)
    .leftJoin(usersTable, eq(ordersTable.userId, usersTable.id))
    .where(eq(ordersTable.id, orderId))
    .limit(1);

  if (!order) return null;

  const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, orderId));

  return {
    id: order.order.id,
    userId: order.order.userId,
    userName: order.user?.name ?? "",
    userEmail: order.user?.email ?? "",
    status: order.order.status,
    paymentStatus: order.order.paymentStatus,
    paymentMethod: order.order.paymentMethod,
    totalAmount: Number(order.order.totalAmount),
    shippingAddress: order.order.shippingAddress,
    razorpayOrderId: order.order.razorpayOrderId,
    couponCode: order.order.couponCode ?? null,
    discount: order.order.discount ? Number(order.order.discount) : 0,
    trackingNumber: order.order.trackingNumber ?? null,
    trackingCarrier: order.order.trackingCarrier ?? null,
    estimatedDelivery: order.order.estimatedDelivery?.toISOString() ?? null,
    trackingEvents: (order.order.trackingEvents as any[]) ?? [],
    items: items.map((i) => ({
      id: i.id,
      productId: i.productId,
      productName: i.productName,
      productImage: i.productImage,
      price: Number(i.price),
      quantity: i.quantity,
      subtotal: Number(i.price) * i.quantity,
    })),
    createdAt: order.order.createdAt.toISOString(),
    updatedAt: order.order.updatedAt.toISOString(),
  };
}

router.get("/orders", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListOrdersQueryParams.safeParse(req.query);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const { status, page = 1, limit = 20 } = parsed.data;
  const isAdmin = req.user!.role === "admin";
  const offset = ((page as number) - 1) * (limit as number);

  const filters = [];
  if (!isAdmin) filters.push(eq(ordersTable.userId, req.user!.id));
  if (status) filters.push(eq(ordersTable.status, status));

  const whereClause = filters.length > 0 ? and(...filters) : undefined;

  const ordersList = await db
    .select({ order: ordersTable, user: usersTable })
    .from(ordersTable)
    .leftJoin(usersTable, eq(ordersTable.userId, usersTable.id))
    .where(whereClause)
    .orderBy(desc(ordersTable.createdAt))
    .limit(limit as number)
    .offset(offset);

  const ordersWithItems = await Promise.all(
    ordersList.map(async (row) => {
      const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, row.order.id));
      return {
        id: row.order.id,
        userId: row.order.userId,
        userName: row.user?.name ?? "",
        status: row.order.status,
        paymentStatus: row.order.paymentStatus,
        paymentMethod: row.order.paymentMethod,
        totalAmount: Number(row.order.totalAmount),
        shippingAddress: row.order.shippingAddress,
        razorpayOrderId: row.order.razorpayOrderId,
        couponCode: row.order.couponCode ?? null,
        discount: row.order.discount ? Number(row.order.discount) : 0,
        items: items.map((i) => ({
          id: i.id, productId: i.productId, productName: i.productName,
          productImage: i.productImage, price: Number(i.price),
          quantity: i.quantity, subtotal: Number(i.price) * i.quantity,
        })),
        createdAt: row.order.createdAt.toISOString(),
        updatedAt: row.order.updatedAt.toISOString(),
      };
    })
  );

  res.json({ orders: ordersWithItems, total: ordersWithItems.length, page: page as number, limit: limit as number });
});

router.post("/orders", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const cartItems = await db
    .select({ cartItem: cartItemsTable, product: productsTable })
    .from(cartItemsTable)
    .innerJoin(productsTable, eq(cartItemsTable.productId, productsTable.id))
    .where(eq(cartItemsTable.userId, req.user!.id));

  if (cartItems.length === 0) { res.status(400).json({ error: "Cart is empty" }); return; }

  const subtotal = cartItems.reduce((sum, row) => sum + Number(row.product.price) * row.cartItem.quantity, 0);

  let discount = 0;
  let couponCode: string | null = null;
  let couponId: number | null = null;

  if (parsed.data.couponCode) {
    const [coupon] = await db.select().from(couponsTable).where(eq(couponsTable.code, parsed.data.couponCode.toUpperCase())).limit(1);
    if (coupon && coupon.isActive) {
      discount = coupon.type === "percent"
        ? Math.min(subtotal * (Number(coupon.value) / 100), subtotal)
        : Math.min(Number(coupon.value), subtotal);
      couponCode = coupon.code;
      couponId = coupon.id;
    }
  }

  const totalAmount = Math.max(0, subtotal - discount);

  const [order] = await db.insert(ordersTable).values({
    userId: req.user!.id,
    totalAmount: String(totalAmount),
    shippingAddress: parsed.data.shippingAddress,
    paymentMethod: parsed.data.paymentMethod,
    couponCode,
    discount: String(discount),
  }).returning();

  await db.insert(orderItemsTable).values(
    cartItems.map((row) => ({
      orderId: order.id, productId: row.cartItem.productId,
      productName: row.product.name, productImage: row.product.imageUrl,
      price: String(Number(row.product.price)), quantity: row.cartItem.quantity,
    }))
  );

  // Record coupon use
  if (couponId) {
    await db.insert(couponUsesTable).values({ couponId, userId: req.user!.id, orderId: order.id });
    await db.update(couponsTable).set({ usedCount: couponId }).where(eq(couponsTable.id, couponId));
  }

  // Clear cart
  await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, req.user!.id));

  // Send notification
  await createNotification(req.user!.id, "order", "Order Placed!", `Your order #${order.id} for ₹${totalAmount.toLocaleString("en-IN")} has been placed.`, `/orders/${order.id}`);

  const fullOrder = await buildOrder(order.id);
  res.status(201).json(fullOrder);
});

router.get("/orders/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const order = await buildOrder(params.data.id);
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  if (req.user!.role !== "admin" && order.userId !== req.user!.id) { res.status(403).json({ error: "Forbidden" }); return; }

  res.json(order);
});

router.patch("/orders/:id/tracking", requireAdmin, async (req, res): Promise<void> => {
  const orderId = Number(req.params.id);
  if (isNaN(orderId)) { res.status(400).json({ error: "Invalid order ID" }); return; }

  const { trackingNumber, trackingCarrier, estimatedDelivery, eventStatus, eventLocation, eventDescription } = req.body;

  const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, orderId)).limit(1);
  if (!existing) { res.status(404).json({ error: "Order not found" }); return; }

  const currentEvents: any[] = (existing.trackingEvents as any[]) ?? [];
  const newEvents = [...currentEvents];

  if (eventStatus && eventDescription) {
    newEvents.push({
      timestamp: new Date().toISOString(),
      status: eventStatus,
      location: eventLocation ?? "",
      description: eventDescription,
    });
  }

  const updates: Record<string, any> = {};
  if (trackingNumber !== undefined) updates.trackingNumber = trackingNumber;
  if (trackingCarrier !== undefined) updates.trackingCarrier = trackingCarrier;
  if (estimatedDelivery !== undefined) updates.estimatedDelivery = estimatedDelivery ? new Date(estimatedDelivery) : null;
  updates.trackingEvents = newEvents;

  await db.update(ordersTable).set(updates).where(eq(ordersTable.id, orderId));

  // Notify user
  const msg = trackingNumber
    ? `Your order #${orderId} has a tracking number: ${trackingNumber}${trackingCarrier ? ` via ${trackingCarrier}` : ""}.`
    : `Your order #${orderId} has a new tracking update.`;
  await createNotification(existing.userId, "shipping", "Tracking Update", msg, `/orders/${orderId}`);

  const fullOrder = await buildOrder(orderId);
  res.json(fullOrder);
});

router.patch("/orders/:id/status", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateOrderStatusParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateOrderStatusBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [order] = await db.update(ordersTable).set({ status: parsed.data.status }).where(eq(ordersTable.id, params.data.id)).returning();
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }

  const statusMessages: Record<string, string> = {
    confirmed: "Your order has been confirmed!",
    shipped: "Your order has been shipped and is on its way.",
    delivered: "Your order has been delivered. Enjoy your purchase!",
    cancelled: "Your order has been cancelled.",
  };
  if (statusMessages[parsed.data.status]) {
    await createNotification(order.userId, parsed.data.status === "cancelled" ? "warning" : "success", "Order Update", statusMessages[parsed.data.status]!, `/orders/${order.id}`);
  }

  const fullOrder = await buildOrder(order.id);
  res.json(fullOrder);
});

export default router;
