import { Router, type IRouter } from "express";
import { db, returnsTable, ordersTable, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth";
import { createNotification } from "./notifications";

const router: IRouter = Router();

router.get("/returns", requireAdmin, async (_req, res): Promise<void> => {
  const returns = await db
    .select({ ret: returnsTable, order: ordersTable, user: usersTable })
    .from(returnsTable)
    .innerJoin(ordersTable, eq(returnsTable.orderId, ordersTable.id))
    .innerJoin(usersTable, eq(returnsTable.userId, usersTable.id))
    .orderBy(desc(returnsTable.createdAt));

  res.json(returns.map(r => ({
    id: r.ret.id, orderId: r.ret.orderId, userId: r.ret.userId, userName: r.user.name,
    reason: r.ret.reason, description: r.ret.description, status: r.ret.status,
    adminNote: r.ret.adminNote, orderAmount: Number(r.order.totalAmount),
    createdAt: r.ret.createdAt.toISOString(), updatedAt: r.ret.updatedAt.toISOString(),
  })));
});

router.get("/returns/my", requireAuth, async (req, res): Promise<void> => {
  const returns = await db
    .select()
    .from(returnsTable)
    .where(eq(returnsTable.userId, req.user!.id))
    .orderBy(desc(returnsTable.createdAt));
  res.json(returns.map(r => ({ ...r, createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString() })));
});

router.post("/returns", requireAuth, async (req, res): Promise<void> => {
  const { orderId, reason, description } = req.body;
  if (!orderId || !reason) { res.status(400).json({ error: "orderId and reason are required" }); return; }

  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, orderId)).limit(1);
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  if (order.userId !== req.user!.id) { res.status(403).json({ error: "Forbidden" }); return; }
  if (!["delivered", "confirmed"].includes(order.status)) { res.status(400).json({ error: "Can only return delivered orders" }); return; }

  const [ret] = await db.insert(returnsTable).values({ orderId, userId: req.user!.id, reason, description: description ?? "" }).returning();
  res.status(201).json({ ...ret, createdAt: ret.createdAt.toISOString(), updatedAt: ret.updatedAt.toISOString() });
});

router.patch("/returns/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const { status, adminNote } = req.body;

  const [ret] = await db.update(returnsTable).set({ status: status ?? undefined, adminNote: adminNote ?? undefined }).where(eq(returnsTable.id, id)).returning();
  if (!ret) { res.status(404).json({ error: "Return not found" }); return; }

  const message = status === "approved" ? "Your return request has been approved." : status === "rejected" ? "Your return request was rejected." : `Return status updated to ${status}.`;
  await createNotification(ret.userId, status === "approved" ? "success" : "info", "Return Update", message, `/orders/${ret.orderId}`);

  res.json({ ...ret, createdAt: ret.createdAt.toISOString(), updatedAt: ret.updatedAt.toISOString() });
});

export default router;
