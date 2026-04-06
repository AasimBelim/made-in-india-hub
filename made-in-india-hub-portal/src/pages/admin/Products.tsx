import { useEffect, useState, useRef } from "react";
import DashboardLayout from "./../../layouts/DashboardLayout";
import { Edit, Trash, Plus, X, Upload, Package, Eye, ChevronLeft, ChevronRight, Search, Settings, SlidersHorizontal } from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";
import { getAllProductsApi, createProductApi, updateProductApi, deleteProductApi } from "../../api/products.api";
import { getAllCategoriesApi } from "../../api/categories.api";
import { getAllStoresApi } from "../../api/Stores.api";
import ConfirmDeleteModal from "../../components/common/ConfirmDeleteModal";
import AttributeSectionWithManager from "../../components/product-attributes/Attributesectionwithmanager";
import { useNavigate } from "react-router-dom";

type Product = { id: number; productName: string; slug: string; description?: string | null; price: number; comparePrice?: number | null; stock: number; sku: string; categoryId?: number | null; storeId?: number | null; featuredImage?: string | null; status: boolean; createdAt: string; attributes?: any[] };
type Category = { id: number; categoryName: string };
type Store = { id: number; storeName: string };

const ProductsPage = () => {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { user, activeRole } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [storeFilter, setStoreFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [appliedSearch, setAppliedSearch] = useState("");
  const didFetch = useRef(false);

  const emptyForm = () => ({ productName: "", slug: "", description: "", price: "", comparePrice: "", stock: "", sku: "", categoryId: "", storeId: "", status: true, productImage: null as File | null, existingImageName: "", attributes: {} as Record<number, any> });
  const [form, setForm] = useState(emptyForm());

  const fetchAllProducts = async (page = 1) => {
    try {
      setLoading(true);
      const hasFilters = appliedSearch || categoryFilter || storeFilter || statusFilter;
      const params: any = hasFilters ? { limit: -1, page: 1 } : { page };
      const res = await getAllProductsApi(params);
      const raw = res.data?.products || [];
      const mapped = raw.map((item: any) => ({
        id: item.id, productName: item.name || "", slug: item.slug || "",
        description: item.description || "", price: Number(item.price) || 0,
        comparePrice: item.compareAtPrice ? Number(item.compareAtPrice) : null,
        stock: Number(item.stock) || 0, sku: item.sku || "",
        categoryId: item.categoryId ?? null, storeId: item.storeId ?? null,
        featuredImage: item.featuredImage ?? null, status: Boolean(item.status),
        createdAt: item.createdAt || new Date().toISOString(), attributes: item.attributes || []
      }));
      setAllProducts(mapped);
      if (!hasFilters) {
        setTotalPages(res.data.pagination?.totalPages || 1);
        setCurrentPage(res.data.pagination?.currentPage || page);
      } else { setTotalPages(1); setCurrentPage(1); }
    } catch { toast.error("Failed to fetch products"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAllProducts(currentPage); }, [currentPage, appliedSearch, categoryFilter, storeFilter, statusFilter]);

  const fetchCategories = async () => {
    try {
      const res = await getAllCategoriesApi({ limit: -1 });
      const flatten = (arr: any[]): Category[] => arr.flatMap((c) => [{ id: c.id, categoryName: c.name }, ...(c.children ? flatten(c.children) : [])]);
      setCategories(Array.isArray(res.data?.data) ? flatten(res.data.data) : []);
    } catch { console.error("Failed to fetch categories"); }
  };

  const fetchStores = async () => {
    try { const res = await getAllStoresApi({ limit: -1 }); setStores(res.data?.stores || []); }
    catch { console.error("Failed to fetch stores"); }
  };

  useEffect(() => {
    if (didFetch.current) return;
    didFetch.current = true;
    fetchCategories();
    fetchStores();
  }, []);

  const filteredProducts = allProducts.filter((p) => {
    const q = appliedSearch.toLowerCase();
    return (
      (!q || p.productName.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) &&
      (!categoryFilter || p.categoryId?.toString() === categoryFilter) &&
      (!storeFilter || p.storeId?.toString() === storeFilter) &&
      (!statusFilter || p.status.toString() === statusFilter)
    );
  });

  useEffect(() => { setCurrentPage(1); }, [appliedSearch, categoryFilter, storeFilter, statusFilter]);

  const paginatedProducts = filteredProducts;
  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);
  const hasPrev = currentPage > 1;
  const hasNext = currentPage < totalPages;

  const generateSlug = (name: string) => name.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
  const handleAddClick = () => { setSelectedProduct(null); setForm(emptyForm()); setShowForm(true); };
  const handleCancel = () => { setSelectedProduct(null); setShowForm(false); setForm(emptyForm()); };

  const handleEditClick = (product: Product) => {
    setSelectedProduct(product);
    const formattedAttributes: Record<number, any> = {};
    product.attributes?.forEach((attr: any) => { formattedAttributes[attr.attributeId] = attr.option?.id ?? attr.customValue; });
    setForm({ productName: product.productName, slug: product.slug, description: product.description || "", price: product.price.toString(), comparePrice: product.comparePrice?.toString() || "", stock: product.stock.toString(), sku: product.sku, categoryId: product.categoryId?.toString() || "", storeId: product.storeId?.toString() || "", status: product.status, productImage: null, existingImageName: product.featuredImage || "", attributes: formattedAttributes });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.productName.trim()) { toast.error("Product name is required"); return; }
    if (!activeRole) { toast.error("No active role selected"); return; }
    if (!selectedProduct && !form.productImage) { toast.error("Product image is required"); return; }
    try {
      setLoading(true);
      const fd = new FormData();
      fd.append("name", form.productName); fd.append("slug", form.slug);
      fd.append("description", form.description || ""); fd.append("shortDescription", form.description || "");
      fd.append("storeId", String(Number(form.storeId))); fd.append("categoryId", String(Number(form.categoryId)));
      fd.append("price", String(Number(form.price))); fd.append("compareAtPrice", form.comparePrice ? String(Number(form.comparePrice)) : "");
      fd.append("stock", String(Number(form.stock))); fd.append("sku", form.sku); fd.append("status", String(form.status));
      fd.append("productStatus", "active"); fd.append("metaTitle", form.productName); fd.append("metaDescription", form.description || "");
      fd.append("createdBy", String(user?.id)); fd.append("currentrole", activeRole.toLowerCase());
      const attributesArray = Object.entries(form.attributes).map(([attributeId, value]) => ({ attributeId: Number(attributeId), optionId: typeof value === "number" ? value : null, customValue: typeof value !== "number" ? value : null }));
      if (attributesArray.length > 0) fd.append("attributes", JSON.stringify(attributesArray));
      if (form.productImage) fd.append("featuredImage", form.productImage);
      if (selectedProduct) { await updateProductApi(selectedProduct.id, fd); toast.success("Product updated successfully"); }
      else { await createProductApi(fd); toast.success("Product created successfully"); }
      await fetchAllProducts(); handleCancel();
    } catch (error: any) { toast.error(error?.response?.data?.error || "Action failed"); }
    finally { setLoading(false); }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      setDeleteLoading(true);
      await deleteProductApi(deleteId, { currentrole: activeRole?.toLowerCase() });
      toast.success("Product deleted successfully");
      await fetchAllProducts(); setDeleteModalOpen(false); setDeleteId(null);
    } catch { toast.error("Delete failed"); }
    finally { setDeleteLoading(false); }
  };

  const activeFilterCount = [categoryFilter, storeFilter, statusFilter, appliedSearch].filter(Boolean).length;
  const clearAllFilters = () => { setSearchQuery(""); setAppliedSearch(""); setCategoryFilter(""); setStoreFilter(""); setStatusFilter(""); };

  return (
    <DashboardLayout title="Products" subtitle={`${filteredProducts.length} products`}>
      <div className="space-y-4 sm:space-y-6">

        {/* ── Toolbar: search + filter toggle + action buttons ── */}
        <div className="bg-white rounded-xl border shadow-sm p-3 sm:p-4">

          {/* Top row — always visible */}
          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") setAppliedSearch(searchQuery); }}
                className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm"
              />
            </div>

            {/* Filter toggle — mobile only */}
            <button
              onClick={() => setFiltersOpen(v => !v)}
              className={`lg:hidden relative flex items-center gap-1.5 px-3 py-2 text-sm border rounded-lg transition-colors ${filtersOpen || activeFilterCount > 0 ? "bg-indigo-50 border-indigo-300 text-indigo-700" : "border-gray-300 text-gray-600 hover:bg-gray-50"}`}
            >
              <SlidersHorizontal size={15} />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-indigo-600 text-white text-xs flex items-center justify-center leading-none">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Desktop filter dropdowns */}
            <div className="hidden lg:flex items-center gap-2 flex-1">
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm">
                <option value="">All Categories</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.categoryName}</option>)}
              </select>
              <select value={storeFilter} onChange={(e) => setStoreFilter(e.target.value)} className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm">
                <option value="">All Stores</option>
                {stores.map((s) => <option key={s.id} value={s.id}>{s.storeName}</option>)}
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm">
                <option value="">All Statuses</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>

            {/* Action buttons */}
            <button onClick={() => navigate("/admin/attributes")} className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap">
              <Settings size={15} /><span className="hidden lg:inline">Attributes</span>
            </button>
            <button onClick={handleAddClick} className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap">
              <Plus size={15} /><span className="hidden sm:inline">Add Product</span>
            </button>
          </div>

          {/* Mobile filter panel — collapsible */}
          {filtersOpen && (
            <div className="lg:hidden mt-3 pt-3 border-t space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="w-full px-2 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm">
                  <option value="">All Categories</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.categoryName}</option>)}
                </select>
                <select value={storeFilter} onChange={(e) => setStoreFilter(e.target.value)} className="w-full px-2 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm">
                  <option value="">All Stores</option>
                  {stores.map((s) => <option key={s.id} value={s.id}>{s.storeName}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full px-2 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm">
                  <option value="">All Statuses</option>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
                <button onClick={() => navigate("/admin/attributes")} className="w-full flex items-center justify-center gap-1.5 px-2 py-2 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50">
                  <Settings size={15} /> Attributes
                </button>
              </div>
            </div>
          )}

          {/* Active filter chips */}
          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t">
              {appliedSearch && <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">Search: {appliedSearch}<button onClick={() => { setSearchQuery(""); setAppliedSearch(""); }}><X size={12} /></button></span>}
              {categoryFilter && <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">{categories.find(c => c.id.toString() === categoryFilter)?.categoryName || "Category"}<button onClick={() => setCategoryFilter("")}><X size={12} /></button></span>}
              {storeFilter && <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">{stores.find(s => s.id.toString() === storeFilter)?.storeName || "Store"}<button onClick={() => setStoreFilter("")}><X size={12} /></button></span>}
              {statusFilter && <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">{statusFilter === "true" ? "Active" : "Inactive"}<button onClick={() => setStatusFilter("")}><X size={12} /></button></span>}
              <button onClick={clearAllFilters} className="px-3 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded">Clear All</button>
            </div>
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden lg:block bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>{["Product","SKU","Price","Stock","Status","Actions"].map((h) => (<th key={h} className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-gray-600 whitespace-nowrap ${h==="Actions"?"text-right":"text-left"}`}>{h}</th>))}</tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {loading ? (
                  <tr><td colSpan={6} className="px-6 py-10 text-center"><div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent" /><p className="mt-2 text-sm text-gray-500">Loading...</p></td></tr>
                ) : paginatedProducts.length === 0 ? (
                  <tr><td colSpan={6} className="px-6 py-10 text-center text-sm text-gray-500">No products found</td></tr>
                ) : paginatedProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="h-10 w-10 flex items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 flex-shrink-0"><Package size={20} /></div><div className="min-w-0 max-w-xs"><p className="font-medium text-gray-900 truncate">{product.productName}</p><p className="text-xs text-gray-500 truncate">{product.description || "No description"}</p></div></div></td>
                    <td className="px-4 py-3"><code className="text-xs bg-gray-100 px-2 py-1 rounded">{product.sku}</code></td>
                    <td className="px-4 py-3"><span className="font-medium text-gray-900">₹{Number(product.price).toFixed(2)}</span>{product.comparePrice != null && <span className="block text-xs text-gray-400 line-through">₹{Number(product.comparePrice).toFixed(2)}</span>}</td>
                    <td className="px-4 py-3"><span className={`text-sm ${product.stock > 0 ? "text-gray-900" : "text-red-600 font-medium"}`}>{product.stock}</span></td>
                    <td className="px-4 py-3"><span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${product.status ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{product.status ? "Active" : "Inactive"}</span></td>
                    <td className="px-4 py-3"><div className="flex justify-end gap-1"><button onClick={() => navigate(`/admin/products/${product.id}`)} className="p-1.5 rounded-md hover:bg-indigo-50 text-indigo-600 transition-colors"><Eye size={16} /></button><button onClick={() => handleEditClick(product)} className="p-1.5 rounded-md hover:bg-gray-100 text-gray-600 transition-colors"><Edit size={16} /></button><button onClick={() => { setDeleteId(product.id); setDeleteModalOpen(true); }} className="p-1.5 rounded-md hover:bg-red-50 text-red-600 transition-colors"><Trash size={16} /></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!appliedSearch && !categoryFilter && !storeFilter && !statusFilter && totalPages > 1 && (
            <div className="border-t bg-gray-50 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-sm text-gray-600">Page {currentPage} of {totalPages}</p>
              <div className="flex items-center gap-1">
                <button disabled={!hasPrev} onClick={() => { const p = currentPage-1; setCurrentPage(p); fetchAllProducts(p); }} className="p-2 rounded-md border disabled:opacity-50 hover:bg-gray-100 disabled:cursor-not-allowed transition-colors"><ChevronLeft size={16} /></button>
                {pageNumbers.slice(Math.max(0,currentPage-3),Math.min(totalPages,currentPage+2)).map((p) => (<button key={p} onClick={() => { setCurrentPage(p); fetchAllProducts(p); }} className={`px-3 py-1.5 text-sm rounded-md border transition-colors ${p===currentPage?"bg-indigo-600 text-white border-indigo-600":"hover:bg-gray-100 border-gray-300"}`}>{p}</button>))}
                <button disabled={!hasNext} onClick={() => { const p = currentPage+1; setCurrentPage(p); fetchAllProducts(p); }} className="p-2 rounded-md border disabled:opacity-50 hover:bg-gray-100 disabled:cursor-not-allowed transition-colors"><ChevronRight size={16} /></button>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Cards */}
        <div className="lg:hidden space-y-3">
          {loading ? (
            <div className="bg-white rounded-lg border shadow-sm p-8 text-center"><div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent" /><p className="mt-2 text-sm text-gray-500">Loading...</p></div>
          ) : paginatedProducts.length === 0 ? (
            <div className="bg-white rounded-lg border shadow-sm p-8 text-center text-sm text-gray-500">No products found</div>
          ) : paginatedProducts.map((product) => (
            <div key={product.id} className="bg-white rounded-lg border shadow-sm p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3 mb-3">
                <div className="h-12 w-12 flex items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 flex-shrink-0"><Package size={24} /></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1"><h3 className="font-medium text-gray-900 truncate">{product.productName}</h3><span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium flex-shrink-0 ${product.status?"bg-green-100 text-green-800":"bg-red-100 text-red-800"}`}>{product.status?"Active":"Inactive"}</span></div>
                  <p className="text-sm text-gray-500 line-clamp-2 mb-2">{product.description||"No description"}</p>
                  <div className="flex items-center gap-3 flex-wrap"><code className="text-xs bg-gray-100 px-2 py-1 rounded">{product.sku}</code><span className="text-sm font-medium text-gray-900">₹{Number(product.price).toFixed(2)}</span><span className="text-xs text-gray-500">Stock: {product.stock}</span></div>
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <span className="text-xs text-gray-500">{new Date(product.createdAt).toLocaleDateString()}</span>
                <div className="flex items-center gap-1">
                  <button onClick={() => navigate(`/admin/products/${product.id}`)} className="p-2 rounded-md hover:bg-indigo-50 text-indigo-600 transition-colors"><Eye size={16} /></button>
                  <button onClick={() => handleEditClick(product)} className="p-2 rounded-md hover:bg-gray-100 text-gray-600 transition-colors"><Edit size={16} /></button>
                  <button onClick={() => { setDeleteId(product.id); setDeleteModalOpen(true); }} className="p-2 rounded-md hover:bg-red-50 text-red-600 transition-colors"><Trash size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showForm && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={handleCancel} />
          <div className="fixed right-0 top-0 z-50 h-full w-full sm:w-[480px] md:w-[520px] bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b px-4 sm:px-6 py-4 bg-gray-50">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900">{selectedProduct?"Edit Product":"Add Product"}</h2>
              <button onClick={handleCancel} className="text-xl text-gray-400 hover:text-gray-700 p-1">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div><label className="block mb-1.5 text-sm font-medium text-gray-700">Product Name <span className="text-red-500">*</span></label><input type="text" value={form.productName} onChange={(e) => { const n=e.target.value; setForm(p=>({...p,productName:n,slug:generateSlug(n)})); }} placeholder="e.g. Premium T-Shirt" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" required /></div>
                <div><label className="block mb-1.5 text-sm font-medium text-gray-700">Slug <span className="text-red-500">*</span></label><input type="text" value={form.slug} onChange={(e) => setForm(p=>({...p,slug:e.target.value}))} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" required /><p className="mt-1 text-xs text-gray-400">Auto-generated from product name</p></div>
                <div className="grid grid-cols-2 gap-3"><div><label className="block mb-1.5 text-sm font-medium text-gray-700">Price <span className="text-red-500">*</span></label><input type="number" step="0.01" value={form.price} onChange={(e) => setForm(p=>({...p,price:e.target.value}))} placeholder="0.00" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" required /></div><div><label className="block mb-1.5 text-sm font-medium text-gray-700">Compare Price</label><input type="number" step="0.01" value={form.comparePrice} onChange={(e) => setForm(p=>({...p,comparePrice:e.target.value}))} placeholder="0.00" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" /></div></div>
                <div className="grid grid-cols-2 gap-3"><div><label className="block mb-1.5 text-sm font-medium text-gray-700">Stock <span className="text-red-500">*</span></label><input type="number" value={form.stock} onChange={(e) => setForm(p=>({...p,stock:e.target.value}))} placeholder="0" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" required /></div><div><label className="block mb-1.5 text-sm font-medium text-gray-700">SKU <span className="text-red-500">*</span></label><input type="text" value={form.sku} onChange={(e) => setForm(p=>({...p,sku:e.target.value}))} placeholder="PRD-001" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" required /></div></div>
                <div><label className="block mb-1.5 text-sm font-medium text-gray-700">Category</label><select value={form.categoryId} onChange={(e) => setForm(p=>({...p,categoryId:e.target.value}))} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"><option value="">Select category</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.categoryName}</option>)}</select></div>
                <div><label className="block mb-1.5 text-sm font-medium text-gray-700">Store</label><select value={form.storeId} onChange={(e) => setForm(p=>({...p,storeId:e.target.value,attributes:{}}))} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"><option value="">Select store</option>{stores.map((s) => <option key={s.id} value={s.id}>{s.storeName}</option>)}</select></div>
                <div><label className="block mb-1.5 text-sm font-medium text-gray-700">Description</label><textarea value={form.description} onChange={(e) => setForm(p=>({...p,description:e.target.value}))} rows={3} placeholder="Product description" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none text-sm" /></div>
                <AttributeSectionWithManager storeId={form.storeId?Number(form.storeId):undefined} initialValues={form.attributes} onChange={(attrValues) => setForm(p=>({...p,attributes:attrValues}))} />
                <div><label className="flex items-center gap-3 cursor-pointer"><input type="checkbox" checked={form.status} onChange={(e) => setForm(p=>({...p,status:e.target.checked}))} className="h-4 w-4 rounded border-gray-300 text-indigo-600" /><span className="text-sm text-gray-700">Active Status</span></label></div>
                <div><label className="block mb-1.5 text-sm font-medium text-gray-700">Product Image</label><div className="flex items-center gap-3"><label htmlFor="product-image" className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-all"><Upload size={16} className="text-gray-500 flex-shrink-0" /><span className="text-sm text-gray-600 truncate">{form.productImage?form.productImage.name:form.existingImageName||"Upload Image"}</span><input type="file" id="product-image" accept="image/*" onChange={(e) => { const f=e.target.files?.[0]; if(f) setForm(p=>({...p,productImage:f})); }} className="hidden" /></label>{(form.productImage||form.existingImageName)&&<button type="button" onClick={() => setForm(p=>({...p,productImage:null,existingImageName:""}))} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all flex-shrink-0"><X size={18} /></button>}</div></div>
                <div className="flex gap-3 pt-2"><button type="button" onClick={handleCancel} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-all">Cancel</button><button type="submit" disabled={loading} className="flex-1 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all">{loading?"Saving...":selectedProduct?"Update Product":"Add Product"}</button></div>
              </form>
            </div>
          </div>
        </>
      )}
      <ConfirmDeleteModal open={deleteModalOpen} title="Delete Product" description="Are you sure you want to delete this product? This action cannot be undone." loading={deleteLoading} onClose={() => { setDeleteModalOpen(false); setDeleteId(null); }} onConfirm={confirmDelete} />
    </DashboardLayout>
  );
};

export default ProductsPage;