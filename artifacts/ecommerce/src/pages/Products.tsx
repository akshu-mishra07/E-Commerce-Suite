import { useState } from "react";
import { useLocation } from "wouter";
import { useListProducts, useListCategories, getListProductsQueryKey } from "@workspace/api-client-react";
import ProductCard from "@/components/ProductCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Search, SlidersHorizontal, X } from "lucide-react";

export default function Products() {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [minPrice, setMinPrice] = useState<number | undefined>();
  const [maxPrice, setMaxPrice] = useState<number | undefined>();
  const [page, setPage] = useState(1);

  const params = {
    search: search || undefined,
    categoryId,
    minPrice,
    maxPrice,
    page,
    limit: 20,
  };

  const { data, isLoading } = useListProducts(params, {
    query: { queryKey: getListProductsQueryKey(params) },
  });
  const { data: categories } = useListCategories();

  const clearFilters = () => {
    setSearch("");
    setCategoryId(undefined);
    setMinPrice(undefined);
    setMaxPrice(undefined);
    setPage(1);
  };

  const hasFilters = search || categoryId || minPrice || maxPrice;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" data-testid="page-title-products">All Products</h1>
        <p className="text-muted-foreground">
          {data ? `${data.total} products found` : "Browse our collection"}
        </p>
      </div>

      {/* Filters */}
      <div className="bg-card border border-card-border rounded-xl p-4 mb-8 flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-48">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 block">Search</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9"
              data-testid="input-search"
            />
          </div>
        </div>
        <div className="min-w-40">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 block">Category</label>
          <Select
            value={categoryId?.toString() ?? "all"}
            onValueChange={(v) => { setCategoryId(v === "all" ? undefined : Number(v)); setPage(1); }}
          >
            <SelectTrigger data-testid="select-category">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories?.map((cat) => (
                <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-28">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 block">Min Price</label>
          <Input
            type="number"
            placeholder="0"
            value={minPrice ?? ""}
            onChange={(e) => { setMinPrice(e.target.value ? Number(e.target.value) : undefined); setPage(1); }}
            data-testid="input-min-price"
          />
        </div>
        <div className="min-w-28">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 block">Max Price</label>
          <Input
            type="number"
            placeholder="Any"
            value={maxPrice ?? ""}
            onChange={(e) => { setMaxPrice(e.target.value ? Number(e.target.value) : undefined); setPage(1); }}
            data-testid="input-max-price"
          />
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} data-testid="btn-clear-filters">
            <X className="w-4 h-4 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {/* Active filters */}
      {hasFilters && (
        <div className="flex flex-wrap gap-2 mb-6">
          {search && <Badge variant="secondary" className="gap-1">Search: {search}</Badge>}
          {categoryId && <Badge variant="secondary" className="gap-1">Category: {categories?.find(c => c.id === categoryId)?.name}</Badge>}
          {minPrice && <Badge variant="secondary" className="gap-1">Min: ₹{minPrice}</Badge>}
          {maxPrice && <Badge variant="secondary" className="gap-1">Max: ₹{maxPrice}</Badge>}
        </div>
      )}

      {/* Product Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-xl" />
          ))}
        </div>
      ) : data?.products.length === 0 ? (
        <div className="text-center py-20">
          <SlidersHorizontal className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="font-semibold text-lg mb-2">No products found</h3>
          <p className="text-muted-foreground mb-4">Try adjusting your filters</p>
          <Button onClick={clearFilters} data-testid="btn-clear-all-filters">Clear All Filters</Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4" data-testid="product-grid">
            {data?.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          {/* Pagination */}
          {data && data.total > data.limit && (
            <div className="flex justify-center gap-2 mt-10">
              <Button variant="outline" disabled={page === 1} onClick={() => setPage(p => p - 1)} data-testid="btn-prev-page">
                Previous
              </Button>
              <span className="flex items-center px-4 text-sm text-muted-foreground">
                Page {page} of {Math.ceil(data.total / data.limit)}
              </span>
              <Button variant="outline" disabled={page * data.limit >= data.total} onClick={() => setPage(p => p + 1)} data-testid="btn-next-page">
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
