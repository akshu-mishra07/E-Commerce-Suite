import { useState } from "react";
import {
  useListCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
  getListCategoriesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2, Tag } from "lucide-react";
import { toast } from "sonner";
import type { Category } from "@workspace/api-client-react";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  imageUrl: z.string().url("Must be a valid URL").or(z.literal("")).optional(),
});

type FormValues = z.infer<typeof schema>;

export default function AdminCategories() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);

  const { data: categories, isLoading } = useListCategories({ query: { queryKey: getListCategoriesQueryKey() } });
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", description: "", imageUrl: "" },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });

  const openCreate = () => {
    setEditing(null);
    form.reset({ name: "", description: "", imageUrl: "" });
    setOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    form.reset({ name: cat.name, description: cat.description ?? "", imageUrl: cat.imageUrl ?? "" });
    setOpen(true);
  };

  const onSubmit = (data: FormValues) => {
    if (editing) {
      updateCategory.mutate({ id: editing.id, data }, {
        onSuccess: () => { toast.success("Category updated"); setOpen(false); invalidate(); },
        onError: () => toast.error("Failed to update category"),
      });
    } else {
      createCategory.mutate({ data }, {
        onSuccess: () => { toast.success("Category created"); setOpen(false); invalidate(); },
        onError: () => toast.error("Failed to create category"),
      });
    }
  };

  const handleDelete = (cat: Category) => {
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    deleteCategory.mutate({ id: cat.id }, {
      onSuccess: () => { toast.success("Category deleted"); invalidate(); },
      onError: () => toast.error("Failed to delete category"),
    });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="page-title-admin-categories">Categories</h1>
          <p className="text-muted-foreground text-sm">{categories?.length ?? 0} categories</p>
        </div>
        <Button onClick={openCreate} data-testid="btn-create-category">
          <Plus className="w-4 h-4 mr-1" />
          Add Category
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories?.map((cat) => (
            <div key={cat.id} className="bg-card border border-card-border rounded-xl p-4 flex items-start gap-3" data-testid={`admin-category-${cat.id}`}>
              {cat.imageUrl ? (
                <img src={cat.imageUrl} alt={cat.name} className="w-12 h-12 object-cover rounded-lg shrink-0" />
              ) : (
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                  <Tag className="w-6 h-6 text-primary" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-semibold" data-testid={`text-category-name-${cat.id}`}>{cat.name}</p>
                {cat.description && <p className="text-xs text-muted-foreground mt-0.5 truncate">{cat.description}</p>}
                <p className="text-xs text-muted-foreground mt-1">{cat.productCount} products</p>
              </div>
              <div className="flex gap-1 shrink-0">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(cat)} data-testid={`btn-edit-category-${cat.id}`}>
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(cat)} data-testid={`btn-delete-category-${cat.id}`}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))}
          {categories?.length === 0 && (
            <div className="col-span-3 py-16 text-center text-muted-foreground">No categories yet</div>
          )}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Category" : "Add Category"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl><Input {...field} data-testid="input-category-name" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl><Textarea {...field} data-testid="input-category-description" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="imageUrl" render={({ field }) => (
                <FormItem>
                  <FormLabel>Image URL</FormLabel>
                  <FormControl><Input type="url" placeholder="https://..." {...field} data-testid="input-category-image" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="flex justify-end gap-3">
                <Button variant="outline" type="button" onClick={() => setOpen(false)} data-testid="btn-cancel-category">Cancel</Button>
                <Button type="submit" disabled={createCategory.isPending || updateCategory.isPending} data-testid="btn-save-category">
                  {createCategory.isPending || updateCategory.isPending ? "Saving..." : editing ? "Save Changes" : "Add Category"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
