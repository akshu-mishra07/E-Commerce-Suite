import { Router, type IRouter } from "express";
import { db, productsTable, categoriesTable } from "@workspace/db";
import { eq, ilike, gte, lte, and, desc } from "drizzle-orm";
import {
  CreateProductBody,
  UpdateProductBody,
  UpdateProductParams,
  DeleteProductParams,
  GetProductParams,
  ListProductsQueryParams,
} from "@workspace/api-zod";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

function buildProduct(p: typeof productsTable.$inferSelect, cat?: typeof categoriesTable.$inferSelect | null) {
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    price: Number(p.price),
    comparePrice: p.comparePrice != null ? Number(p.comparePrice) : null,
    imageUrl: p.imageUrl,
    images: p.images,
    stock: p.stock,
    sku: p.sku,
    featured: p.featured,
    categoryId: p.categoryId,
    categoryName: cat?.name ?? null,
    rating: Number(p.rating),
    reviewCount: p.reviewCount,
    createdAt: p.createdAt.toISOString(),
  };
}

router.get("/products/featured", async (_req, res): Promise<void> => {
  const products = await db
    .select({ product: productsTable, category: categoriesTable })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.featured, true))
    .limit(8);
  res.json(products.map((row) => buildProduct(row.product, row.category)));
});

router.get("/products", async (req, res): Promise<void> => {
  const parsed = ListProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { search, categoryId, minPrice, maxPrice, inStock, page = 1, limit = 20 } = parsed.data;

  const filters = [];
  if (search) filters.push(ilike(productsTable.name, `%${search}%`));
  if (categoryId != null) filters.push(eq(productsTable.categoryId, categoryId));
  if (minPrice != null) filters.push(gte(productsTable.price, String(minPrice)));
  if (maxPrice != null) filters.push(lte(productsTable.price, String(maxPrice)));
  if (inStock) filters.push(gte(productsTable.stock, 1));

  const whereClause = filters.length > 0 ? and(...filters) : undefined;
  const offset = ((page as number) - 1) * (limit as number);

  const [products, countResult] = await Promise.all([
    db
      .select({ product: productsTable, category: categoriesTable })
      .from(productsTable)
      .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
      .where(whereClause)
      .orderBy(desc(productsTable.createdAt))
      .limit(limit as number)
      .offset(offset),
    db.select({ count: productsTable.id }).from(productsTable).where(whereClause),
  ]);

  res.json({
    products: products.map((row) => buildProduct(row.product, row.category)),
    total: countResult.length,
    page: page as number,
    limit: limit as number,
  });
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const params = GetProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select({ product: productsTable, category: categoriesTable })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.id, params.data.id))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json(buildProduct(row.product, row.category));
});

router.post("/products", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { images, ...rest } = parsed.data;
  const [product] = await db
    .insert(productsTable)
    .values({ ...rest, price: String(rest.price), comparePrice: rest.comparePrice != null ? String(rest.comparePrice) : null, images: images ?? [] })
    .returning();
  res.status(201).json(buildProduct(product, null));
});

router.patch("/products/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { price, comparePrice, images, ...rest } = parsed.data;
  const updateData: Record<string, unknown> = { ...rest };
  if (price != null) updateData.price = String(price);
  if (comparePrice != null) updateData.comparePrice = String(comparePrice);
  if (images != null) updateData.images = images;

  const [product] = await db.update(productsTable).set(updateData).where(eq(productsTable.id, params.data.id)).returning();
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  const [cat] = product.categoryId
    ? await db.select().from(categoriesTable).where(eq(categoriesTable.id, product.categoryId)).limit(1)
    : [];
  res.json(buildProduct(product, cat ?? null));
});

router.delete("/products/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [product] = await db.delete(productsTable).where(eq(productsTable.id, params.data.id)).returning();
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
