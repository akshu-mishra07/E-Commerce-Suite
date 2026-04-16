import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useGetProduct, useAddToCart, getGetCartQueryKey, getGetProductQueryKey } from "@workspace/api-client-react";
import { useQueryClient, useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingCart, Star, Package, ArrowLeft, Plus, Minus, Heart, GitCompare, ThumbsUp, Check } from "lucide-react";
import { toast } from "sonner";
import { api, type Review, type ReviewStats, type WishlistItem } from "@/lib/api";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

function StarRating({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(i => (
        <button
          key={i}
          type="button"
          onClick={() => onChange?.(i)}
          onMouseEnter={() => onChange && setHover(i)}
          onMouseLeave={() => onChange && setHover(0)}
          className={onChange ? "cursor-pointer" : "cursor-default"}
        >
          <Star className={`w-5 h-5 ${i <= (hover || value) ? "fill-amber-400 text-amber-400" : "text-muted fill-none"}`} />
        </button>
      ))}
    </div>
  );
}

function ReviewSection({ productId }: { productId: number }) {
  const { isAuthenticated, user } = useAuth();
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [showForm, setShowForm] = useState(false);
  const qc = useQueryClient();

  const { data } = useQuery<{ reviews: Review[]; stats: ReviewStats }>({
    queryKey: ["reviews", productId],
    queryFn: () => api.get(`/reviews/product/${productId}`),
  });

  const submitReview = useMutation({
    mutationFn: () => api.post("/reviews", { productId, rating, title, body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews", productId] });
      qc.invalidateQueries({ queryKey: getGetProductQueryKey(productId) });
      setBody(""); setTitle(""); setRating(5); setShowForm(false);
      toast.success("Review submitted!");
    },
    onError: (e: any) => toast.error(e?.data?.error ?? "Failed to submit review"),
  });

  const markHelpful = async (id: number) => {
    await api.post(`/reviews/${id}/helpful`, {});
    qc.invalidateQueries({ queryKey: ["reviews", productId] });
  };

  const stats = data?.stats;
  const reviews = data?.reviews ?? [];

  return (
    <div className="mt-12">
      <h2 className="text-2xl font-bold mb-6">Reviews & Ratings</h2>

      {stats && stats.count > 0 && (
        <div className="bg-muted/40 rounded-xl p-6 mb-6 flex flex-col sm:flex-row gap-6">
          <div className="text-center shrink-0">
            <p className="text-5xl font-bold">{stats.avg.toFixed(1)}</p>
            <StarRating value={Math.round(stats.avg)} />
            <p className="text-sm text-muted-foreground mt-1">{stats.count} reviews</p>
          </div>
          <div className="flex-1 space-y-1.5">
            {[5, 4, 3, 2, 1].map(n => {
              const cnt = stats.distribution[n] ?? 0;
              const pct = stats.count > 0 ? Math.round((cnt / stats.count) * 100) : 0;
              return (
                <div key={n} className="flex items-center gap-2 text-sm">
                  <span className="w-3 text-right">{n}</span>
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
                    <div className="h-full bg-amber-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-8 text-muted-foreground">{cnt}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isAuthenticated && !showForm && (
        <Button variant="outline" className="mb-6" onClick={() => setShowForm(true)}>Write a Review</Button>
      )}

      {showForm && (
        <div className="bg-card border rounded-xl p-6 mb-6">
          <h3 className="font-semibold mb-4">Your Review</h3>
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium mb-1">Rating *</p>
              <StarRating value={rating} onChange={setRating} />
            </div>
            <div>
              <p className="text-sm font-medium mb-1">Title</p>
              <Input placeholder="Summarize your review" value={title} onChange={e => setTitle(e.target.value)} />
            </div>
            <div>
              <p className="text-sm font-medium mb-1">Review *</p>
              <Textarea placeholder="What did you like or dislike?" value={body} onChange={e => setBody(e.target.value)} rows={4} />
            </div>
            <div className="flex gap-2">
              <Button onClick={() => submitReview.mutate()} disabled={!body.trim() || submitReview.isPending}>
                {submitReview.isPending ? "Submitting..." : "Submit Review"}
              </Button>
              <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {reviews.length === 0 && (
          <p className="text-muted-foreground py-8 text-center">No reviews yet. Be the first to review this product!</p>
        )}
        {reviews.map(r => (
          <div key={r.id} className="bg-card border rounded-xl p-5">
            <div className="flex items-start justify-between mb-2">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <StarRating value={r.rating} />
                  {r.verified && <Badge variant="secondary" className="text-xs"><Check className="w-3 h-3 mr-1" />Verified</Badge>}
                </div>
                {r.title && <p className="font-semibold">{r.title}</p>}
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <p className="font-medium text-foreground">{r.userName}</p>
                <p>{new Date(r.createdAt).toLocaleDateString("en-IN")}</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed mb-3">{r.body}</p>
            <button onClick={() => markHelpful(r.id)} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
              <ThumbsUp className="w-3.5 h-3.5" /> Helpful ({r.helpful})
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ProductDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);

  const { data: product, isLoading } = useGetProduct(id, {
    query: { enabled: !!id, queryKey: getGetProductQueryKey(id) },
  });
  const addToCart = useAddToCart();

  // Wishlist
  const { data: wishlist, refetch: refetchWishlist } = useQuery<WishlistItem[]>({
    queryKey: ["wishlist"],
    queryFn: () => api.get("/wishlist"),
    enabled: isAuthenticated,
  });
  const inWishlist = wishlist?.some(w => w.productId === id) ?? false;

  const toggleWishlist = async () => {
    if (!isAuthenticated) { setLocation("/login"); return; }
    if (inWishlist) {
      await api.delete(`/wishlist/items/${id}`);
      toast.success("Removed from wishlist");
    } else {
      await api.post("/wishlist/items", { productId: id });
      toast.success("Added to wishlist!");
    }
    refetchWishlist();
  };

  // Compare
  const addToCompare = () => {
    const stored = JSON.parse(localStorage.getItem("compareIds") ?? "[]") as number[];
    if (stored.includes(id)) { toast.info("Already in compare list"); return; }
    if (stored.length >= 4) { toast.error("You can compare up to 4 products"); return; }
    localStorage.setItem("compareIds", JSON.stringify([...stored, id]));
    toast.success("Added to compare!", { action: { label: "Compare Now", onClick: () => setLocation("/compare") } });
  };

  const handleAddToCart = () => {
    if (!isAuthenticated) { setLocation("/login"); return; }
    addToCart.mutate({ data: { productId: id, quantity } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast.success(`${product?.name} added to cart!`);
      },
      onError: () => toast.error("Failed to add to cart"),
    });
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <Skeleton className="aspect-square rounded-xl" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-20 text-center">
        <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Product not found</h2>
        <Button onClick={() => setLocation("/products")}>Browse Products</Button>
      </div>
    );
  }

  const images = [product.imageUrl, ...(product.images || [])].filter(Boolean);
  const discount = product.comparePrice && product.comparePrice > product.price
    ? Math.round((1 - product.price / product.comparePrice) * 100) : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Button variant="ghost" size="sm" onClick={() => setLocation("/products")} className="mb-6" data-testid="btn-back">
        <ArrowLeft className="w-4 h-4 mr-2" />Back to Products
      </Button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {/* Images */}
        <div>
          <div className="aspect-square rounded-xl overflow-hidden bg-muted mb-3 relative">
            <img src={images[selectedImage] || ""} alt={product.name} className="w-full h-full object-cover" data-testid="img-product-main" />
            {discount && <Badge variant="destructive" className="absolute top-3 left-3">{discount}% OFF</Badge>}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {images.map((img, i) => (
                <button key={i} onClick={() => setSelectedImage(i)}
                  className={`shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-colors ${i === selectedImage ? "border-primary" : "border-transparent"}`}
                  data-testid={`btn-image-${i}`}>
                  <img src={img} alt={`${product.name} ${i}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          {product.categoryName && (
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-2">{product.categoryName}</p>
          )}
          {(product as any).brand && (
            <p className="text-sm text-muted-foreground mb-1">Brand: <span className="font-medium text-foreground">{(product as any).brand}</span></p>
          )}
          <h1 className="text-3xl font-bold mb-3" data-testid="text-product-name">{product.name}</h1>

          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className={`w-4 h-4 ${i < Math.round(product.rating) ? "fill-amber-400 text-amber-400" : "text-muted"}`} />
              ))}
            </div>
            <span className="text-sm text-muted-foreground" data-testid="text-reviews">
              {product.rating.toFixed(1)} ({product.reviewCount} reviews)
            </span>
          </div>

          <div className="flex items-baseline gap-3 mb-6">
            <span className="text-4xl font-bold text-foreground" data-testid="text-price">
              &#8377;{product.price.toLocaleString("en-IN")}
            </span>
            {product.comparePrice && product.comparePrice > product.price && (
              <>
                <span className="text-xl text-muted-foreground line-through">
                  &#8377;{product.comparePrice.toLocaleString("en-IN")}
                </span>
                <Badge variant="destructive">{discount}% OFF</Badge>
              </>
            )}
          </div>

          <p className="text-muted-foreground mb-6 leading-relaxed" data-testid="text-description">{product.description}</p>

          <div className="flex items-center gap-2 mb-6">
            <Badge variant={product.stock > 0 ? "secondary" : "destructive"} data-testid="badge-stock">
              {product.stock > 0 ? `In Stock (${product.stock} available)` : "Out of Stock"}
            </Badge>
            {product.sku && <span className="text-xs text-muted-foreground">SKU: {product.sku}</span>}
          </div>

          {/* Specifications */}
          {(product as any).specifications && Object.keys((product as any).specifications).length > 0 && (
            <div className="mb-6">
              <h3 className="font-semibold mb-2">Specifications</h3>
              <div className="bg-muted/40 rounded-lg divide-y divide-border">
                {Object.entries((product as any).specifications as Record<string, string>).map(([k, v]) => (
                  <div key={k} className="flex px-4 py-2 text-sm">
                    <span className="text-muted-foreground w-1/2">{k}</span>
                    <span className="font-medium w-1/2">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {product.stock > 0 && (
            <div className="flex items-center gap-3 mb-6">
              <span className="text-sm font-medium">Quantity:</span>
              <div className="flex items-center border border-border rounded-lg">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="px-3 py-2 hover:bg-muted transition-colors rounded-l-lg" data-testid="btn-decrease-qty">
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 py-2 font-semibold min-w-10 text-center" data-testid="text-quantity">{quantity}</span>
                <button onClick={() => setQuantity(q => Math.min(product.stock, q + 1))} className="px-3 py-2 hover:bg-muted transition-colors rounded-r-lg" data-testid="btn-increase-qty">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-2 mb-4">
            <Button size="lg" className="flex-1" onClick={handleAddToCart} disabled={product.stock === 0 || addToCart.isPending} data-testid="button-add-to-cart">
              <ShoppingCart className="mr-2 w-5 h-5" />
              {addToCart.isPending ? "Adding..." : product.stock === 0 ? "Out of Stock" : "Add to Cart"}
            </Button>
            <Button size="lg" variant="outline" onClick={toggleWishlist} data-testid="btn-wishlist-toggle">
              <Heart className={`w-5 h-5 ${inWishlist ? "fill-red-500 text-red-500" : ""}`} />
            </Button>
            <Button size="lg" variant="outline" onClick={addToCompare} title="Add to compare" data-testid="btn-compare-add">
              <GitCompare className="w-5 h-5" />
            </Button>
          </div>

          {(product as any).tags && (product as any).tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-4">
              {((product as any).tags as string[]).map(t => (
                <Badge key={t} variant="outline" className="text-xs">{t}</Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      <ReviewSection productId={id} />
    </div>
  );
}
