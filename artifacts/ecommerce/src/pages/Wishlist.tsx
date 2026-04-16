import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAddToCart, getGetCartQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Heart, ShoppingCart, Trash2, Package, GitCompare } from "lucide-react";
import { toast } from "sonner";
import { api, type WishlistItem } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { useQueryClient as useQC } from "@tanstack/react-query";

export default function Wishlist() {
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const qc = useQueryClient();
  const addToCart = useAddToCart();

  const { data: items = [], isLoading, refetch } = useQuery<WishlistItem[]>({
    queryKey: ["wishlist"],
    queryFn: () => api.get("/wishlist"),
    enabled: isAuthenticated,
  });

  const removeItem = async (productId: number) => {
    await api.delete(`/wishlist/items/${productId}`);
    toast.success("Removed from wishlist");
    refetch();
  };

  const handleAddToCart = (productId: number, name: string) => {
    if (!isAuthenticated) { setLocation("/login"); return; }
    addToCart.mutate({ data: { productId, quantity: 1 } }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast.success(`${name} added to cart!`);
      },
      onError: () => toast.error("Failed to add to cart"),
    });
  };

  const addToCompare = (productId: number) => {
    const stored = JSON.parse(localStorage.getItem("compareIds") ?? "[]") as number[];
    if (stored.includes(productId)) { toast.info("Already in compare list"); return; }
    if (stored.length >= 4) { toast.error("Can compare up to 4 products"); return; }
    localStorage.setItem("compareIds", JSON.stringify([...stored, productId]));
    toast.success("Added to compare!", { action: { label: "Compare Now", onClick: () => setLocation("/compare") } });
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <Heart className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Sign in to view your wishlist</h2>
        <Button onClick={() => setLocation("/login")}>Login</Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <Skeleton className="h-8 w-40 mb-6" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Heart className="w-7 h-7 text-red-500 fill-red-500" /> Wishlist
          <Badge variant="secondary" className="ml-1">{items.length}</Badge>
        </h1>
        {items.length > 0 && (
          <Button variant="outline" onClick={() => setLocation("/compare")}>
            <GitCompare className="w-4 h-4 mr-2" /> Compare
          </Button>
        )}
      </div>

      {items.length === 0 && (
        <div className="text-center py-20">
          <Heart className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">Your wishlist is empty</h2>
          <p className="text-muted-foreground mb-4">Save items you love for later.</p>
          <Button onClick={() => setLocation("/products")}>Browse Products</Button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map(item => {
          const { product } = item;
          const discount = product.comparePrice && product.comparePrice > product.price
            ? Math.round((1 - product.price / product.comparePrice) * 100) : null;
          return (
            <div key={item.id} className="bg-card border border-border rounded-xl overflow-hidden group hover:shadow-md transition-shadow">
              <Link href={`/products/${product.id}`}>
                <div className="relative aspect-square overflow-hidden bg-muted">
                  <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  {discount && <Badge variant="destructive" className="absolute top-2 left-2">{discount}% OFF</Badge>}
                </div>
              </Link>
              <div className="p-4">
                <p className="text-xs text-primary font-medium mb-1">{product.categoryName}</p>
                <Link href={`/products/${product.id}`}>
                  <h3 className="font-semibold mb-1 line-clamp-2 hover:text-primary transition-colors">{product.name}</h3>
                </Link>
                <div className="flex items-baseline gap-2 mb-3">
                  <span className="font-bold text-lg">₹{product.price.toLocaleString("en-IN")}</span>
                  {product.comparePrice && product.comparePrice > product.price && (
                    <span className="text-sm text-muted-foreground line-through">₹{product.comparePrice.toLocaleString("en-IN")}</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="flex-1" onClick={() => handleAddToCart(product.id, product.name)} disabled={product.stock === 0}>
                    <ShoppingCart className="w-3.5 h-3.5 mr-1.5" />
                    {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => addToCompare(product.id)} title="Compare">
                    <GitCompare className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => removeItem(product.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
