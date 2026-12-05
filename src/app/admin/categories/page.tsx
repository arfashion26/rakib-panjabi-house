"use client";

import * as React from "react";
import { Plus, Edit, Trash2, Loader2, X, AlertCircle, ArrowUp, ArrowDown, Home, Eye, EyeOff, Layers } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ImageUpload } from "@/components/admin/image-upload";
import { HomepageCategoryOrder } from "@/components/admin/homepage-category-order";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  order: number;
  is_featured: boolean;
  is_active: boolean;
  parent_id?: string | null;
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [editing, setEditing] = React.useState<Category | null>(null);
  const [isOpen, setIsOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [deleteConfirm, setDeleteConfirm] = React.useState<Category | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const loadCategories = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/categories");
      const data = await res.json();
      if (data.success) {
        setCategories(data.categories);
      } else {
        setCategories([]);
      }
    } catch {
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  function openNew() {
    setEditing({
      id: "",
      name: "",
      slug: "",
      description: "",
      image: "",
      order: categories.length + 1,
      is_featured: false,
      is_active: true,
      parent_id: null,
    });
    setIsOpen(true);
  }

  function openEdit(cat: Category) {
    setEditing({ ...cat });
    setIsOpen(true);
  }

  async function handleSave(category: Category) {
    setSaving(true);
    try {
      const method = category.id ? "PUT" : "POST";
      const url = category.id
        ? `/api/admin/categories?id=${category.id}`
        : "/api/admin/categories";

      // IMPORTANT: send empty strings as null (not undefined) so the API
      // can clear the field. Using `|| undefined` would drop the key from
      // the JSON entirely, leaving the old value untouched in the DB.
      const payload: Record<string, any> = {
        name: category.name,
        slug: category.slug || null,
        description: category.description ? category.description : null,
        image: category.image ? category.image : null,
        order: category.order,
        isFeatured: category.is_featured,
        isActive: category.is_active,
        parentId: category.parent_id || null,
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        toast.success(category.id ? "Category updated" : "Category created");
        setIsOpen(false);
        setEditing(null);
        loadCategories();
      } else {
        toast.error(data.error || "Failed to save category");
      }
    } catch {
      toast.error("Failed to save category");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(category: Category) {
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/categories?id=${category.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Category deleted");
        setDeleteConfirm(null);
        loadCategories();
      } else {
        toast.error(data.error || "Failed to delete");
      }
    } catch {
      toast.error("Failed to delete category");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <AdminPageHeader
        badge="Catalog Structure"
        title="Categories"
        description="Organize your product collections, featured categories, and homepage ordering"
        icon={<Layers className="h-5 w-5" />}
        stats={[
          { label: "Total", value: categories.length, tone: "gold" },
          {
            label: "Featured",
            value: categories.filter((c) => c.is_featured).length,
            tone: "blue",
          },
          {
            label: "Active",
            value: categories.filter((c) => c.is_active).length,
            tone: "emerald",
          },
        ]}
        actions={
          <Button
            onClick={openNew}
            className="h-10 rounded-xl bg-accent px-4 text-xs font-bold text-accent-foreground shadow-sm hover:bg-accent/90"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add Category
          </Button>
        }
      />

      {loading ? (
        <div className="rounded-2xl border border-border/70 bg-card py-16 text-center shadow-xs">
          <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-accent-text" />
          <p className="text-sm text-muted-foreground">Loading categories...</p>
        </div>
      ) : categories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center shadow-xs">
          <Layers className="mx-auto mb-3 h-10 w-10 text-muted-foreground/35" />
          <p className="text-sm font-semibold">No categories yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Click &quot;Add Category&quot; to create your first category
          </p>
          <Button
            onClick={openNew}
            className="mt-4 rounded-xl bg-accent font-bold text-accent-foreground hover:bg-accent/90"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add First Category
          </Button>
        </div>
      ) : (
        <>
          {/* Homepage Category Order — controls the display order of
              categories on the homepage's "Featured Categories" section. */}
          <div className="mb-6">
            <HomepageCategoryOrder categories={categories} />
          </div>

          <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead className="border-b border-border bg-muted/30">
                  <tr>
                  <th className="p-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Name</th>
                  <th className="p-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Slug</th>
                  <th className="p-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Order</th>
                  <th className="p-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Featured</th>
                  <th className="p-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                  <th className="p-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-muted/20">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-muted/40">
                          {cat.image ? (
                            <img
                              src={cat.image}
                              alt={cat.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Layers className="h-4 w-4 text-muted-foreground/45" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground">{cat.name}</p>
                          {cat.description && (
                            <p className="text-xs text-muted-foreground line-clamp-1">{cat.description}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-sm text-muted-foreground">{cat.slug}</td>
                    <td className="p-3 text-center text-sm">{cat.order}</td>
                    <td className="p-3 text-center">
                      {cat.is_featured && (
                        <Badge variant="secondary" className="bg-accent/10 text-accent-text">
                          Featured
                        </Badge>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      <Badge variant="secondary" className={cat.is_active ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}>
                        {cat.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => openEdit(cat)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-red-500"
                          onClick={() => setDeleteConfirm(cat)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}

      {/* Add/Edit Dialog */}
      {editing && (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogContent
            showCloseButton={false}
            className="flex max-h-[92vh] w-[95vw] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
          >
            {/* Sticky Executive Charcoal + Gold Header */}
            <DialogHeader className="relative shrink-0 overflow-hidden border-b border-primary-foreground/10 bg-primary px-6 py-4 text-left text-primary-foreground">
              <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-accent/20 blur-2xl" />
              <div className="relative flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/30">
                    <Layers className="h-5 w-5" />
                  </div>
                  <div>
                    <DialogTitle className="text-lg font-bold tracking-tight text-primary-foreground">
                      {editing.id ? "Edit Category" : "Add New Category"}
                    </DialogTitle>
                    <p className="mt-0.5 text-xs text-primary-foreground/70">
                      Configure category hierarchy, cover image, and visibility
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close modal"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-foreground/10 text-primary-foreground/80 transition-colors hover:bg-primary-foreground/20 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </DialogHeader>

            {/* Scrollable Card Body */}
            <div className="flex-1 overflow-y-auto bg-muted/30 px-5 py-5 sm:px-6">
              <div className="space-y-4">
                <div className="space-y-4 rounded-2xl border border-border/70 bg-card p-5 shadow-2xs">
                  {/* Parent Category selector — for sub-categories */}
                  <div className="space-y-1.5">
                    <Label htmlFor="cat-parent" className="text-xs font-semibold">
                      Parent Category (leave empty for main category)
                    </Label>
                    <select
                      id="cat-parent"
                      value={editing.parent_id || ""}
                      onChange={(e) => setEditing({ ...editing, parent_id: e.target.value || null })}
                      className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                    >
                      <option value="">— Main Category (no parent) —</option>
                      {categories
                        .filter((c) => !c.parent_id)
                        .filter((c) => c.id !== editing.id)
                        .map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="cat-name" className="text-xs font-semibold">
                        Category Name <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="cat-name"
                        value={editing.name}
                        onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                        className="h-10 rounded-xl"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cat-slug" className="text-xs font-semibold">
                        Slug (URL)
                      </Label>
                      <Input
                        id="cat-slug"
                        placeholder="auto-generated if empty"
                        value={editing.slug}
                        onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                        className="h-10 rounded-xl font-mono text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="cat-desc" className="text-xs font-semibold">
                      Description
                    </Label>
                    <Textarea
                      id="cat-desc"
                      rows={3}
                      value={editing.description || ""}
                      onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                      className="rounded-xl"
                    />
                  </div>
                </div>

                {/* Category Image Card */}
                <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-2xs">
                  <ImageUpload
                    label="Category Cover Image"
                    value={editing.image || ""}
                    onChange={(url) => setEditing({ ...editing, image: url })}
                    folder={`categories/${editing.slug || "general"}`}
                    aspectRatio="aspect-[3/4]"
                    hint="Recommended: 450×600px (portrait). Shown on homepage featured categories."
                  />
                </div>

                {/* Display & Visibility Card */}
                <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border/70 bg-card p-5 shadow-2xs sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="cat-order" className="text-xs font-semibold">
                      Display Order
                    </Label>
                    <Input
                      id="cat-order"
                      type="number"
                      value={editing.order}
                      onChange={(e) => setEditing({ ...editing, order: parseInt(e.target.value) || 0 })}
                      className="h-10 rounded-xl"
                    />
                  </div>
                  <div className="flex items-end gap-3 pb-0.5">
                    <label className="flex flex-1 cursor-pointer items-center justify-between rounded-xl border border-border/70 bg-muted/20 px-3 py-2">
                      <span className="text-xs font-semibold">Featured</span>
                      <Switch
                        checked={editing.is_featured}
                        onCheckedChange={(v) => setEditing({ ...editing, is_featured: v })}
                      />
                    </label>
                    <label className="flex flex-1 cursor-pointer items-center justify-between rounded-xl border border-border/70 bg-muted/20 px-3 py-2">
                      <span className="text-xs font-semibold">Active</span>
                      <Switch
                        checked={editing.is_active}
                        onCheckedChange={(v) => setEditing({ ...editing, is_active: v })}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Bottom Footer */}
            <DialogFooter className="shrink-0 border-t border-border/70 bg-card px-6 py-4">
              <Button variant="outline" className="h-10 rounded-xl" onClick={() => setIsOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => handleSave(editing)}
                disabled={saving}
                className="h-10 rounded-xl bg-accent px-5 text-xs font-bold text-accent-foreground shadow-sm hover:bg-accent/90"
              >
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {editing.id ? "Save Changes" : "Create Category"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-500" />
                Delete Category?
              </DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <p className="text-sm text-muted-foreground">
                Are you sure you want to delete the category{" "}
                <strong className="text-foreground">{deleteConfirm.name}</strong>?
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Note: You can only delete categories that have no products. If this
                category has products, move them first.
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteConfirm(null)} disabled={deleting}>Cancel</Button>
              <Button variant="destructive" onClick={() => handleDelete(deleteConfirm)} disabled={deleting}>
                {deleting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Category
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
