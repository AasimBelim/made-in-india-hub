import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import DashboardLayout from "../../../layouts/DashboardLayout";
import { ArrowLeft, Store, Edit, Save } from "lucide-react";
import { toast } from "react-toastify";
import { getStoreByIdApi, updateStoreApi } from "../../../api/Stores.api";

type Store = {
  id: number; storeName: string; slug: string; description?: string | null;
  logoImageName?: string | null; bannerImageName?: string | null;
  status: boolean; createdAt: string;
  users?: { userId: number; roleName: string }[];
  categories?: any[]; products?: any[];
};

const StoreDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [store, setStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditForm, setShowEditForm] = useState(false);
  const [form, setForm] = useState({ storeName: "", slug: "", description: "", status: true });
  const hasFetched = useRef(false);

  useEffect(() => {
    if (!id || hasFetched.current) return;
    hasFetched.current = true;
    fetchStore();
  }, [id]);

  const fetchStore = async () => {
    try {
      setLoading(true);
      const res = await getStoreByIdApi(Number(id));
      const storeData = res.data;
      setStore(storeData);
      setForm({ storeName: storeData.storeName, slug: storeData.slug, description: storeData.description || "", status: storeData.status });
    } catch {
      toast.error("Failed to fetch store details");
      navigate("/admin/stores");
    } finally { setLoading(false); }
  };

  const handleUpdateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const ownerUserIds = store?.users?.filter((u) => u.roleName === "owner").map((u) => u.userId) || [];
      const formData = new FormData();
      formData.append("storeName", form.storeName);
      formData.append("slug", form.slug);
      formData.append("description", form.description);
      formData.append("status", String(form.status));
      ownerUserIds.forEach((ownerId) => formData.append("ownerUserIds", String(ownerId)));
      await updateStoreApi(Number(id), formData);
      toast.success("Store updated successfully");
      await fetchStore();
      setShowEditForm(false);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Update failed");
    } finally { setLoading(false); }
  };

  if (loading && !store) {
    return (
      <DashboardLayout title="Store Details">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent" />
            <p className="mt-4 text-sm text-gray-500">Loading store details...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!store) return null;

  const totalCategories = store.categories?.length || 0;
  const totalSubCategories = store.categories?.reduce((acc, cat) => acc + (cat.subCategories?.length || 0), 0) || 0;
  const allCategoriesCount = totalCategories + totalSubCategories;

  return (
    <DashboardLayout title={store.storeName} subtitle="Store details and information">
      <div className="space-y-6">

        {/* ── Back link ─────────────────────────────────────────────────── */}
        <div>
          <Link to="/admin/stores" className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
            <ArrowLeft size={16} /> Back to Stores
          </Link>
        </div>

        {/* ── Store Information Card ─────────────────────────────────────── */}
        <div className="bg-white rounded-xl border shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">Store Information</h2>
            <button onClick={() => setShowEditForm(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors">
              <Edit size={16} /> Edit Store
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-600 mb-1">Store Name</label>
              <p className="text-sm sm:text-base font-semibold text-gray-900">{store.storeName}</p>
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-600 mb-1">Slug</label>
              <code className="text-xs sm:text-sm bg-gray-100 px-2 py-1 rounded inline-block">{store.slug}</code>
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-600 mb-1">Created Date</label>
              <p className="text-sm text-gray-700">{new Date(store.createdAt).toLocaleDateString()}</p>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs sm:text-sm font-medium text-gray-600 mb-1">Description</label>
              <p className="text-sm text-gray-700">{store.description || "No description provided"}</p>
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-600 mb-1">Total Owners</label>
              <p className="text-xl sm:text-2xl font-bold text-indigo-600">{store.users?.length || 0}</p>
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-600 mb-1">Total Categories</label>
              <p className="text-xl sm:text-2xl font-bold text-indigo-600">{allCategoriesCount}</p>
              <p className="text-xs text-gray-500 mt-1">{totalCategories} parent + {totalSubCategories} sub</p>
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-600 mb-1">Total Products</label>
              <p className="text-xl sm:text-2xl font-bold text-indigo-600">{store.products?.length || 0}</p>
            </div>
            {store.logoImageName && (
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-600 mb-1">Logo Image</label>
                <p className="text-sm text-gray-700 truncate">{store.logoImageName}</p>
              </div>
            )}
            {store.bannerImageName && (
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-600 mb-1">Banner Image</label>
                <p className="text-sm text-gray-700 truncate">{store.bannerImageName}</p>
              </div>
            )}
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-600 mb-1">Status</label>
              <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs sm:text-sm font-medium ${store.status ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                {store.status ? "Active" : "Inactive"}
              </span>
            </div>
          </div>
        </div>

        {/* ── Categories Card ────────────────────────────────────────────── */}
        {store.categories && store.categories.length > 0 && (
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Categories ({totalCategories})</h2>
            <div className="space-y-3">
              {store.categories.map((category) => (
                <div key={category.id} className="p-4 border border-gray-200 rounded-lg hover:border-indigo-300 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">{category.name}</h3>
                      <p className="text-sm text-gray-500 mt-1">{category.description || "No description"}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-xs text-gray-500">Products: {category.productCount || 0}</span>
                        {category.subCategories && category.subCategories.length > 0 && (
                          <span className="text-xs text-gray-500">Subcategories: {category.subCategories.length}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  {category.subCategories && category.subCategories.length > 0 && (
                    <div className="mt-3 pl-4 border-l-2 border-gray-200 space-y-2">
                      {category.subCategories.map((sub: any) => (
                        <div key={sub.id} className="text-sm">
                          <span className="font-medium text-gray-700">{sub.name}</span>
                          <span className="text-gray-500 ml-2">({sub.productCount || 0} products)</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Products Card ──────────────────────────────────────────────── */}
        {store.products && store.products.length > 0 && (
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Products ({store.products.length})</h2>
            <div className="space-y-3">
              {store.products.map((product) => (
                <div key={product.id} className="p-4 border border-gray-200 rounded-lg hover:border-indigo-300 transition-colors">
                  <h3 className="font-medium text-gray-900">{product.name}</h3>
                  <p className="text-sm text-gray-500 mt-1">{product.description || "No description"}</p>
                  <div className="flex items-center gap-4 mt-2">
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">{product.categoryName}</span>
                    <code className="text-xs text-gray-500">{product.slug}</code>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Edit Form Slide-in ─────────────────────────────────────────────── */}
      {showEditForm && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={() => setShowEditForm(false)} />
          <div className="fixed right-0 top-0 z-50 h-full w-full sm:w-[480px] md:w-[520px] bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b px-4 sm:px-6 py-4 bg-gray-50">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900">Edit Store</h2>
              <button onClick={() => setShowEditForm(false)} className="text-xl text-gray-400 hover:text-gray-700 p-1">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <form onSubmit={handleUpdateStore} className="space-y-5">
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Store Name <span className="text-red-500">*</span></label>
                  <input type="text" value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" required />
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Slug <span className="text-red-500">*</span></label>
                  <input type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" required />
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Description</label>
                  <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={4} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none text-sm" />
                </div>
                <div>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked={form.status} onChange={(e) => setForm({ ...form, status: e.target.checked })}
                      className="h-4 w-4 rounded border-gray-300 text-indigo-600 cursor-pointer" />
                    <span className="text-sm text-gray-700">Active Status</span>
                  </label>
                  <p className="mt-1.5 ml-7 text-xs text-gray-500">Store will be visible to customers</p>
                </div>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => setShowEditForm(false)}
                    className="flex-1 px-4 py-2.5 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">Cancel</button>
                  <button type="submit" disabled={loading}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                    {loading ? (
                      <><div className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-white border-r-transparent" />Saving...</>
                    ) : (
                      <><Save size={16} />Save Changes</>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
};

export default StoreDetails;