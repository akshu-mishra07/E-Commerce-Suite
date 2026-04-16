import { Router, type IRouter } from "express";
import { db, ordersTable, orderItemsTable, productsTable, usersTable, categoriesTable } from "@workspace/db";
import { eq, sql, desc, gte, and } from "drizzle-orm";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

router.get("/dashboard/summary", requireAdmin, async (_req, res): Promise<void> => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [totalRevenue] = await db
    .select({ sum: sql<number>`coalesce(sum(total_amount::numeric), 0)::float` })
    .from(ordersTable)
    .where(eq(ordersTable.paymentStatus, "paid"));

  const [totalOrders] = await db.select({ count: sql<number>`count(*)::int` }).from(ordersTable);
  const [totalProducts] = await db.select({ count: sql<number>`count(*)::int` }).from(productsTable);
  const [totalUsers] = await db.select({ count: sql<number>`count(*)::int` }).from(usersTable);

  const [pendingOrders] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(ordersTable)
    .where(eq(ordersTable.status, "pending"));

  const [completedOrders] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(ordersTable)
    .where(eq(ordersTable.status, "delivered"));

  const [revenueThisMonth] = await db
    .select({ sum: sql<number>`coalesce(sum(total_amount::numeric), 0)::float` })
    .from(ordersTable)
    .where(gte(ordersTable.createdAt, startOfMonth));

  const [ordersThisMonth] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(ordersTable)
    .where(gte(ordersTable.createdAt, startOfMonth));

  res.json({
    totalRevenue: totalRevenue?.sum ?? 0,
    totalOrders: totalOrders?.count ?? 0,
    totalProducts: totalProducts?.count ?? 0,
    totalUsers: totalUsers?.count ?? 0,
    pendingOrders: pendingOrders?.count ?? 0,
    completedOrders: completedOrders?.count ?? 0,
    revenueThisMonth: revenueThisMonth?.sum ?? 0,
    ordersThisMonth: ordersThisMonth?.count ?? 0,
  });
});

router.get("/dashboard/recent-orders", requireAdmin, async (_req, res): Promise<void> => {
  const orders = await db
    .select({ order: ordersTable, user: usersTable })
    .from(ordersTable)
    .leftJoin(usersTable, eq(ordersTable.userId, usersTable.id))
    .orderBy(desc(ordersTable.createdAt))
    .limit(10);

  const ordersWithItems = await Promise.all(
    orders.map(async (row) => {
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
        items: items.map((i) => ({
          id: i.id,
          productId: i.productId,
          productName: i.productName,
          productImage: i.productImage,
          price: Number(i.price),
          quantity: i.quantity,
          subtotal: Number(i.price) * i.quantity,
        })),
        createdAt: row.order.createdAt.toISOString(),
        updatedAt: row.order.updatedAt.toISOString(),
      };
    })
  );

  res.json(ordersWithItems);
});

router.get("/dashboard/top-products", requireAdmin, async (_req, res): Promise<void> => {
  const topProducts = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      imageUrl: productsTable.imageUrl,
      totalSold: sql<number>`coalesce(sum(oi.quantity), 0)::int`,
      revenue: sql<number>`coalesce(sum(oi.quantity * oi.price::numeric), 0)::float`,
    })
    .from(productsTable)
    .leftJoin(orderItemsTable, eq(orderItemsTable.productId, productsTable.id))
    .groupBy(productsTable.id, productsTable.name, productsTable.imageUrl)
    .orderBy(desc(sql`sum(oi.quantity)`))
    .limit(10);

  res.json(topProducts);
});

router.get("/dashboard/sales-by-category", requireAdmin, async (_req, res): Promise<void> => {
  const sales = await db
    .select({
      categoryId: categoriesTable.id,
      categoryName: categoriesTable.name,
      totalSales: sql<number>`coalesce(sum(oi.quantity * oi.price::numeric), 0)::float`,
      orderCount: sql<number>`count(distinct oi.order_id)::int`,
    })
    .from(categoriesTable)
    .leftJoin(productsTable, eq(productsTable.categoryId, categoriesTable.id))
    .leftJoin(orderItemsTable, eq(orderItemsTable.productId, productsTable.id))
    .groupBy(categoriesTable.id, categoriesTable.name)
    .orderBy(desc(sql`sum(oi.quantity * oi.price::numeric)`));

  const uncategorized = await db
    .select({
      totalSales: sql<number>`coalesce(sum(oi.quantity * oi.price::numeric), 0)::float`,
      orderCount: sql<number>`count(distinct oi.order_id)::int`,
    })
    .from(productsTable)
    .leftJoin(orderItemsTable, eq(orderItemsTable.productId, productsTable.id))
    .where(sql`${productsTable.categoryId} IS NULL`);

  const allSales = [
    ...sales,
    ...(uncategorized[0]?.totalSales > 0
      ? [{ categoryId: null, categoryName: "Uncategorized", ...uncategorized[0] }]
      : []),
  ];

  res.json(allSales);
});

router.get("/dashboard/revenue-timeseries", requireAdmin, async (req, res): Promise<void> => {
  const days = Number(req.query.days ?? 30);
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const rows = await db
    .select({
      date: sql<string>`DATE(created_at AT TIME ZONE 'Asia/Kolkata')::text`,
      revenue: sql<number>`coalesce(sum(total_amount::numeric), 0)::float`,
      orders: sql<number>`count(*)::int`,
    })
    .from(ordersTable)
    .where(gte(ordersTable.createdAt, startDate))
    .groupBy(sql`DATE(created_at AT TIME ZONE 'Asia/Kolkata')`)
    .orderBy(sql`DATE(created_at AT TIME ZONE 'Asia/Kolkata')`);

  // Fill missing dates with zero
  const dataMap = new Map(rows.map(r => [r.date, { revenue: r.revenue, orders: r.orders }]));
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateKey = d.toISOString().slice(0, 10);
    const entry = dataMap.get(dateKey);
    result.push({ date: dateKey, revenue: entry?.revenue ?? 0, orders: entry?.orders ?? 0, label: d.toLocaleDateString("en-IN", { month: "short", day: "numeric" }) });
  }

  res.json(result);
});

export default router;
