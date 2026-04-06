import { useEffect, useState } from "react";
import { Store, Edit2, Save, X, Package, CheckCircle } from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";
import { getStoreByIdApi, updateStoreApi } from "../../api/Stores.api";
import { useRef } from "react";

const VendorStore = () => {
  const { user, storesWithProducts, loadStoresNow } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [myStores, setMyStores] = useState<any[]>([]);
  const [selectedStoreIndex, setSelectedStoreIndex] = useState(0);
  const [storeDetails, setStoreDetails] = useState<any>(null);
  const [form, setForm] = useState({
    storeName: "",
    slug: "",
    description: "",
    status: true,
    logoImageId: null as number | null,
    bannerImageId: null as number | null,
    logoImageName: "",
    bannerImageName: "",
  });
  const hasFetched = useRef(false);

  const { setActiveRole } = useAuth();

  useEffect(() => {
    setActiveRole("VENDOR");
  }, []);

  // Fetch/use stores from context or load on-demand
  const fetchUserStores = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Use storesWithProducts from context if available
      let stores = storesWithProducts;

      // If no stores in context, load them now
      if (!stores || stores.length === 0) {
        await loadStoresNow();
        stores = storesWithProducts;
      }

      if (stores && stores.length > 0) {
        setMyStores(stores);
        // Load details for the first store
        await loadStoreDetails(stores[0].id, 0);
      } else {
        toast.error("No stores found for your account");
        setMyStores([]);
      }
    } catch (error) {
      toast.error("Failed to load stores");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Load detailed store information
  const loadStoreDetails = async (storeId: number, index: number) => {
    try {
      setLoading(true);
      const res = await getStoreByIdApi(storeId);
      const store = res.data;

      setStoreDetails(store);
      setSelectedStoreIndex(index);

      setForm({
        storeName: store.storeName || "",
        slug: store.slug || "",
        description: store.description || "",
        status: store.status ?? true,
        logoImageId: store.logoImageId,
        bannerImageId: store.bannerImageId,
        logoImageName: store.logoImageName || "",
        bannerImageName: store.bannerImageName || "",
      });
    } catch (error: any) {
      if (error?.response?.status === 403) {
        toast.error("You don't have access to this store");
      } else {
        toast.error("Failed to load store details");
      }
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user?.id || hasFetched.current) return;

    hasFetched.current = true;
    fetchUserStores();
  }, [user?.id]);
  const handleStoreChange = async (index: number) => {
    if (editing) {
      toast.warning("Please save or cancel current changes first");
      return;
    }

    // ✅ If same store already selected, don't call API
    if (index === selectedStoreIndex && storeDetails) {
      return;
    }

    const selectedStore = myStores[index];
    await loadStoreDetails(selectedStore.id, index);
  };

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
  };

  const handleSave = async () => {
    if (!storeDetails) return;

    if (!form.storeName.trim()) {
      toast.error("Store name is required");
      return;
    }

    if (!form.slug.trim()) {
      toast.error("Store slug is required");
      return;
    }

    try {
      setSaving(true);

      const payload: any = {
        storeName: form.storeName,
        slug: form.slug,
        description: form.description || null,
        status: form.status,
        ownerUserIds: storeDetails.storeUserDetails
          ?.filter((u: any) => u.roleName === "owner")
          .map((u: any) => u.userId) || [],
      };

      // Ensure at least one owner
      if (payload.ownerUserIds.length === 0) {
        toast.error("Store must have at least one owner");
        return;
      }

      await updateStoreApi(storeDetails.id, payload);
      toast.success("Store updated successfully");
      setEditing(false);

      // Refresh data
      await fetchUserStores();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Failed to update store");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    if (storeDetails) {
      setForm({
        storeName: storeDetails.storeName || "",
        slug: storeDetails.slug || "",
        description: storeDetails.description || "",
        status: storeDetails.status ?? true,
        logoImageId: storeDetails.logoImageId,
        bannerImageId: storeDetails.bannerImageId,
        logoImageName: storeDetails.logoImageName || "",
        bannerImageName: storeDetails.bannerImageName || "",
      });
    }
  };

  if (loading && myStores.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
          <p className="mt-4 text-sm text-gray-500">Loading your stores...</p>
        </div>
      </div>
    );
  }

  if (myStores.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Store size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Stores Found</h3>
          <p className="text-sm text-gray-500">
            Please contact support to set up your store.
          </p>
        </div>
      </div>
    );
  }


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">My Stores</h1>
          <p className="text-sm text-gray-500 mt-1">
            {myStores.length === 1
              ? "View and manage your store information"
              : `Managing ${myStores.length} stores`}
          </p>
        </div>

        {!editing ? (
          <button
            onClick={() => setEditing(true)}
            className="flex-shrink-0 flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <Edit2 size={16} />
            Edit Store
          </button>
        ) : (
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <button
              onClick={handleCancel}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors justify-center"
            >
              <X size={16} />
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors justify-center"
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        )}
      </div>

      {/* All Stores Overview - Show first, only if multiple stores */}
      {myStores.length > 1 && (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b bg-gray-50">
            <h2 className="text-lg font-semibold text-gray-900">All My Stores</h2>
            <p className="text-sm text-gray-500 mt-1">Click on a store to view details</p>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myStores.map((store, index) => (
                <div
                  key={store.id}
                  className={`border rounded-lg p-4 cursor-pointer transition-all ${index === selectedStoreIndex
                    ? "border-indigo-500 bg-indigo-50"
                    : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                    }`}
                  onClick={() => handleStoreChange(index)}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                      <Store size={24} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 truncate">
                        {store.storeName}
                      </h3>
                      <p className="text-xs text-gray-500 truncate">{store.slug}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${store.status
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                            }`}
                        >
                          {store.status ? "Active" : "Inactive"}
                        </span>
                        <span className="text-xs text-gray-600">
                          {store.products?.length || 0} products
                        </span>
                        {index === selectedStoreIndex && (
                          <span className="text-xs text-indigo-600 font-medium">
                            Viewing
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Store Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl border shadow-sm p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
              <Package size={20} />
            </div>
            <div className="text-sm text-gray-500">Total Products</div>
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {storeDetails?.products?.length || 0}
          </div>
        </div>

        <div className="bg-white rounded-xl border shadow-sm p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 text-green-600">
              <CheckCircle size={20} />
            </div>
            <div className="text-sm text-gray-500">Active Products</div>
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {storeDetails?.products?.filter((p: any) => p.status).length || 0}
          </div>
        </div>

        <div className="bg-white rounded-xl border shadow-sm p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
              <Store size={20} />
            </div>
            <div className="text-sm text-gray-500">Store Status</div>
          </div>
          <div className="mt-1">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${storeDetails?.status
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
                }`}
            >
              {storeDetails?.status ? "Active" : "Inactive"}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border shadow-sm p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-100 text-yellow-600">
              <Package size={20} />
            </div>
            <div className="text-sm text-gray-500">Inactive Products</div>
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {storeDetails?.products?.filter((p: any) => !p.status).length || 0}
          </div>
        </div>
      </div>

      {/* Store Information */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50">
          <h2 className="text-lg font-semibold text-gray-900">Store Information</h2>
        </div>

        <div className="p-6">
          {/* Store Header */}
          <div className="flex items-center gap-4 mb-6 pb-6 border-b">
            <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
              <Store size={32} />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-gray-900">
                {storeDetails?.storeName}
              </h3>
              <p className="text-sm text-gray-500">{storeDetails?.slug}</p>
            </div>
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            <div>
              <label className="block mb-1.5 text-sm font-medium text-gray-700">
                Store Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.storeName}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm({
                    ...form,
                    storeName: name,
                    slug: editing ? generateSlug(name) : form.slug,
                  });
                }}
                disabled={!editing}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-gray-50 disabled:text-gray-500 text-sm"
                placeholder="e.g. My Awesome Store"
              />
            </div>

            <div>
              <label className="block mb-1.5 text-sm font-medium text-gray-700">
                Slug <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                disabled={!editing}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-gray-50 disabled:text-gray-500 text-sm"
                placeholder="my-awesome-store"
              />
              <p className="mt-1.5 text-xs text-gray-500">
                Auto-generated from store name. Used in your store URL.
              </p>
            </div>

            <div>
              <label className="block mb-1.5 text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                disabled={!editing}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-gray-50 disabled:text-gray-500 resize-none text-sm"
                placeholder="Describe your store..."
              />
              <p className="mt-1.5 text-xs text-gray-500">
                Tell customers about your store and what makes it special.
              </p>
            </div>

            {/* Logo & Banner Information (Read-only) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block mb-1.5 text-sm font-medium text-gray-700">
                  Logo Image
                </label>
                <div className="px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm text-gray-700">
                  {form.logoImageName || "No logo"}
                </div>
                <p className="mt-1.5 text-xs text-gray-500">
                  Contact admin to change logo
                </p>
              </div>

              <div>
                <label className="block mb-1.5 text-sm font-medium text-gray-700">
                  Banner Image
                </label>
                <div className="px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm text-gray-700">
                  {form.bannerImageName || "No banner"}
                </div>
                <p className="mt-1.5 text-xs text-gray-500">
                  Contact admin to change banner
                </p>
              </div>
            </div>

            <div>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.checked })
                  }
                  disabled={!editing}
                  className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                />
                <span className="text-sm text-gray-700">Active Status</span>
              </label>
              <p className="ml-7 mt-1 text-xs text-gray-500">
                When active, your store and products will be visible to customers.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Store Products */}
      {storeDetails?.products && storeDetails.products.length > 0 && (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b bg-gray-50">
            <h2 className="text-lg font-semibold text-gray-900">Store Products</h2>
            <p className="text-sm text-gray-500 mt-1">
              {storeDetails.products.length} product(s) in this store
            </p>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {storeDetails.products.map((product: any) => (
                <div
                  key={product.id}
                  className="border rounded-lg p-4 hover:border-indigo-300 hover:shadow-md transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                      <Package size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 truncate">
                        {product.name}
                      </h3>
                      <p className="text-xs text-gray-500 mt-1">
                        {product.category || "Uncategorized"}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${product.status
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                            }`}
                        >
                          {product.status ? "Active" : "Inactive"}
                        </span>
                        <span className="text-xs text-gray-600">
                          ${product.price?.toFixed(2) || "0.00"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Store Metadata */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50">
          <h2 className="text-lg font-semibold text-gray-900">Additional Details</h2>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-sm font-medium text-gray-700 mb-1">Store ID</div>
              <div className="text-sm text-gray-900">{storeDetails?.id}</div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-700 mb-1">Created Date</div>
              <div className="text-sm text-gray-900">
                {storeDetails?.createdAt
                  ? new Date(storeDetails.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                  : "N/A"}
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-gray-700 mb-1">Total Users</div>
              <div className="text-sm text-gray-900">
                {storeDetails?.storeUserDetails?.length || 0} user(s)
              </div>
            </div>



            <div>
              <div className="text-sm font-medium text-gray-700 mb-1">Categories</div>
              <div className="text-sm text-gray-900">
                {storeDetails?.categories?.length || 0} categor{storeDetails?.categories?.length === 1 ? "y" : "ies"}
              </div>
            </div>


          </div>
        </div>
      </div>
    </div>
  );
};

export default VendorStore;