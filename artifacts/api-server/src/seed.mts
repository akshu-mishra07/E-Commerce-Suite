import {
  db,
  usersTable,
  categoriesTable,
  productsTable,
} from "@workspace/db";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("Seeding database...");

  // Admin user
  const hashedPassword = await bcrypt.hash("admin123", 10);
  const [admin] = await db
    .insert(usersTable)
    .values({ name: "Admin User", email: "admin@shopease.com", passwordHash: hashedPassword, role: "admin" })
    .onConflictDoNothing()
    .returning();
  console.log("Admin user:", admin ? "created" : "already exists");

  // Regular user
  const userPassword = await bcrypt.hash("user123", 10);
  await db
    .insert(usersTable)
    .values({ name: "John Doe", email: "user@shopease.com", passwordHash: userPassword, role: "user" })
    .onConflictDoNothing();
  console.log("Test user created");

  // Categories
  const categoryData = [
    { name: "Electronics", description: "Gadgets, phones, laptops and more", imageUrl: "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=200&q=80" },
    { name: "Clothing", description: "Fashion for everyone", imageUrl: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=200&q=80" },
    { name: "Books", description: "Knowledge and entertainment", imageUrl: "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=200&q=80" },
    { name: "Home & Kitchen", description: "Everything for your home", imageUrl: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=200&q=80" },
    { name: "Sports", description: "Sports and fitness equipment", imageUrl: "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=200&q=80" },
    { name: "Beauty", description: "Skincare, makeup and grooming", imageUrl: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=200&q=80" },
  ];

  const categories: { id: number; name: string }[] = [];
  for (const cat of categoryData) {
    const [existing] = await db.select().from(categoriesTable).where(eq(categoriesTable.name, cat.name)).limit(1);
    if (existing) {
      categories.push(existing);
    } else {
      const [created] = await db.insert(categoriesTable).values(cat).returning();
      categories.push(created);
    }
  }
  console.log("Categories seeded:", categories.length);

  const getCat = (name: string) => categories.find(c => c.name === name)?.id;

  // Products
  const products = [
    {
      name: "iPhone 15 Pro", description: "The latest iPhone with A17 Pro chip, titanium design, and incredible camera system.", price: "129900", comparePrice: "149900",
      imageUrl: "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=400&q=80", stock: 50, sku: "IPHONE15PRO", featured: true, categoryId: getCat("Electronics"), rating: "4.8", reviewCount: 1247,
    },
    {
      name: "Samsung 4K Smart TV 55\"", description: "Crystal clear 4K display with HDR10+ and built-in voice assistant.", price: "54999", comparePrice: "74999",
      imageUrl: "https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400&q=80", stock: 25, sku: "SAMTV55", featured: true, categoryId: getCat("Electronics"), rating: "4.5", reviewCount: 832,
    },
    {
      name: "Sony WH-1000XM5 Headphones", description: "Industry-leading noise cancellation with 30 hours battery life.", price: "24990", comparePrice: "34990",
      imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80", stock: 80, sku: "SONYWH5", featured: true, categoryId: getCat("Electronics"), rating: "4.7", reviewCount: 2156,
    },
    {
      name: "MacBook Air M2", description: "Supercharged by M2 chip. Incredibly thin with 18-hour battery life.", price: "114900", comparePrice: "124900",
      imageUrl: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400&q=80", stock: 30, sku: "MBAIRM2", featured: false, categoryId: getCat("Electronics"), rating: "4.9", reviewCount: 3421,
    },
    {
      name: "Men's Classic Polo Shirt", description: "Premium cotton polo shirt available in multiple colors. Perfect for casual and semi-formal occasions.", price: "1299", comparePrice: "1999",
      imageUrl: "https://images.unsplash.com/photo-1618517351616-38fb9c5210c6?w=400&q=80", stock: 200, sku: "POLO001", featured: false, categoryId: getCat("Clothing"), rating: "4.2", reviewCount: 567,
    },
    {
      name: "Women's Floral Maxi Dress", description: "Elegant floral print maxi dress perfect for summer outings.", price: "2499", comparePrice: "3999",
      imageUrl: "https://images.unsplash.com/photo-1572804013427-4d7ca7268217?w=400&q=80", stock: 150, sku: "DRESS001", featured: true, categoryId: getCat("Clothing"), rating: "4.4", reviewCount: 892,
    },
    {
      name: "The Pragmatic Programmer", description: "A must-read for software developers. Packed with practical advice and best practices.", price: "799", comparePrice: "999",
      imageUrl: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&q=80", stock: 500, sku: "BOOK001", featured: false, categoryId: getCat("Books"), rating: "4.8", reviewCount: 5678,
    },
    {
      name: "Atomic Habits", description: "Tiny Changes, Remarkable Results. Transform your habits with proven science.", price: "499", comparePrice: "699",
      imageUrl: "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=400&q=80", stock: 300, sku: "BOOK002", featured: true, categoryId: getCat("Books"), rating: "4.9", reviewCount: 12045,
    },
    {
      name: "Instant Pot Duo 7-in-1", description: "7-in-1 multi-use programmable pressure cooker, slow cooker, rice cooker.", price: "8999", comparePrice: "12999",
      imageUrl: "https://images.unsplash.com/photo-1585515320310-259814833e62?w=400&q=80", stock: 75, sku: "INSTPOT", featured: true, categoryId: getCat("Home & Kitchen"), rating: "4.6", reviewCount: 3456,
    },
    {
      name: "Yoga Mat Premium", description: "Non-slip 6mm thick yoga mat with alignment lines. Perfect for all styles of yoga.", price: "1599", comparePrice: "2499",
      imageUrl: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400&q=80", stock: 120, sku: "YOGAMAT", featured: false, categoryId: getCat("Sports"), rating: "4.5", reviewCount: 789,
    },
    {
      name: "Protein Whey Supplement", description: "100% whey protein with 25g protein per serving. Available in chocolate and vanilla.", price: "2999", comparePrice: "3999",
      imageUrl: "https://images.unsplash.com/photo-1579722821273-0f6c1d44b8db?w=400&q=80", stock: 200, sku: "PROTEIN", featured: false, categoryId: getCat("Sports"), rating: "4.3", reviewCount: 1234,
    },
    {
      name: "Face Moisturizer SPF 50", description: "Lightweight daily moisturizer with broad spectrum SPF 50 protection.", price: "899", comparePrice: "1299",
      imageUrl: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=400&q=80", stock: 300, sku: "MOIST001", featured: false, categoryId: getCat("Beauty"), rating: "4.4", reviewCount: 2341,
    },
  ];

  let created = 0;
  for (const product of products) {
    const [existing] = await db.select().from(productsTable).where(eq(productsTable.sku, product.sku)).limit(1);
    if (!existing) {
      await db.insert(productsTable).values({ ...product, images: [] });
      created++;
    }
  }
  console.log(`Products seeded: ${created} created`);
  console.log("Seeding complete!");
  console.log("\nCredentials:");
  console.log("  Admin: admin@shopease.com / admin123");
  console.log("  User:  user@shopease.com / user123");
}

seed().then(() => process.exit(0)).catch((err) => { console.error(err); process.exit(1); });
