import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, X, ShoppingCart, Plus } from "lucide-react";
import { api, type ProductDetail } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { useAddToCart, getGetCartQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export default function Compare() {
  const [ids, setIds] = useState<number[]>(() => JSON.parse(localStorage.getItem("compareIds") ?? "[]"));
  const [, setLocation] = useLocation();
  const addToCart = useAddToCart();
  const qc = useQueryClient();

  const { data: products = [], isLoading } = useQuery<ProductDetail[]>({
    queryKey: ["compare", ids],
    queryFn: () => ids.length > 0 ? api.get(`/compare?ids=${ids.join(",")}`) : Promise.resolve([]),
    enabled: ids.length > 0,
  });

  const removeFromCompare = (id: number) => {
    const newIds = ids.filter(i => i !== id);
    setIds(newIds);
    localStorage.setItem("compareIds", JSON.stringify(newIds));
  };

  const clearAll = () => {
    setIds([]);
    localStorage.removeItem("compareIds");
  };

  const handleAddToCart = (productId: number, name: string) => {
    addToCart.mutate({ data: { productId, quantity: 1 } }, {
      onSuccess: () => { qc.invalidateQueries({ queryKey: getGetCartQueryKey() }); toast.success(`${name} added to cart!`); },
      onError: () => toast.error("Failed to add to cart"),
    });
  };

  // Collect all spec keys
  const allSpecKeys = [...new Set(products.flatMap(p => Object.keys(p.specifications ?? {})))];
  const allTagKeys = products.some(p => p.tags?.length > 0);

  if (ids.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-bold mb-3">Compare Products</h1>
        <p className="text-muted-foreground mb-6">Add up to 4 products to compare their features side by side.</p>
        <Button onClick={() => setLocation("/products")}>
          <Plus className="w-4 h-4 mr-2" />Browse Products
        </Button>
      </div>
    );
  }

  const fieldRow = (label: string, values: React.ReactNode[], highlight?: boolean) => (
    <tr className={highlight ? "bg-primary/5" : "hover:bg-muted/30"}>
      <td className="py-3 px-4 text-sm font-medium text-muted-foreground whitespace-nowrap border-r border-border">{label}</td>
      {values.map((v, i) => (
        <td key={i} className="py-3 px-4 text-sm text-center border-r border-border last:border-0">{v}</td>
      ))}
      {Array.from({ length: Math.max(0, 4 - values.length) }).map((_, i) => (
        <td key={`empty-${i}`} className="py-3 px-4 border-r border-border last:border-0" />
      ))}
    </tr>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Compare Products</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setLocation("/products")}>
            <Plus className="w-4 h-4 mr-1" /> Add More
          </Button>
          <Button variant="ghost" size="sm" onClick={clearAll}>Clear All</Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {ids.map(id => <Skeleton key={id} className="h-64 rounded-xl" />)}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border border-border rounded-xl overflow-hidden min-w-[600px]">
            <thead>
              <tr className="border-b border-border">
                <th className="py-4 px-4 text-left text-sm font-semibold text-muted-foreground w-36 border-r border-border">Feature</th>
                {products.map(p => (
                  <th key={p.id} className="py-4 px-4 border-r border-border last:border-0">
                    <div className="relative">
                      <button onClick={() => removeFromCompare(p.id)} className="absolute -top-2 -right-2 rounded-full bg-muted p-0.5 hover:bg-destructive hover:text-white transition-colors">
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <Link href={`/products/${p.id}`}>
                        <img src={p.imageUrl} alt={p.name} className="w-24 h-24 object-cover rounded-lg mx-auto mb-2 hover:opacity-80" />
                        <p className="text-sm font-semibold line-clamp-2 text-center hover:text-primary">{p.name}</p>
                      </Link>
                    </div>
                  </th>
                ))}
                {Array.from({ length: Math.max(0, 4 - products.length) }).map((_, i) => (
                  <th key={i} className="py-4 px-4 border-r border-border last:border-0">
                    <button onClick={() => setLocation("/products")} className="flex flex-col items-center justify-center gap-2 h-24 w-full border-2 border-dashed border-border rounded-lg text-muted-foreground hover:border-primary hover:text-primary transition-colors mx-auto">
                      <Plus className="w-6 h-6" />
                      <span className="text-xs">Add Product</span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {fieldRow("Price",
                products.map(p => (
                  <div key={p.id}>
                    <p className="font-bold text-lg">₹{p.price.toLocaleString("en-IN")}</p>
                    {p.comparePrice && p.comparePrice > p.price && (
                      <p className="text-xs text-muted-foreground line-through">₹{p.comparePrice.toLocaleString("en-IN")}</p>
                    )}
                    {p.comparePrice && p.comparePrice > p.price && (
                      <Badge variant="destructive" className="text-xs mt-0.5">
                        {Math.round((1 - p.price / p.comparePrice) * 100)}% OFF
                      </Badge>
                    )}
                  </div>
                )), true
              )}
              {fieldRow("Rating",
                products.map(p => (
                  <div key={p.id} className="flex flex-col items-center gap-0.5">
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map(i => <Star key={i} className={`w-3.5 h-3.5 ${i <= Math.round(p.rating) ? "fill-amber-400 text-amber-400" : "text-muted"}`} />)}
                    </div>
                    <span className="text-xs text-muted-foreground">{p.rating.toFixed(1)} ({p.reviewCount})</span>
                  </div>
                ))
              )}
              {fieldRow("Brand", products.map(p => p.brand ?? "—"))}
              {fieldRow("Category", products.map(p => p.categoryName ?? "—"))}
              {fieldRow("Availability",
                products.map(p => (
                  <Badge key={p.id} variant={p.stock > 0 ? "secondary" : "destructive"}>
                    {p.stock > 0 ? "In Stock" : "Out of Stock"}
                  </Badge>
                ))
              )}
              {fieldRow("SKU", products.map(p => <span key={p.id} className="text-xs text-muted-foreground">{p.sku}</span>))}
              {allTagKeys && fieldRow("Tags",
                products.map(p => (
                  <div key={p.id} className="flex flex-wrap justify-center gap-1">
                    {p.tags?.slice(0, 3).map(t => <Badge key={t} variant="outline" className="text-xs">{t}</Badge>)}
                  </div>
                ))
              )}
              {allSpecKeys.map(key => fieldRow(key, products.map(p => (p.specifications?.[key] ?? "—"))))}
              {fieldRow("Action",
                products.map(p => (
                  <Button key={p.id} size="sm" className="w-full" onClick={() => handleAddToCart(p.id, p.name)} disabled={p.stock === 0}>
                    <ShoppingCart className="w-3.5 h-3.5 mr-1.5" />
                    {p.stock === 0 ? "Out of Stock" : "Add to Cart"}
                  </Button>
                )), true
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
