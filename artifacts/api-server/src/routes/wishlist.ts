import { Router, type IRouter } from "express";
import { db, wishlistsTable, productsTable, categoriesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

function buildProduct(p: typeof productsTable.$inferSelect, cat?: typeof categoriesTable.$inferSelect | null) {
  return {
    id: p.id, name: p.name, description: p.description,
    price: Number(p.price), comparePrice: p.comparePrice != null ? Number(p.comparePrice) : null,
    imageUrl: p.imageUrl, images: p.images, stock: p.stock, sku: p.sku,
    brand: p.brand, tags: p.tags, specifications: p.specifications,
    featured: p.featured, isOnSale: p.isOnSale,
    categoryId: p.categoryId, categoryName: cat?.name ?? null,
    rating: Number(p.rating), reviewCount: p.reviewCount,
    createdAt: p.createdAt.toISOString(), updatedAt: p.updatedAt.toISOString(),
  };
}

router.get("/wishlist", requireAuth, async (req, res): Promise<void> => {
  const items = await db
    .select({ wishlist: wishlistsTable, product: productsTable, category: categoriesTable })
    .from(wishlistsTable)
    .innerJoin(productsTable, eq(wishlistsTable.productId, productsTable.id))
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(wishlistsTable.userId, req.user!.id));

  res.json(items.map(r => ({ id: r.wishlist.id, productId: r.wishlist.productId, addedAt: r.wishlist.createdAt.toISOString(), product: buildProduct(r.product, r.category) })));
});

router.post("/wishlist/items", requireAuth, async (req, res): Promise<void> => {
  const { productId } = req.body;
  if (!productId) { res.status(400).json({ error: "productId is required" }); return; }

  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, productId)).limit(1);
  if (!product) { res.status(404).json({ error: "Product not found" }); return; }

  const [existing] = await db.select().from(wishlistsTable).where(and(eq(wishlistsTable.userId, req.user!.id), eq(wishlistsTable.productId, productId))).limit(1);
  if (existing) { res.status(409).json({ error: "Already in wishlist" }); return; }

  const [item] = await db.insert(wishlistsTable).values({ userId: req.user!.id, productId }).returning();
  res.status(201).json({ id: item.id, productId: item.productId, addedAt: item.createdAt.toISOString() });
});

router.delete("/wishlist/items/:productId", requireAuth, async (req, res): Promise<void> => {
  const productId = Number(req.params.productId);
  await db.delete(wishlistsTable).where(and(eq(wishlistsTable.userId, req.user!.id), eq(wishlistsTable.productId, productId)));
  res.json({ success: true });
});

export default router;
