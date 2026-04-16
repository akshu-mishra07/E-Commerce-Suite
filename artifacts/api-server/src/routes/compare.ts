import { Router, type IRouter } from "express";
import { db, productsTable, categoriesTable, reviewsTable } from "@workspace/db";
import { eq, inArray, avg, count } from "drizzle-orm";

const router: IRouter = Router();

router.get("/compare", async (req, res): Promise<void> => {
  const ids = req.query.ids as string;
  if (!ids) { res.json([]); return; }

  const productIds = ids.split(",").map(Number).filter(n => !isNaN(n)).slice(0, 4);
  if (productIds.length === 0) { res.json([]); return; }

  const products = await db
    .select({ product: productsTable, category: categoriesTable })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(inArray(productsTable.id, productIds));

  res.json(products.map(r => ({
    id: r.product.id,
    name: r.product.name,
    description: r.product.description,
    price: Number(r.product.price),
    comparePrice: r.product.comparePrice ? Number(r.product.comparePrice) : null,
    imageUrl: r.product.imageUrl,
    images: r.product.images,
    stock: r.product.stock,
    sku: r.product.sku,
    brand: r.product.brand,
    tags: r.product.tags,
    specifications: r.product.specifications ?? {},
    featured: r.product.featured,
    isOnSale: r.product.isOnSale,
    categoryId: r.product.categoryId,
    categoryName: r.category?.name ?? null,
    rating: Number(r.product.rating),
    reviewCount: r.product.reviewCount,
    createdAt: r.product.createdAt.toISOString(),
    updatedAt: r.product.updatedAt.toISOString(),
  })));
});

export default router;
