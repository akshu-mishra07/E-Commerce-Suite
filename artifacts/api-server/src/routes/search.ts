import { Router, type IRouter } from "express";
import { db, productsTable, categoriesTable } from "@workspace/db";
import { ilike, or, eq, limit as limitFn } from "drizzle-orm";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/search/suggestions", async (req, res): Promise<void> => {
  const q = req.query.q as string;
  if (!q || q.trim().length < 2) { res.json({ products: [], categories: [] }); return; }

  const term = `%${q.trim()}%`;

  const products = await db
    .select({ id: productsTable.id, name: productsTable.name, imageUrl: productsTable.imageUrl, price: productsTable.price })
    .from(productsTable)
    .where(or(ilike(productsTable.name, term), ilike(productsTable.description, term)))
    .limit(6);

  const cats = await db
    .select({ id: categoriesTable.id, name: categoriesTable.name })
    .from(categoriesTable)
    .where(ilike(categoriesTable.name, term))
    .limit(3);

  res.json({
    products: products.map(p => ({ id: p.id, name: p.name, imageUrl: p.imageUrl, price: Number(p.price) })),
    categories: cats,
  });
});

router.get("/search", async (req, res): Promise<void> => {
  const q = req.query.q as string;
  const page = Number(req.query.page ?? 1);
  const pageLimit = Number(req.query.limit ?? 20);

  if (!q) { res.json({ products: [], total: 0, query: "" }); return; }

  const term = `%${q.trim()}%`;

  const products = await db
    .select({ product: productsTable, category: categoriesTable })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(or(ilike(productsTable.name, term), ilike(productsTable.description, term), ilike(productsTable.brand, term)))
    .limit(pageLimit)
    .offset((page - 1) * pageLimit);

  const totalResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(productsTable)
    .where(or(ilike(productsTable.name, term), ilike(productsTable.description, term), ilike(productsTable.brand, term)));

  res.json({
    products: products.map(r => ({
      id: r.product.id, name: r.product.name, description: r.product.description,
      price: Number(r.product.price), comparePrice: r.product.comparePrice ? Number(r.product.comparePrice) : null,
      imageUrl: r.product.imageUrl, stock: r.product.stock, sku: r.product.sku,
      brand: r.product.brand, tags: r.product.tags,
      featured: r.product.featured, isOnSale: r.product.isOnSale,
      categoryId: r.product.categoryId, categoryName: r.category?.name ?? null,
      rating: Number(r.product.rating), reviewCount: r.product.reviewCount,
    })),
    total: Number(totalResult[0]?.count ?? 0),
    query: q,
  });
});

export default router;
