import { useLocation, Link } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useListProducts, useAddToCart, getGetCartQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Zap, ShoppingCart, Star, Heart, Clock } from "lucide-react";
import { toast } from "sonner";
import { api, type Coupon } from "@/lib/api";
import { useQueryClient as useQC } from "@tanstack/react-query";

export default function Deals() {
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const qc = useQueryClient();
  const addToCart = useAddToCart();

  const { data: productsData, isLoading: productsLoading } = useListProducts({ featured: true, limit: 50 } as any);
  const { data: coupons = [], isLoading: couponsLoading } = useQuery<Coupon[]>({
    queryKey: ["coupons"],
    queryFn: () => api.get("/coupons"),
  });

  // Filter products with a comparePrice (i.e. they have a deal)
  const dealProducts = productsData?.products?.filter(p => p.comparePrice && p.comparePrice > p.price) ?? [];
  const allSaleProducts = productsData?.products?.filter(p => p.price < 1000) ?? [];

  const handleAddToCart = (productId: number, name: string) => {
    if (!isAuthenticated) { setLocation("/login"); return; }
    addToCart.mutate({ data: { productId, quantity: 1 } }, {
      onSuccess: () => { qc.invalidateQueries({ queryKey: getGetCartQueryKey() }); toast.success(`${name} added to cart!`); },
      onError: () => toast.error("Failed to add to cart"),
    });
  };

  const copyCoupon = (code: string) => {
    navigator.clipboard.writeText(code).then(() => toast.success(`Coupon "${code}" copied!`)).catch(() => toast.error("Failed to copy"));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero */}
      <div className="bg-gradient-to-r from-orange-500 to-red-600 rounded-2xl p-8 mb-8 text-white relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-6 h-6" />
            <Badge className="bg-white/20 text-white border-white/30 text-sm">Limited Time Offers</Badge>
          </div>
          <h1 className="text-4xl font-bold mb-2">Flash Deals</h1>
          <p className="text-orange-100">Huge discounts on top products. Shop now before they're gone!</p>
        </div>
        <div className="absolute right-0 top-0 w-64 h-full opacity-10">
          <Zap className="w-full h-full" />
        </div>
      </div>

      {/* Coupon Codes */}
      {!couponsLoading && coupons.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span>🎟️</span> Active Coupon Codes
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {coupons.map(c => (
              <div key={c.id} className="bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 rounded-xl p-4 relative overflow-hidden">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <button
                      onClick={() => copyCoupon(c.code)}
                      className="font-mono font-bold text-lg text-primary hover:underline tracking-wider"
                      title="Click to copy"
                    >
                      {c.code}
                    </button>
                    <p className="text-xs text-muted-foreground mt-0.5">Click to copy</p>
                  </div>
                  <Badge variant="secondary" className="text-sm font-bold">
                    {c.type === "percent" ? `${c.value}% OFF` : `₹${c.value} OFF`}
                  </Badge>
                </div>
                {c.description && <p className="text-sm text-muted-foreground mb-2">{c.description}</p>}
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Min: ₹{c.minAmount.toLocaleString("en-IN")}</span>
                  {c.expiresAt && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Expires {new Date(c.expiresAt).toLocaleDateString("en-IN")}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Deal Products */}
      <div>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-orange-500" /> Top Deals
        </h2>
        {productsLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-xl" />)}
          </div>
        ) : dealProducts.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Zap className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No deals available right now. Check back soon!</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {dealProducts.map(product => {
              const discount = product.comparePrice && product.comparePrice > product.price
                ? Math.round((1 - product.price / product.comparePrice) * 100) : null;
              return (
                <div key={product.id} className="bg-card border border-border rounded-xl overflow-hidden group hover:shadow-md transition-shadow">
                  <Link href={`/products/${product.id}`}>
                    <div className="relative aspect-square overflow-hidden bg-muted">
                      <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      {discount && (
                        <Badge variant="destructive" className="absolute top-2 left-2 text-sm font-bold">
                          {discount}% OFF
                        </Badge>
                      )}
                    </div>
                  </Link>
                  <div className="p-3">
                    <Link href={`/products/${product.id}`}>
                      <p className="font-semibold text-sm line-clamp-2 hover:text-primary transition-colors mb-1">{product.name}</p>
                    </Link>
                    <div className="flex items-center gap-1 mb-2">
                      {[1, 2, 3, 4, 5].map(i => <Star key={i} className={`w-3 h-3 ${i <= Math.round(product.rating) ? "fill-amber-400 text-amber-400" : "text-muted"}`} />)}
                      <span className="text-xs text-muted-foreground">({product.reviewCount})</span>
                    </div>
                    <div className="flex items-baseline gap-1.5 mb-3">
                      <span className="font-bold text-primary text-lg">₹{product.price.toLocaleString("en-IN")}</span>
                      {product.comparePrice && product.comparePrice > product.price && (
                        <span className="text-xs text-muted-foreground line-through">₹{product.comparePrice.toLocaleString("en-IN")}</span>
                      )}
                    </div>
                    <Button size="sm" className="w-full" onClick={() => handleAddToCart(product.id, product.name)} disabled={product.stock === 0}>
                      <ShoppingCart className="w-3.5 h-3.5 mr-1.5" />
                      {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
