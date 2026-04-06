import { useEffect, useState, useRef } from "react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import {
  Edit, Trash, Plus, ChevronLeft, ChevronRight,
  ChevronDown, ChevronRight as ChevronRightIcon
} from "lucide-react";
import { toast } from "react-toastify";
import {
  createCategoryApi, getAllCategoriesApi,
  updateCategoryApi, deleteCategoryApi,
} from "../../../api/categories.api";
import ConfirmDeleteModal from "../../../components/common/ConfirmDeleteModal";
import React from "react";

type ImageMeta = { fileName: string; mimeType: string; fileSize: number; width: number; height: number };
type Category = {
  id: number; name: string; description?: string | null;
  parentCategoryId?: number; image?: string | ImageMeta | null;
  bannerImage?: string | ImageMeta | null; itemCount?: number; children?: Category[];
};

const CategoryList = () => {
  const [categories,         setCategories]         = useState<Category[]>([]);
  const [loading,            setLoading]            = useState(false);
  const [selectedCategory,   setSelectedCategory]   = useState<Category | null>(null);
  const [showForm,           setShowForm]           = useState(false);
  const [deleteModalOpen,    setDeleteModalOpen]    = useState(false);
  const [deleteId,           setDeleteId]           = useState<number | null>(null);
  const [deleteLoading,      setDeleteLoading]      = useState(false);
  const [allCategories,      setAllCategories]      = useState<Category[]>([]);
  const [expandedCategories, setExpandedCategories] = useState<Set<number>>(new Set());
  const [page,               setPage]               = useState(1);
  const [totalPages,         setTotalPages]         = useState(1);
  const hasFetched = useRef(false);

  const [form, setForm] = useState({ name: "", description: "", parentCategoryId: "" });

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    fetchCategories(1);
  }, []);

  const fetchCategories = async (pageNum: number) => {
    try {
      setLoading(true);
      const res = await getAllCategoriesApi({ page: pageNum });
      if (res.data?.status) {
        setCategories(res.data.data || []);
        setTotalPages(res.data.totalPages || 1);
        setPage(res.data.page || 1);
      }
    } catch { toast.error("Failed to fetch categories"); }
    finally { setLoading(false); }
  };

  const fetchAllCategoriesForDropdown = async () => {
    try {
      const res = await getAllCategoriesApi({ limit: -1 });
      if (res.data?.status) {
        const flatten = (arr: any[]): Category[] =>
          arr.flatMap((c) => [{ ...c, children: undefined }, ...(c.children ? flatten(c.children) : [])]);
        setAllCategories(flatten(res.data.data || []));
      }
    } catch { console.error("Failed to fetch all categories for dropdown"); }
  };

  const toggleExpand = (id: number) => {
    setExpandedCategories(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  };

  const handleAddClick = async () => {
    setSelectedCategory(null);
    setForm({ name: "", description: "", parentCategoryId: "" });
    await fetchAllCategoriesForDropdown();
    setShowForm(true);
  };

  const handleEditClick = async (cat: Category) => {
    setSelectedCategory(cat);
    setForm({ name: cat.name, description: cat.description || "", parentCategoryId: cat.parentCategoryId?.toString() || "" });
    await fetchAllCategoriesForDropdown();
    setShowForm(true);
  };

  const handleCancel = () => {
    setSelectedCategory(null);
    setShowForm(false);
    setForm({ name: "", description: "", parentCategoryId: "" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error("Category name is required"); return; }
    const payload = {
      name: form.name.trim(),
      description: form.description || null,
      parentCategoryId: form.parentCategoryId ? Number(form.parentCategoryId) : 0,
    };
    try {
      setLoading(true);
      if (selectedCategory) { await updateCategoryApi(selectedCategory.id, payload); toast.success("Category updated"); }
      else { await createCategoryApi(payload); toast.success("Category added"); }
      await fetchCategories(page);
      await fetchAllCategoriesForDropdown();
      handleCancel();
    } catch (error: any) { toast.error(error?.response?.data?.message || "Action failed"); }
    finally { setLoading(false); }
  };

  const openDeleteModal = (cat: Category) => {
    if ((cat?.itemCount ?? 0) > 0) { toast.error(`This category has ${cat.itemCount} product(s). Delete them first.`); return; }
    setDeleteId(cat.id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      setDeleteLoading(true);
      await deleteCategoryApi(deleteId);
      toast.success("Category deleted");
      await fetchCategories(page);
      await fetchAllCategoriesForDropdown();
      setDeleteModalOpen(false);
      setDeleteId(null);
    } catch (error: any) { toast.error(error?.response?.data?.message || "Delete failed"); }
    finally { setDeleteLoading(false); }
  };

  const getPageNumbers = () => {
    const pages: number[] = [];
    const maxVisible = 5;
    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push(-1);
      const start = Math.max(2, page - 1);
      const end   = Math.min(totalPages - 1, page + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (page < totalPages - 2) pages.push(-1);
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <DashboardLayout title="Categories" subtitle="Manage product categories">
      <div className="space-y-4 sm:space-y-6">

        {/* ── Action bar (below white header bar) ───────────────────────── */}
        <div className="flex justify-end">
          <button onClick={handleAddClick}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors flex items-center gap-2">
            <Plus size={18} /> Add Category
          </button>
        </div>

        {/* ── Desktop Table ─────────────────────────────────────────────── */}
        <div className="hidden lg:block bg-white rounded-xl border shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {["Category", "Description", "Products", "Actions"].map((h) => (
                  <th key={h} className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-gray-600 ${h === "Actions" ? "text-right" : "text-left"}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {loading && categories.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent" />
                  <p className="mt-2 text-sm">Loading categories...</p>
                </td></tr>
              ) : categories.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500">No categories found</td></tr>
              ) : categories.map((cat) => (
                <React.Fragment key={cat.id}>
                  <tr className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900">{cat.name}</span>
                        {cat.children && cat.children.length > 0 && (
                          <>
                            <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">{cat.children.length}</span>
                            <button onClick={() => toggleExpand(cat.id)} className="p-1 hover:bg-gray-200 rounded transition-colors">
                              {expandedCategories.has(cat.id) ? <ChevronDown size={16} className="text-gray-600" /> : <ChevronRightIcon size={16} className="text-gray-600" />}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600"><span className="line-clamp-2">{cat.description || "-"}</span></td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{cat.itemCount ?? 0}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => handleEditClick(cat)} className="p-1.5 rounded-md hover:bg-gray-100 text-gray-600 transition-colors"><Edit size={16} /></button>
                        <button onClick={() => openDeleteModal(cat)} className="p-1.5 rounded-md hover:bg-red-50 text-red-600 transition-colors"><Trash size={16} /></button>
                      </div>
                    </td>
                  </tr>
                  {expandedCategories.has(cat.id) && cat.children?.map((child) => (
                    <tr key={child.id} className="bg-gray-50 hover:bg-gray-100 transition-colors">
                      <td className="px-4 py-3"><div className="pl-8 flex items-center gap-2"><span className="text-sm text-gray-700">{child.name}</span></div></td>
                      <td className="px-4 py-3 text-sm text-gray-600"><span className="line-clamp-2">{child.description || "-"}</span></td>
                      <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{child.itemCount ?? 0}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button onClick={() => handleEditClick(child)} className="p-1.5 rounded-md hover:bg-gray-100 text-gray-600 transition-colors"><Edit size={16} /></button>
                          <button onClick={() => openDeleteModal(child)} className="p-1.5 rounded-md hover:bg-red-50 text-red-600 transition-colors"><Trash size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="border-t bg-gray-50 flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3">
              <p className="text-sm text-gray-600">Page {page} of {totalPages}</p>
              <div className="flex items-center gap-1">
                <button disabled={page === 1} onClick={() => fetchCategories(page - 1)} className="p-2 rounded-md border disabled:opacity-50 hover:bg-gray-100 disabled:cursor-not-allowed transition-colors"><ChevronLeft size={16} /></button>
                {getPageNumbers().map((p, idx) =>
                  p === -1 ? <span key={`e-${idx}`} className="px-2 text-gray-400">...</span> : (
                    <button key={p} onClick={() => fetchCategories(p)} className={`px-3 py-1.5 text-sm rounded-md border transition-colors ${p === page ? "bg-indigo-600 text-white border-indigo-600" : "hover:bg-gray-100 border-gray-300"}`}>{p}</button>
                  )
                )}
                <button disabled={page === totalPages} onClick={() => fetchCategories(page + 1)} className="p-2 rounded-md border disabled:opacity-50 hover:bg-gray-100 disabled:cursor-not-allowed transition-colors"><ChevronRight size={16} /></button>
              </div>
            </div>
          )}
        </div>

        {/* ── Mobile Cards ──────────────────────────────────────────────── */}
        <div className="lg:hidden space-y-3">
          {loading && categories.length === 0 ? (
            <div className="bg-white rounded-lg border shadow-sm p-8 text-center">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent" />
              <p className="mt-2 text-sm text-gray-500">Loading categories...</p>
            </div>
          ) : categories.length === 0 ? (
            <div className="bg-white rounded-lg border shadow-sm p-8 text-center text-gray-500">No categories found</div>
          ) : categories.map((cat) => (
            <div key={cat.id} className="bg-white rounded-lg border shadow-sm overflow-hidden">
              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 text-base truncate">{cat.name}</h3>
                    {cat.children && cat.children.length > 0 && (
                      <>
                        <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full flex-shrink-0">{cat.children.length}</span>
                        <button onClick={() => toggleExpand(cat.id)} className="p-1 hover:bg-gray-100 rounded transition-colors flex-shrink-0">
                          {expandedCategories.has(cat.id) ? <ChevronDown size={18} className="text-gray-600" /> : <ChevronRightIcon size={18} className="text-gray-600" />}
                        </button>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                    <button onClick={() => handleEditClick(cat)} className="p-2 rounded-md hover:bg-gray-100 text-gray-600 transition-colors"><Edit size={16} /></button>
                    <button onClick={() => openDeleteModal(cat)} className="p-2 rounded-md hover:bg-red-50 text-red-600 transition-colors"><Trash size={16} /></button>
                  </div>
                </div>
                <p className="text-sm text-gray-500 line-clamp-2">{cat.description || "No description"}</p>
                <div className="text-xs text-gray-500 mt-1">Products: {cat.itemCount ?? 0}</div>
              </div>
              {expandedCategories.has(cat.id) && cat.children && cat.children.length > 0 && (
                <div className="border-t bg-gray-50 px-4 py-2">
                  {cat.children.map((child) => (
                    <div key={child.id} className="flex items-start justify-between py-2 border-b border-gray-200 last:border-0">
                      <div className="flex-1 min-w-0 pl-4">
                        <h4 className="text-sm font-medium text-gray-700 truncate">{child.name}</h4>
                        <p className="text-xs text-gray-500 line-clamp-1">{child.description || "No description"}</p>
                        <div className="text-xs text-gray-500 mt-0.5">Products: {child.itemCount ?? 0}</div>
                      </div>
                      <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                        <button onClick={() => handleEditClick(child)} className="p-1.5 rounded-md hover:bg-gray-100 text-gray-600 transition-colors"><Edit size={14} /></button>
                        <button onClick={() => openDeleteModal(child)} className="p-1.5 rounded-md hover:bg-red-50 text-red-600 transition-colors"><Trash size={14} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {totalPages > 1 && (
            <div className="bg-white rounded-lg border shadow-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-gray-600">Page {page} of {totalPages}</p>
              </div>
              <div className="flex items-center justify-center gap-2">
                <button disabled={page === 1} onClick={() => fetchCategories(page - 1)} className="p-2 rounded-md border disabled:opacity-50 hover:bg-gray-100 disabled:cursor-not-allowed"><ChevronLeft size={16} /></button>
                <div className="flex gap-1">
                  {getPageNumbers().slice(0, 5).map((p, idx) =>
                    p === -1 ? <span key={`e-${idx}`} className="px-2 text-gray-400">...</span> : (
                      <button key={p} onClick={() => fetchCategories(p)} className={`px-3 py-1.5 text-sm rounded-md border ${p === page ? "bg-indigo-600 text-white" : "hover:bg-gray-100"}`}>{p}</button>
                    )
                  )}
                </div>
                <button disabled={page === totalPages} onClick={() => fetchCategories(page + 1)} className="p-2 rounded-md border disabled:opacity-50 hover:bg-gray-100 disabled:cursor-not-allowed"><ChevronRight size={16} /></button>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* ── Slide-in Form ─────────────────────────────────────────────────── */}
      {showForm && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={handleCancel} />
          <div className="fixed right-0 top-0 z-50 h-full w-full sm:w-[480px] md:w-[520px] bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b px-4 sm:px-6 py-4 bg-gray-50">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900">{selectedCategory ? "Edit Category" : "Add Category"}</h2>
              <button onClick={handleCancel} className="text-xl text-gray-400 hover:text-gray-700 p-1">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Category Name <span className="text-red-500">*</span></label>
                  <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Electronics"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" required />
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Description</label>
                  <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Category description" rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none text-sm" />
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Parent Category</label>
                  <select value={form.parentCategoryId} onChange={(e) => setForm({ ...form, parentCategoryId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm">
                    <option value="">No Parent (Top Level)</option>
                    {allCategories.filter((c) => c.id !== selectedCategory?.id).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={handleCancel} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
                  <button type="submit" disabled={loading} className="flex-1 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50">
                    {loading ? "Saving..." : selectedCategory ? "Update Category" : "Add Category"}
                  </button>
                </div>
              </form>
            </div>
          </div> 
        </>
      )}

      <ConfirmDeleteModal open={deleteModalOpen} title="Delete Category"
        description="Are you sure you want to delete this category? Subcategories will be detached."
        loading={deleteLoading} onClose={() => { setDeleteModalOpen(false); setDeleteId(null); }} onConfirm={confirmDelete} />
    </DashboardLayout>
  );
};

export default CategoryList;  