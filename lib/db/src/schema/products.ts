import { pgTable, text, serial, timestamp, integer, numeric, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { categoriesTable } from "./categories";

export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  comparePrice: numeric("compare_price", { precision: 10, scale: 2 }),
  imageUrl: text("image_url").notNull().default(""),
  images: text("images").array().notNull().default([]),
  stock: integer("stock").notNull().default(0),
  sku: text("sku").notNull().unique(),
  brand: text("brand"),
  tags: text("tags").array().notNull().default([]),
  specifications: jsonb("specifications").$type<Record<string, string>>().default({}),
  featured: boolean("featured").notNull().default(false),
  isOnSale: boolean("is_on_sale").notNull().default(false),
  categoryId: integer("category_id").references(() => categoriesTable.id),
  rating: numeric("rating", { precision: 3, scale: 2 }).notNull().default("0"),
  reviewCount: integer("review_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertProductSchema = createInsertSchema(productsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof productsTable.$inferSelect;
