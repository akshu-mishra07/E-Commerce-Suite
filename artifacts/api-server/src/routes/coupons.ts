import { Router, type IRouter } from "express";
import { db, couponsTable, couponUsesTable } from "@workspace/db";
import { eq, and, or, isNull, gte, lte, lt, sql } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";

const router: IRouter = Router();

router.get("/coupons", async (_req, res): Promise<void> => {
  const now = new Date();
  const coupons = await db
    .select()
    .from(couponsTable)
    .where(and(
      eq(couponsTable.isActive, true),
      or(isNull(couponsTable.expiresAt), gte(couponsTable.expiresAt, now)),
    ));

  res.json(coupons.map(c => ({
    id: c.id, code: c.code, type: c.type,
    value: Number(c.value), minAmount: Number(c.minAmount),
    description: c.description, expiresAt: c.expiresAt?.toISOString() ?? null,
    maxUses: c.maxUses, usedCount: c.usedCount,
  })));
});

router.get("/admin/coupons", requireAdmin, async (_req, res): Promise<void> => {
  const coupons = await db.select().from(couponsTable);
  res.json(coupons.map(c => ({
    id: c.id, code: c.code, type: c.type,
    value: Number(c.value), minAmount: Number(c.minAmount),
    description: c.description, expiresAt: c.expiresAt?.toISOString() ?? null,
    maxUses: c.maxUses, usedCount: c.usedCount, isActive: c.isActive,
  })));
});

router.post("/coupons/validate", requireAuth, async (req, res): Promise<void> => {
  const { code, amount } = req.body;
  if (!code || !amount) { res.status(400).json({ error: "code and amount are required" }); return; }

  const now = new Date();
  const [coupon] = await db.select().from(couponsTable).where(eq(couponsTable.code, code.toUpperCase())).limit(1);
  if (!coupon) { res.status(404).json({ error: "Invalid coupon code" }); return; }
  if (!coupon.isActive) { res.status(400).json({ error: "Coupon is inactive" }); return; }
  if (coupon.expiresAt && coupon.expiresAt < now) { res.status(400).json({ error: "Coupon has expired" }); return; }
  if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) { res.status(400).json({ error: "Coupon usage limit reached" }); return; }
  if (Number(amount) < Number(coupon.minAmount)) { res.status(400).json({ error: `Minimum order amount is ₹${Number(coupon.minAmount).toLocaleString("en-IN")}` }); return; }

  const alreadyUsed = await db.select().from(couponUsesTable).where(and(eq(couponUsesTable.couponId, coupon.id), eq(couponUsesTable.userId, req.user!.id))).limit(1);
  if (alreadyUsed.length > 0) { res.status(400).json({ error: "You have already used this coupon" }); return; }

  const discount = coupon.type === "percent"
    ? Math.min(Number(amount) * (Number(coupon.value) / 100), Number(amount))
    : Math.min(Number(coupon.value), Number(amount));

  res.json({ valid: true, coupon: { id: coupon.id, code: coupon.code, type: coupon.type, value: Number(coupon.value), description: coupon.description }, discount: Math.round(discount * 100) / 100, finalAmount: Number(amount) - discount });
});

router.post("/coupons", requireAdmin, async (req, res): Promise<void> => {
  const { code, type, value, minAmount, maxUses, description, expiresAt, isActive } = req.body;
  if (!code || !type || value === undefined) { res.status(400).json({ error: "code, type and value are required" }); return; }

  const [coupon] = await db.insert(couponsTable).values({
    code: code.toUpperCase(), type, value: String(value), minAmount: String(minAmount ?? 0),
    maxUses: maxUses ?? null, description: description ?? "", isActive: isActive ?? true,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
  }).returning();

  res.status(201).json({ ...coupon, value: Number(coupon.value), minAmount: Number(coupon.minAmount) });
});

router.patch("/coupons/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const { isActive, maxUses, expiresAt, description } = req.body;
  const [updated] = await db.update(couponsTable).set({
    isActive: isActive ?? undefined,
    maxUses: maxUses ?? undefined,
    expiresAt: expiresAt ? new Date(expiresAt) : undefined,
    description: description ?? undefined,
  }).where(eq(couponsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Coupon not found" }); return; }
  res.json({ ...updated, value: Number(updated.value), minAmount: Number(updated.minAmount) });
});

router.delete("/coupons/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  await db.delete(couponsTable).where(eq(couponsTable.id, id));
  res.json({ success: true });
});

export default router;
