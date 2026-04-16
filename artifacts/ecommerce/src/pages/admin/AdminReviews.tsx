import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Star, Trash2, Search, MessageSquare, ThumbsUp, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { useLocation } from "wouter";

interface AdminReview {
  id: number;
  productId: number;
  productName: string;
  userId: number;
  userName: string;
  rating: number;
  title: string;
  body: string;
  verified: boolean;
  helpful: number;
  createdAt: string;
}

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} className={`w-3.5 h-3.5 ${i <= rating ? "fill-amber-400 text-amber-400" : "text-gray-200 fill-gray-200"}`} />
      ))}
    </div>
  );
}

export default function AdminReviews() {
  const qc = useQueryClient();
  const [, setLocation] = useLocation();
  const [page, setPage] = useState(1);
  const [ratingFilter, setRatingFilter] = useState("all");
  const [search, setSearch] = useState("");

  const { data, isLoading } = useQuery<{ reviews: AdminReview[]; total: number; page: number; limit: number }>({
    queryKey: ["admin-reviews", page],
    queryFn: () => api.get(`/admin/reviews?page=${page}&limit=30`),
  });

  const deleteReview = useMutation({
    mutationFn: (id: number) => api.delete(`/reviews/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-reviews"] }); toast.success("Review deleted"); },
    onError: (e: any) => toast.error(e?.data?.error ?? "Failed to delete"),
  });

  const markVerified = useMutation({
    mutationFn: (id: number) => api.patch(`/reviews/${id}`, { verified: true }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-reviews"] }); toast.success("Review verified"); },
    onError: (e: any) => toast.error(e?.data?.error ?? "Failed to verify"),
  });

  const reviews = data?.reviews ?? [];
  const filtered = reviews.filter(r => {
    if (ratingFilter !== "all" && r.rating !== Number(ratingFilter)) return false;
    if (search && !r.productName.toLowerCase().includes(search.toLowerCase()) && !r.userName.toLowerCase().includes(search.toLowerCase()) && !r.body.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 30);

  const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "0";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="page-title-admin-reviews">Product Reviews</h1>
          <p className="text-muted-foreground text-sm">{total} total reviews · Avg rating: {avgRating} ★</p>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[5, 4, 3, 2, 1].slice(0, 4).map(star => {
          const count = reviews.filter(r => r.rating === star).length;
          return (
            <div key={star} className="bg-card border border-card-border rounded-xl p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Stars rating={star} />
              </div>
              <p className="text-lg font-bold">{count}</p>
              <p className="text-xs text-muted-foreground">reviews</p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search product, user, or text…" className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={ratingFilter} onValueChange={setRatingFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All Ratings" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Ratings</SelectItem>
            {[5, 4, 3, 2, 1].map(r => <SelectItem key={r} value={String(r)}>{r} Star{r !== 1 ? "s" : ""}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Reviews List */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No reviews found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(review => (
            <Card key={review.id} className="shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <Stars rating={review.rating} />
                      <span className="text-xs font-semibold">
                        {review.rating}/5
                      </span>
                      {review.verified && (
                        <Badge variant="secondary" className="text-xs gap-1 bg-green-50 text-green-700 border-green-200">
                          <ShieldCheck className="w-3 h-3" /> Verified
                        </Badge>
                      )}
                    </div>
                    {review.title && <p className="font-semibold text-sm">{review.title}</p>}
                    <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{review.body}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
                      <button className="font-medium text-primary hover:underline" onClick={() => setLocation(`/products/${review.productId}`)}>
                        {review.productName}
                      </button>
                      <span>by <span className="font-medium text-foreground">{review.userName}</span></span>
                      <span>{new Date(review.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                      {review.helpful > 0 && (
                        <span className="flex items-center gap-0.5">
                          <ThumbsUp className="w-3 h-3" /> {review.helpful} helpful
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!review.verified && (
                      <Button size="sm" variant="outline" className="text-green-700 border-green-200 hover:bg-green-50 text-xs"
                        onClick={() => markVerified.mutate(review.id)}>
                        <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Verify
                      </Button>
                    )}
                    <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 w-8"
                      onClick={() => { if (confirm("Delete this review?")) deleteReview.mutate(review.id); }}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 pt-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <span className="flex items-center text-sm text-muted-foreground px-2">Page {page} of {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}
