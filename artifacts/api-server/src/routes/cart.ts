import { Router, type IRouter } from "express";
import { db, cartItemsTable, productsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { AddToCartBody, UpdateCartItemBody, UpdateCartItemParams, RemoveCartItemParams } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

async function getCartForUser(userId: number) {
  const items = await db
    .select({ cartItem: cartItemsTable, product: productsTable })
    .from(cartItemsTable)
    .innerJoin(productsTable, eq(cartItemsTable.productId, productsTable.id))
    .where(eq(cartItemsTable.userId, userId));

  const cartItems = items.map((row) => ({
    id: row.cartItem.id,
    productId: row.cartItem.productId,
    productName: row.product.name,
    productImage: row.product.imageUrl,
    price: Number(row.product.price),
    quantity: row.cartItem.quantity,
    subtotal: Number(row.product.price) * row.cartItem.quantity,
  }));

  const totalItems = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const totalAmount = cartItems.reduce((sum, i) => sum + i.subtotal, 0);
  return { items: cartItems, totalItems, totalAmount };
}

router.get("/cart", requireAuth, async (req, res): Promise<void> => {
  const cart = await getCartForUser(req.user!.id);
  res.json(cart);
});

router.post("/cart/items", requireAuth, async (req, res): Promise<void> => {
  const parsed = AddToCartBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { productId, quantity } = parsed.data;

  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, productId)).limit(1);
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const existing = await db
    .select()
    .from(cartItemsTable)
    .where(and(eq(cartItemsTable.userId, req.user!.id), eq(cartItemsTable.productId, productId)))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(cartItemsTable)
      .set({ quantity: existing[0].quantity + quantity })
      .where(eq(cartItemsTable.id, existing[0].id));
  } else {
    await db.insert(cartItemsTable).values({ userId: req.user!.id, productId, quantity });
  }

  const cart = await getCartForUser(req.user!.id);
  res.json(cart);
});

router.patch("/cart/items/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateCartItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateCartItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (parsed.data.quantity <= 0) {
    await db.delete(cartItemsTable).where(and(eq(cartItemsTable.id, params.data.id), eq(cartItemsTable.userId, req.user!.id)));
  } else {
    await db
      .update(cartItemsTable)
      .set({ quantity: parsed.data.quantity })
      .where(and(eq(cartItemsTable.id, params.data.id), eq(cartItemsTable.userId, req.user!.id)));
  }

  const cart = await getCartForUser(req.user!.id);
  res.json(cart);
});

router.delete("/cart/items/:id", requireAuth, async (req, res): Promise<void> => {
  const params = RemoveCartItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(cartItemsTable).where(and(eq(cartItemsTable.id, params.data.id), eq(cartItemsTable.userId, req.user!.id)));
  const cart = await getCartForUser(req.user!.id);
  res.json(cart);
});

router.delete("/cart/clear", requireAuth, async (req, res): Promise<void> => {
  await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, req.user!.id));
  res.json({ items: [], totalItems: 0, totalAmount: 0 });
});

export default router;
