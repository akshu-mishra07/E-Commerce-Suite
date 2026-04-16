import { Router, type IRouter } from "express";
import { db, reviewsTable, productsTable, usersTable } from "@workspace/db";
import { eq, and, desc, avg, count, sql } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/reviews/product/:id", async (req, res): Promise<void> => {
  const productId = Number(req.params.id);
  if (isNaN(productId)) { res.status(400).json({ error: "Invalid product ID" }); return; }

  const reviews = await db
    .select({
      id: reviewsTable.id,
      productId: reviewsTable.productId,
      userId: reviewsTable.userId,
      userName: usersTable.name,
      rating: reviewsTable.rating,
      title: reviewsTable.title,
      body: reviewsTable.body,
      verified: reviewsTable.verified,
      helpful: reviewsTable.helpful,
      createdAt: reviewsTable.createdAt,
    })
    .from(reviewsTable)
    .innerJoin(usersTable, eq(reviewsTable.userId, usersTable.id))
    .where(eq(reviewsTable.productId, productId))
    .orderBy(desc(reviewsTable.createdAt));

  const ratingStats = await db
    .select({
      avg: avg(reviewsTable.rating),
      count: count(),
    })
    .from(reviewsTable)
    .where(eq(reviewsTable.productId, productId));

  const distribution = await db
    .select({ rating: reviewsTable.rating, count: count() })
    .from(reviewsTable)
    .where(eq(reviewsTable.productId, productId))
    .groupBy(reviewsTable.rating);

  res.json({
    reviews: reviews.map(r => ({ ...r, createdAt: r.createdAt.toISOString() })),
    stats: {
      avg: Number(ratingStats[0]?.avg ?? 0),
      count: Number(ratingStats[0]?.count ?? 0),
      distribution: distribution.reduce((acc, d) => { acc[d.rating] = Number(d.count); return acc; }, {} as Record<number, number>),
    },
  });
});

router.get("/admin/reviews", requireAdmin, async (req, res): Promise<void> => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 30);
  const offset = (page - 1) * limit;

  const reviews = await db
    .select({
      id: reviewsTable.id,
      productId: reviewsTable.productId,
      productName: productsTable.name,
      userId: reviewsTable.userId,
      userName: usersTable.name,
      rating: reviewsTable.rating,
      title: reviewsTable.title,
      body: reviewsTable.body,
      verified: reviewsTable.verified,
      helpful: reviewsTable.helpful,
      createdAt: reviewsTable.createdAt,
    })
    .from(reviewsTable)
    .innerJoin(usersTable, eq(reviewsTable.userId, usersTable.id))
    .innerJoin(productsTable, eq(reviewsTable.productId, productsTable.id))
    .orderBy(desc(reviewsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const [totRow] = await db.select({ total: count() }).from(reviewsTable);

  res.json({
    reviews: reviews.map(r => ({ ...r, createdAt: r.createdAt.toISOString() })),
    total: Number(totRow?.total ?? 0),
    page, limit,
  });
});

router.post("/reviews", requireAuth, async (req, res): Promise<void> => {
  const { productId, rating, title, body } = req.body;
  if (!productId || !rating || !body) { res.status(400).json({ error: "productId, rating and body are required" }); return; }
  if (rating < 1 || rating > 5) { res.status(400).json({ error: "Rating must be between 1 and 5" }); return; }

  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, productId)).limit(1);
  if (!product) { res.status(404).json({ error: "Product not found" }); return; }

  const [existing] = await db.select().from(reviewsTable).where(and(eq(reviewsTable.productId, productId), eq(reviewsTable.userId, req.user!.id))).limit(1);
  if (existing) { res.status(409).json({ error: "You have already reviewed this product" }); return; }

  const [review] = await db.insert(reviewsTable).values({
    productId, userId: req.user!.id, rating, title: title ?? "", body,
  }).returning();

  // Recalculate product rating
  const stats = await db.select({ avg: avg(reviewsTable.rating), count: count() }).from(reviewsTable).where(eq(reviewsTable.productId, productId));
  await db.update(productsTable).set({ rating: String(Number(stats[0].avg).toFixed(2)), reviewCount: Number(stats[0].count) }).where(eq(productsTable.id, productId));

  const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, req.user!.id)).limit(1);

  res.status(201).json({ ...review, userName: user?.name ?? "", createdAt: review.createdAt.toISOString() });
});

router.patch("/reviews/:id", requireAuth, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const [existing] = await db.select().from(reviewsTable).where(eq(reviewsTable.id, id)).limit(1);
  if (!existing) { res.status(404).json({ error: "Review not found" }); return; }
  if (existing.userId !== req.user!.id && req.user!.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }

  const { rating, title, body } = req.body;
  const [updated] = await db.update(reviewsTable).set({ rating: rating ?? existing.rating, title: title ?? existing.title, body: body ?? existing.body }).where(eq(reviewsTable.id, id)).returning();

  // Recalculate
  const stats = await db.select({ avg: avg(reviewsTable.rating), count: count() }).from(reviewsTable).where(eq(reviewsTable.productId, existing.productId));
  await db.update(productsTable).set({ rating: String(Number(stats[0].avg).toFixed(2)), reviewCount: Number(stats[0].count) }).where(eq(productsTable.id, existing.productId));

  res.json({ ...updated, createdAt: updated.createdAt.toISOString() });
});

router.delete("/reviews/:id", requireAuth, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const [existing] = await db.select().from(reviewsTable).where(eq(reviewsTable.id, id)).limit(1);
  if (!existing) { res.status(404).json({ error: "Review not found" }); return; }
  if (existing.userId !== req.user!.id && req.user!.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }

  await db.delete(reviewsTable).where(eq(reviewsTable.id, id));

  const stats = await db.select({ avg: avg(reviewsTable.rating), count: count() }).from(reviewsTable).where(eq(reviewsTable.productId, existing.productId));
  await db.update(productsTable).set({ rating: String(Number(stats[0].avg ?? 0).toFixed(2)), reviewCount: Number(stats[0].count ?? 0) }).where(eq(productsTable.id, existing.productId));

  res.json({ success: true });
});

router.post("/reviews/:id/helpful", requireAuth, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  await db.update(reviewsTable).set({ helpful: sql`helpful + 1` }).where(eq(reviewsTable.id, id));
  res.json({ success: true });
});

export default router;
