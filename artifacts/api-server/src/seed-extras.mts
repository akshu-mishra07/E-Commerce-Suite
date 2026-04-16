import { db, couponsTable, reviewsTable, productsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

async function seedExtras() {
  console.log("Seeding extra data...");

  // Coupons
  const coupons = [
    { code: "WELCOME10", type: "percent", value: "10", minAmount: "0", description: "10% off on your first order", maxUses: 100, isActive: true },
    { code: "SAVE200", type: "fixed", value: "200", minAmount: "999", description: "₹200 off on orders above ₹999", maxUses: 500, isActive: true },
    { code: "FLASH50", type: "percent", value: "50", minAmount: "1999", description: "Flash sale - 50% off", maxUses: 50, isActive: true },
    { code: "FREE100", type: "fixed", value: "100", minAmount: "499", description: "₹100 off on orders above ₹499", maxUses: null, isActive: true },
  ];

  for (const coupon of coupons) {
    await db.insert(couponsTable).values(coupon as any).onConflictDoNothing();
  }
  console.log("Coupons seeded:", coupons.length);

  // Seed some reviews for the first few products
  const products = await db.select({ id: productsTable.id }).from(productsTable).limit(6);
  const [user] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.email, "user@shopease.com")).limit(1);
  
  if (user && products.length > 0) {
    const reviewData = [
      { rating: 5, title: "Absolutely love it!", body: "This product exceeded all my expectations. The quality is outstanding and delivery was super fast." },
      { rating: 4, title: "Great product", body: "Very good quality. Would have given 5 stars but shipping took a bit longer than expected." },
      { rating: 5, title: "Best purchase ever", body: "Highly recommended! Excellent value for money and the product works exactly as described." },
      { rating: 3, title: "Decent but could be better", body: "Product is okay. Meets basic requirements but there's room for improvement in the build quality." },
      { rating: 5, title: "Superb quality", body: "Brilliant product! Have been using it for 2 months now and it still works perfectly." },
    ];

    for (let i = 0; i < Math.min(products.length, reviewData.length); i++) {
      const prod = products[i];
      const rev = reviewData[i];
      if (!prod || !rev) continue;
      await db.insert(reviewsTable).values({
        productId: prod.id, userId: user.id, rating: rev.rating, title: rev.title, body: rev.body, verified: true,
      }).onConflictDoNothing();
    }
    console.log("Reviews seeded");
  }

  console.log("Extra seeding complete!");
}

seedExtras().then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
