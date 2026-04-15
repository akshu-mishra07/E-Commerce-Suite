import { Link, useLocation } from "wouter";
import { ArrowRight, ShoppingBag, Shield, Truck, RotateCcw } from "lucide-react";
import { useGetFeaturedProducts, useListCategories } from "@workspace/api-client-react";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: featured, isLoading: loadingFeatured } = useGetFeaturedProducts();
  const { data: categories, isLoading: loadingCategories } = useListCategories();
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-primary/90 to-accent/80 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1920&q=80')] bg-cover bg-center opacity-20" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-36">
          <div className="max-w-2xl">
            <p className="text-white/80 text-sm font-semibold uppercase tracking-widest mb-4">New Collection 2025</p>
            <h1 className="text-5xl md:text-6xl font-bold leading-tight mb-6" data-testid="hero-title">
              Shop Smarter,<br />Live Better
            </h1>
            <p className="text-xl text-white/80 mb-8">
              Discover thousands of products at unbeatable prices with fast delivery across India.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" className="bg-white text-primary hover:bg-white/90 font-semibold px-8" onClick={() => setLocation("/products")} data-testid="hero-cta-shop">
                Shop Now
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
              <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10 font-semibold" onClick={() => setLocation("/register")} data-testid="hero-cta-register">
                Join Free
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Signals */}
      <section className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { icon: Truck, title: "Free Shipping", desc: "On orders over ₹999" },
              { icon: Shield, title: "Secure Payment", desc: "100% secure transactions" },
              { icon: RotateCcw, title: "Easy Returns", desc: "30-day return policy" },
              { icon: ShoppingBag, title: "10,000+ Products", desc: "Wide variety of choices" },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-sm">{title}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold" data-testid="section-categories">Shop by Category</h2>
            <p className="text-muted-foreground text-sm mt-1">Find what you're looking for</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setLocation("/products")} data-testid="btn-all-categories">
            View All <ArrowRight className="ml-1 w-4 h-4" />
          </Button>
        </div>
        {loadingCategories ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories?.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                href={`/products?categoryId=${cat.id}`}
                data-testid={`card-category-${cat.id}`}
              >
                <div className="group bg-card border border-card-border rounded-xl p-4 text-center hover:border-primary hover:shadow-md transition-all duration-200 cursor-pointer">
                  {cat.imageUrl ? (
                    <img src={cat.imageUrl} alt={cat.name} className="w-12 h-12 object-cover rounded-full mx-auto mb-3 group-hover:scale-110 transition-transform" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                      <ShoppingBag className="w-6 h-6 text-primary" />
                    </div>
                  )}
                  <p className="text-sm font-semibold truncate" data-testid={`text-category-name-${cat.id}`}>{cat.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{cat.productCount} items</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Products */}
      <section className="bg-muted/30 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold" data-testid="section-featured">Featured Products</h2>
              <p className="text-muted-foreground text-sm mt-1">Handpicked products just for you</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setLocation("/products")} data-testid="btn-all-products">
              View All <ArrowRight className="ml-1 w-4 h-4" />
            </Button>
          </div>
          {loadingFeatured ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-80 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {featured?.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-foreground text-background py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h3 className="font-bold text-background mb-3">ShopEase</h3>
              <p className="text-background/60 text-sm">India's trusted e-commerce platform with the best deals.</p>
            </div>
            <div>
              <h4 className="font-semibold text-background mb-3 text-sm uppercase tracking-wide">Shop</h4>
              <ul className="space-y-2 text-sm text-background/60">
                <li><Link href="/products" className="hover:text-background transition-colors">All Products</Link></li>
                <li><Link href="/products?featured=true" className="hover:text-background transition-colors">Featured</Link></li>
                <li><Link href="/orders" className="hover:text-background transition-colors">My Orders</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-background mb-3 text-sm uppercase tracking-wide">Account</h4>
              <ul className="space-y-2 text-sm text-background/60">
                <li><Link href="/login" className="hover:text-background transition-colors">Login</Link></li>
                <li><Link href="/register" className="hover:text-background transition-colors">Register</Link></li>
                <li><Link href="/cart" className="hover:text-background transition-colors">Cart</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-background mb-3 text-sm uppercase tracking-wide">Tech Stack</h4>
              <ul className="space-y-2 text-sm text-background/60">
                <li>React + Vite</li>
                <li>Node.js + Express</li>
                <li>PostgreSQL + Drizzle</li>
                <li>Razorpay Payments</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-background/20 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-background/60 text-sm">© 2025 ShopEase. Academic Project.</p>
            <p className="text-background/60 text-sm">Built with React, Node.js, JWT & Razorpay</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
