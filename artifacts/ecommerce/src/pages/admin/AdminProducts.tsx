import { useState } from "react";
import {
  useListProducts,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
  useListCategories,
  getListProductsQueryKey,
  getListCategoriesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Package } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@workspace/api-client-react";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  price: z.coerce.number().min(0, "Price must be positive"),
  comparePrice: z.coerce.number().min(0).optional(),
  imageUrl: z.string().url("Must be a valid URL").or(z.literal("")),
  stock: z.coerce.number().int().min(0, "Stock must be non-negative"),
  sku: z.string().min(1, "SKU is required"),
  featured: z.boolean().default(false),
  categoryId: z.coerce.number().optional(),
});

type FormValues = z.infer<typeof schema>;

export default function AdminProducts() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [page, setPage] = useState(1);

  const params = { page, limit: 20 };
  const { data, isLoading } = useListProducts(params, { query: { queryKey: getListProductsQueryKey(params) } });
  const { data: categories } = useListCategories({ query: { queryKey: getListCategoriesQueryKey() } });
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", description: "", price: 0, imageUrl: "", stock: 0, sku: "", featured: false },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListProductsQueryKey(params) });

  const openCreate = () => {
    setEditing(null);
    form.reset({ name: "", description: "", price: 0, imageUrl: "", stock: 0, sku: "", featured: false });
    setOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    form.reset({
      name: product.name,
      description: product.description,
      price: product.price,
      comparePrice: product.comparePrice ?? undefined,
      imageUrl: product.imageUrl,
      stock: product.stock,
      sku: product.sku,
      featured: product.featured,
      categoryId: product.categoryId ?? undefined,
    });
    setOpen(true);
  };

  const onSubmit = (data: FormValues) => {
    const payload = { ...data, images: [] };
    if (editing) {
      updateProduct.mutate({ id: editing.id, data: payload }, {
        onSuccess: () => { toast.success("Product updated"); setOpen(false); invalidate(); },
        onError: () => toast.error("Failed to update product"),
      });
    } else {
      createProduct.mutate({ data: payload }, {
        onSuccess: () => { toast.success("Product created"); setOpen(false); invalidate(); },
        onError: () => toast.error("Failed to create product"),
      });
    }
  };

  const handleDelete = (product: Product) => {
    if (!confirm(`Delete "${product.name}"?`)) return;
    deleteProduct.mutate({ id: product.id }, {
      onSuccess: () => { toast.success("Product deleted"); invalidate(); },
      onError: () => toast.error("Failed to delete product"),
    });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="page-title-admin-products">Products</h1>
          <p className="text-muted-foreground text-sm">{data?.total ?? 0} total products</p>
        </div>
        <Button onClick={openCreate} data-testid="btn-create-product">
          <Plus className="w-4 h-4 mr-1" />
          Add Product
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : (
        <div className="bg-card border border-card-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Product</th>
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4 hidden sm:table-cell">Category</th>
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Price</th>
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4 hidden md:table-cell">Stock</th>
                <th className="text-right text-xs font-semibold text-muted-foreground py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data?.products.map((product) => (
                <tr key={product.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors" data-testid={`admin-product-row-${product.id}`}>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {product.imageUrl ? (
                        <img src={product.imageUrl} alt={product.name} className="w-10 h-10 object-cover rounded-lg shrink-0" />
                      ) : (
                        <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center shrink-0">
                          <Package className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium truncate max-w-40">{product.name}</p>
                        <p className="text-xs text-muted-foreground">{product.sku}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground hidden sm:table-cell">
                    {product.categoryName ?? "-"}
                  </td>
                  <td className="py-3 px-4 font-semibold">₹{product.price.toLocaleString("en-IN")}</td>
                  <td className="py-3 px-4 hidden md:table-cell">
                    <Badge variant={product.stock > 0 ? "secondary" : "destructive"} className="text-xs">
                      {product.stock}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(product)} data-testid={`btn-edit-product-${product.id}`}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(product)} data-testid={`btn-delete-product-${product.id}`}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {data?.products.length === 0 && (
                <tr><td colSpan={5} className="py-10 text-center text-muted-foreground">No products yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Product Form Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Product" : "Add Product"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl><Input {...field} data-testid="input-product-name" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl><Textarea {...field} rows={3} data-testid="input-product-description" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="price" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price (₹)</FormLabel>
                    <FormControl><Input type="number" {...field} data-testid="input-product-price" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="comparePrice" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Compare Price (₹)</FormLabel>
                    <FormControl><Input type="number" {...field} value={field.value ?? ""} data-testid="input-product-compare-price" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="stock" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stock</FormLabel>
                    <FormControl><Input type="number" {...field} data-testid="input-product-stock" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="sku" render={({ field }) => (
                  <FormItem>
                    <FormLabel>SKU</FormLabel>
                    <FormControl><Input {...field} data-testid="input-product-sku" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="imageUrl" render={({ field }) => (
                <FormItem>
                  <FormLabel>Image URL</FormLabel>
                  <FormControl><Input type="url" placeholder="https://..." {...field} data-testid="input-product-image" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="categoryId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select
                    value={field.value?.toString() ?? "none"}
                    onValueChange={(v) => field.onChange(v === "none" ? undefined : Number(v))}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="select-product-category">
                        <SelectValue placeholder="No category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">No category</SelectItem>
                      {categories?.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="flex justify-end gap-3 pt-2">
                <Button variant="outline" type="button" onClick={() => setOpen(false)} data-testid="btn-cancel-product">Cancel</Button>
                <Button type="submit" disabled={createProduct.isPending || updateProduct.isPending} data-testid="btn-save-product">
                  {createProduct.isPending || updateProduct.isPending ? "Saving..." : editing ? "Save Changes" : "Add Product"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
