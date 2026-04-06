import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Edit, Trash, Plus, X, Upload, Package, Search, Eye,
  ChevronLeft, ChevronRight, SlidersHorizontal,
} from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";
import {
  getAllProductsApi, createProductApi, updateProductApi, deleteProductApi,
} from "../../api/products.api";
import { getAllCategoriesApi } from "../../api/categories.api";
import ConfirmDeleteModal from "../../components/common/ConfirmDeleteModal";
import AttributeSectionWithManager from "../../components/product-attributes/Attributesectionwithmanager";

type Product = {
  id: number; productName: string; slug: string; description?: string | null;
  price: number; comparePrice?: number | null; stock: number; sku: string;
  categoryId?: number | null; storeId?: number | null; featuredImage?: string | null;
  status: boolean; createdAt: string; attributes?: any[];
};
type Category = { id: number; categoryName: string };
type Pagination = {
  currentPage: number; limit: number; totalProducts: number;
  totalPages: number; pages: number[]; hasNextPage: boolean; hasPreviousPage: boolean;
};

const VendorProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const { user, activeRole, stores, authLoading, loadStoresNow } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [showNoStoreModal, setShowNoStoreModal] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didFetch = useRef(false);

  const [form, setForm] = useState({
    productName: "", slug: "", description: "", price: "", comparePrice: "",
    stock: "", sku: "", categoryId: "", storeId: "", status: true,
    productImage: null as File | null, existingImageName: "",
    attributes: {} as Record<number, any>,
  });

  useEffect(() => {
    if (stores.length === 1) setForm(prev => ({ ...prev, storeId: String(stores[0].id) }));
  }, [stores]);

  // Re-fetch when page changes
  useEffect(() => {
    if (!user) return;
    fetchProducts(currentPage);
  }, [currentPage]);

  useEffect(() => {
    if (!user || didFetch.current) return;
    didFetch.current = true;
    fetchProducts(1);
    fetchCategories();
  }, [user]);

  const fetchProducts = async (page: number) => {
    try {
      setLoading(true);
      const res = await getAllProductsApi({
        currentrole: activeRole?.toLowerCase() || "vendor",
        page,
      });
      const raw = res.data?.products ?? [];
      const productsArray = Array.isArray(raw)
        ? raw.map((item: any) => ({
            id: item.id, productName: item.name, slug: item.slug,
            description: item.description, price: item.price,
            comparePrice: item.compareAtPrice, stock: item.stock, sku: item.sku,
            categoryId: item.categoryId, storeId: item.storeId,
            featuredImage: item.featuredImage, status: item.status,
            createdAt: item.createdAt, attributes: item.attributes || [],
          }))
        : [];
      setProducts(productsArray);
      if (res.data?.pagination) setPagination(res.data.pagination);
    } catch {
      toast.error("Failed to fetch products");
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await getAllCategoriesApi({ limit: -1 });
      const flatten = (arr: any[]): Category[] =>
        arr.flatMap((c) => [
          { id: c.id, categoryName: c.name },
          ...(c.children ? flatten(c.children) : []),
        ]);
      setCategories(Array.isArray(res.data?.data) ? flatten(res.data.data) : []);
    } catch { console.error("Failed to fetch categories"); }
  };

  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (searchQuery.length === 0 || searchQuery.length >= 3) {
      searchTimeoutRef.current = setTimeout(() => setDebouncedSearchQuery(searchQuery), 500);
    }
    return () => { if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current); };
  }, [searchQuery]);

  const generateSlug = (name: string) =>
    name.toLowerCase().trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const freshForm = () => ({
    productName: "", slug: "", description: "", price: "", comparePrice: "",
    stock: "", sku: "", categoryId: "",
    storeId: stores.length === 1 ? String(stores[0].id) : "",
    status: true, productImage: null as File | null,
    existingImageName: "", attributes: {} as Record<number, any>,
  });

  const handleAddClick = async () => {
    if (authLoading) return;
    if (stores.length === 0) await loadStoresNow();
    setSelectedProduct(null);
    setForm(freshForm());
    setShowForm(true);
  };

  const handleEditClick = (product: any) => {
    setSelectedProduct(product);
    const formattedAttributes = product.attributes?.reduce((acc: any, attr: any) => {
      if (attr.dataType === "select" || attr.dataType === "multiselect") {
        if (attr.option?.id != null) acc[attr.attributeId] = attr.option.id;
      } else {
        const value = attr.customValue ?? attr.value;
        if (value != null) acc[attr.attributeId] = value;
      }
      return acc;
    }, {}) || {};
    setForm({
      productName: product.productName, slug: product.slug,
      description: product.description || "",
      price: String(product.price),
      comparePrice: product.comparePrice != null ? String(product.comparePrice) : "",
      stock: String(product.stock), sku: product.sku,
      categoryId: product.categoryId != null ? String(product.categoryId) : "",
      storeId: product.storeId != null ? String(product.storeId) : "",
      status: product.status, productImage: null,
      existingImageName: product.featuredImage || "",
      attributes: formattedAttributes,
    });
    setShowForm(true);
  };

  const handleCancel = () => { setSelectedProduct(null); setShowForm(false); setForm(freshForm()); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.productName.trim()) { toast.error("Product name is required"); return; }
    if (!form.storeId) { setShowNoStoreModal(true); return; }
    if (!selectedProduct && !form.productImage) { toast.error("Product image is required"); return; }
    try {
      setLoading(true);
      const fd = new FormData();
      fd.append("name", form.productName);
      fd.append("slug", form.slug);
      fd.append("description", form.description || "");
      fd.append("shortDescription", form.description || "");
      fd.append("storeId", form.storeId);
      fd.append("categoryId", form.categoryId || "");
      fd.append("price", form.price);
      fd.append("compareAtPrice", form.comparePrice || "");
      fd.append("stock", form.stock);
      fd.append("sku", form.sku);
      fd.append("status", String(form.status));
      fd.append("productStatus", "active");
      fd.append("metaTitle", form.productName);
      fd.append("metaDescription", form.description || "");
      fd.append("createdBy", String(user?.id));
      fd.append("currentrole", activeRole?.toLowerCase() || "");
      fd.append("attributes", JSON.stringify(
        Object.entries(form.attributes).map(([attributeId, value]) => ({
          attributeId: Number(attributeId),
          optionId: typeof value === "number" ? value : null,
          customValue: typeof value === "string" ? value : null,
        }))
      ));
      if (form.productImage) fd.append("featuredImage", form.productImage);
      if (selectedProduct) {
        await updateProductApi(selectedProduct.id, fd);
        toast.success("Product updated successfully");
      } else {
        await createProductApi(fd);
        toast.success("Product created successfully");
      }
      await fetchProducts(currentPage);
      handleCancel();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Action failed");
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      setDeleteLoading(true);
      await deleteProductApi(deleteId, { currentrole: activeRole?.toLowerCase() });
      toast.success("Product deleted successfully");
      // If deleting last item on a page > 1, go back one page
      const newPage = products.length === 1 && currentPage > 1 ? currentPage - 1 : currentPage;
      setCurrentPage(newPage);
      await fetchProducts(newPage);
      setDeleteModalOpen(false);
      setDeleteId(null);
    } catch { toast.error("Delete failed"); }
    finally { setDeleteLoading(false); }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const filteredProducts = products.filter((p) => {
    const s = debouncedSearchQuery.toLowerCase();
    return (
      (!s || p.productName?.toLowerCase().includes(s) || p.sku?.toLowerCase().includes(s)) &&
      (!categoryFilter || p.categoryId?.toString() === categoryFilter) &&
      (!statusFilter || p.status.toString() === statusFilter)
    );
  });

  const renderStoreField = () => {
    if (stores.length === 0) {
      return (
        <div className="flex items-center gap-2 px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-700">
          <span className="text-base">⚠</span>
          No store linked to your account. Contact an admin.
        </div>
      );
    }
    if (stores.length === 1) {
      return (
        <div className="flex items-center gap-2 px-3 py-2.5 bg-indigo-50 border border-indigo-200 rounded-lg">
          <Package size={14} className="text-indigo-500 flex-shrink-0" />
          <span className="text-sm font-medium text-indigo-800 flex-1">{stores[0].storeName}</span>
          <span className="text-xs text-indigo-400">(your store)</span>
        </div>
      );
    }
    return (
      <select
        value={form.storeId}
        onChange={(e) => setForm(p => ({ ...p, storeId: e.target.value, attributes: {} }))}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"
        required
      >
        <option value="">Select your store</option>
        {stores.map((store) => (
          <option key={store.id} value={store.id}>{store.storeName}</option>
        ))}
      </select>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6">

      {/* Page header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">My Products</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            {pagination ? `${pagination.totalProducts} product${pagination.totalProducts !== 1 ? "s" : ""} total` : "Manage your product inventory"}
          </p>
        </div>
        <button onClick={handleAddClick} disabled={authLoading}
          className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white rounded-lg transition-colors ${authLoading ? "bg-gray-300 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700"}`}>
          <Plus size={16} />
          <span className="hidden sm:inline">{authLoading ? "Loading…" : "Add Product"}</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>

      {/* Empty welcome banner */}
      {!loading && products.length === 0 && !debouncedSearchQuery && !categoryFilter && !statusFilter && (
        <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-6 sm:p-8 text-white shadow-lg">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20">
              <Package size={32} />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h2 className="text-xl font-bold mb-2">Welcome to Your Product Dashboard! 🎉</h2>
              <p className="text-indigo-100 mb-4 text-sm">You haven't added any products yet.</p>
              <button onClick={handleAddClick}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white text-indigo-600 rounded-lg hover:bg-indigo-50 font-medium text-sm shadow-md">
                <Plus size={18} /> Add Your First Product
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border shadow-sm p-3 sm:p-4">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
            <input type="text" placeholder="Search products..." value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm" />
          </div>
          {/* Filter toggle — mobile */}
          {(() => {
            const activeCount = [categoryFilter, statusFilter].filter(Boolean).length;
            return (
              <button
                onClick={() => setFiltersOpen(v => !v)}
                className={`sm:hidden relative flex items-center gap-1.5 px-3 py-2 text-sm border rounded-lg transition-colors ${filtersOpen || activeCount > 0 ? "bg-indigo-50 border-indigo-300 text-indigo-700" : "border-gray-300 text-gray-600 hover:bg-gray-50"}`}
              >
                <SlidersHorizontal size={15} />
                <span>Filters</span>
                {activeCount > 0 && <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-indigo-600 text-white text-xs flex items-center justify-center">{activeCount}</span>}
              </button>
            );
          })()}
          {/* Desktop filters */}
          <div className="hidden sm:flex items-center gap-2 flex-1">
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm">
              <option value="">All Categories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.categoryName}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm">
              <option value="">All Status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
        </div>
        {/* Mobile collapsible filters */}
        {filtersOpen && (
          <div className="sm:hidden mt-3 pt-3 border-t">
            <div className="grid grid-cols-2 gap-2">
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="w-full px-2 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm">
                <option value="">All Categories</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.categoryName}</option>)}
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full px-2 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm">
                <option value="">All Status</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>
        )}
        {(searchQuery || categoryFilter || statusFilter) && (
          <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t">
            {searchQuery && <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">Search: {searchQuery}<button onClick={() => setSearchQuery("")}><X size={12} /></button></span>}
            {categoryFilter && <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">Category<button onClick={() => setCategoryFilter("")}><X size={12} /></button></span>}
            {statusFilter && <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">{statusFilter==="true"?"Active":"Inactive"}<button onClick={() => setStatusFilter("")}><X size={12} /></button></span>}
            <button onClick={() => { setSearchQuery(""); setCategoryFilter(""); setStatusFilter(""); }} className="px-3 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded">Clear All</button>
          </div>
        )}
      </div>

      {/* Desktop table */}
      <div className="hidden lg:block bg-white rounded-xl border shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {["Product", "SKU", "Price", "Stock", "Status", "Actions"].map((h) => (
                <th key={h} className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-gray-600 ${h === "Actions" ? "text-right" : "text-left"}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent" />
                  <p className="mt-2 text-sm text-gray-500">Loading...</p>
                </td>
              </tr>
            ) : filteredProducts.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-10 text-center text-sm text-gray-500">No products found</td></tr>
            ) : filteredProducts.map((product) => (
              <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 flex-shrink-0">
                      <Package size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 truncate">{product.productName}</p>
                      <p className="text-xs text-gray-500 truncate">{product.description || "No description"}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <code className="text-xs bg-gray-100 px-2 py-1 rounded">{product.sku}</code>
                </td>
                <td className="px-4 py-3">
                  <span className="font-medium text-gray-900">₹{Number(product.price).toLocaleString()}</span>
                  {product.comparePrice && (
                    <span className="block text-xs text-gray-400 line-through">₹{Number(product.comparePrice).toLocaleString()}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className={`text-sm ${product.stock > 0 ? "text-gray-900" : "text-red-600 font-medium"}`}>{product.stock}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${product.status ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                    {product.status ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => navigate(`/vendor/products/${product.id}`)}
                      className="p-1.5 rounded-md hover:bg-indigo-50 text-indigo-600 transition-colors" title="View Details">
                      <Eye size={16} />
                    </button>
                    <button onClick={() => handleEditClick(product)}
                      className="p-1.5 rounded-md hover:bg-gray-100 text-gray-600 transition-colors" title="Edit">
                      <Edit size={16} />
                    </button>
                    <button onClick={() => { setDeleteId(product.id); setDeleteModalOpen(true); }}
                      className="p-1.5 rounded-md hover:bg-red-50 text-red-600 transition-colors" title="Delete">
                      <Trash size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="lg:hidden space-y-3">
        {loading ? (
          <div className="bg-white rounded-lg border shadow-sm p-8 text-center">
            <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent" />
            <p className="mt-2 text-sm text-gray-500">Loading...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-lg border shadow-sm p-8 text-center text-sm text-gray-500">No products found</div>
        ) : filteredProducts.map((product) => (
          <div key={product.id} className="bg-white rounded-lg border shadow-sm p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start gap-3 mb-3">
              <div className="h-12 w-12 flex items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 flex-shrink-0">
                <Package size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="font-medium text-gray-900 truncate">{product.productName}</h3>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium flex-shrink-0 ${product.status ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                    {product.status ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="text-sm text-gray-500 line-clamp-1 mb-2">{product.description || "No description"}</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <code className="text-xs bg-gray-100 px-2 py-1 rounded">{product.sku}</code>
                  <span className="text-sm font-medium text-gray-900">₹{Number(product.price).toLocaleString()}</span>
                  <span className="text-xs text-gray-500">Stock: {product.stock}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-gray-100">
              <span className="text-xs text-gray-400">{new Date(product.createdAt).toLocaleDateString()}</span>
              <div className="flex items-center gap-1">
                <button onClick={() => navigate(`/vendor/products/${product.id}`)}
                  className="p-2 rounded-md hover:bg-indigo-50 text-indigo-600 transition-colors"><Eye size={16} /></button>
                <button onClick={() => handleEditClick(product)}
                  className="p-2 rounded-md hover:bg-gray-100 text-gray-600 transition-colors"><Edit size={16} /></button>
                <button onClick={() => { setDeleteId(product.id); setDeleteModalOpen(true); }}
                  className="p-2 rounded-md hover:bg-red-50 text-red-600 transition-colors"><Trash size={16} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Pagination ── */}
      {!loading && pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between bg-white rounded-xl border shadow-sm px-4 py-3">
          <p className="text-sm text-gray-500">
            Showing {(pagination.currentPage - 1) * pagination.limit + 1}–{Math.min(pagination.currentPage * pagination.limit, pagination.totalProducts)} of {pagination.totalProducts}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={!pagination.hasPreviousPage}
              className="p-2 rounded-lg border disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            {pagination.pages.map((page) => (
              <button
                key={page}
                onClick={() => handlePageChange(page)}
                className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                  page === currentPage
                    ? "bg-indigo-600 text-white"
                    : "hover:bg-gray-100 text-gray-700"
                }`}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={!pagination.hasNextPage}
              className="p-2 rounded-lg border disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Slide-in form panel */}
      {showForm && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={handleCancel} />
          <div className="fixed right-0 top-0 z-50 h-full w-full sm:w-[90%] md:w-[600px] lg:w-[650px] bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b px-4 sm:px-6 py-4 bg-gray-50">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
                {selectedProduct ? "Edit Product" : "Add Product"}
              </h2>
              <button onClick={handleCancel} className="text-xl text-gray-400 hover:text-gray-700 p-1">✕</button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Product Name <span className="text-red-500">*</span></label>
                  <input type="text" value={form.productName}
                    onChange={(e) => { const n = e.target.value; setForm(p => ({ ...p, productName: n, slug: generateSlug(n) })); }}
                    placeholder="e.g. Premium T-Shirt"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm" required />
                </div>

                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Slug <span className="text-red-500">*</span></label>
                  <input type="text" value={form.slug}
                    onChange={(e) => setForm(p => ({ ...p, slug: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm" required />
                  <p className="mt-1 text-xs text-gray-400">Auto-generated from product name</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-gray-700">Price <span className="text-red-500">*</span></label>
                    <input type="number" step="0.01" value={form.price}
                      onChange={(e) => setForm(p => ({ ...p, price: e.target.value }))}
                      placeholder="0.00" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm" required />
                  </div>
                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-gray-700">Compare Price</label>
                    <input type="number" step="0.01" value={form.comparePrice}
                      onChange={(e) => setForm(p => ({ ...p, comparePrice: e.target.value }))}
                      placeholder="0.00" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-gray-700">Stock <span className="text-red-500">*</span></label>
                    <input type="number" value={form.stock}
                      onChange={(e) => setForm(p => ({ ...p, stock: e.target.value }))}
                      placeholder="0" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm" required />
                  </div>
                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-gray-700">SKU <span className="text-red-500">*</span></label>
                    <input type="text" value={form.sku}
                      onChange={(e) => setForm(p => ({ ...p, sku: e.target.value }))}
                      placeholder="PRD-001" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm" required />
                  </div>
                </div>

                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Category</label>
                  <select value={form.categoryId} onChange={(e) => setForm(p => ({ ...p, categoryId: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm">
                    <option value="">Select category</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.categoryName}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Store <span className="text-red-500">*</span></label>
                  {renderStoreField()}
                  {stores.length === 0 && (
                    <p className="mt-1 text-xs text-amber-600">Stores load after login. If this persists, try refreshing.</p>
                  )}
                </div>

                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Description</label>
                  <textarea value={form.description}
                    onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))}
                    rows={3} placeholder="Product description"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none resize-none text-sm" />
                </div>

                <AttributeSectionWithManager
                  storeId={form.storeId ? Number(form.storeId) : undefined}
                  initialValues={form.attributes}
                  onChange={(attrValues) => setForm(p => ({ ...p, attributes: attrValues }))} />

                <div>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked={form.status}
                      onChange={(e) => setForm(p => ({ ...p, status: e.target.checked }))}
                      className="h-4 w-4 rounded border-gray-300 text-indigo-600" />
                    <span className="text-sm text-gray-700">Active Status</span>
                  </label>
                </div>

                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Product Image</label>
                  <div className="flex items-center gap-3">
                    <label htmlFor="product-image"
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                      <Upload size={16} className="text-gray-500 flex-shrink-0" />
                      <span className="text-sm text-gray-600 truncate">
                        {form.productImage ? form.productImage.name : form.existingImageName || "Upload Image"}
                      </span>
                      <input type="file" id="product-image" accept="image/*" className="hidden"
                        onChange={(e) => { const f = e.target.files?.[0]; if (f) setForm(p => ({ ...p, productImage: f })); }} />
                    </label>
                    {(form.productImage || form.existingImageName) && (
                      <button type="button"
                        onClick={() => setForm(p => ({ ...p, productImage: null, existingImageName: "" }))}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg flex-shrink-0">
                        <X size={18} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex gap-3 pt-2 border-t sticky bottom-0 bg-white py-4 -mx-4 px-4 sm:-mx-6 sm:px-6">
                  <button type="button" onClick={handleCancel}
                    className="flex-1 px-4 py-2.5 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50">
                    Cancel
                  </button>
                  <button type="submit" disabled={loading}
                    className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50">
                    {loading ? "Saving..." : selectedProduct ? "Update Product" : "Add Product"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      {/* No store modal */}
      {showNoStoreModal && (
        <>
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
              <div className="px-6 py-4 border-b bg-gradient-to-r from-amber-500 to-orange-500 rounded-t-xl">
                <div className="flex items-center gap-3 text-white">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
                    <Package size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">Store Setup Required</h3>
                    <p className="text-sm text-amber-100">Action needed to continue</p>
                  </div>
                </div>
              </div>
              <div className="px-6 py-6">
                <p className="text-gray-900 font-medium mb-2">No store is associated with your account</p>
                <p className="text-sm text-gray-600">Please contact your administrator to create or assign a store to your account.</p>
              </div>
              <div className="px-6 py-4 bg-gray-50 border-t rounded-b-xl flex gap-3">
                <button onClick={() => setShowNoStoreModal(false)}
                  className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Close</button>
                <button onClick={() => setShowNoStoreModal(false)}
                  className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">Got It</button>
              </div>
            </div>
          </div>
        </>
      )}

      <ConfirmDeleteModal
        open={deleteModalOpen}
        title="Delete Product"
        description="Are you sure you want to delete this product? This cannot be undone."
        loading={deleteLoading}
        onClose={() => { setDeleteModalOpen(false); setDeleteId(null); }}
        onConfirm={confirmDelete}
      />
    </div>
  );
};

export default VendorProducts;