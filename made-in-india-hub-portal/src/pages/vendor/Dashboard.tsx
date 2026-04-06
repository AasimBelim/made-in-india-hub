import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import StatsCard from "../../components/vendor/StatsCard";
import { Package, Store, TrendingUp, Eye, Plus, CheckCircle } from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";

type DashboardStats = {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  totalStores: number;
};

const VendorDashboard = () => {
  const { storesWithProducts, authLoading, loadStoresNow } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    totalProducts: 0,
    activeProducts: 0,
    inactiveProducts: 0,
    totalStores: 0,
  });
  const hasLoadedStores = useRef(false);

  // Load stores on dashboard mount (called once, then saved for all pages)
  useEffect(() => {
    if (authLoading || hasLoadedStores.current || storesWithProducts.length > 0) return;
    
    hasLoadedStores.current = true;
    loadStoresNow();
  }, [authLoading, storesWithProducts.length]);

  // Calculate stats when stores are loaded
  useEffect(() => {
    if (!storesWithProducts?.length) {
      setStats({
        totalProducts: 0,
        activeProducts: 0,
        inactiveProducts: 0,
        totalStores: 0,
      });
      return;
    }

    try {
      const allProducts = storesWithProducts.flatMap((s: any) => s.products || []);

      setStats({
        totalProducts: allProducts.length,
        activeProducts: allProducts.filter((p: any) => p.status).length,
        inactiveProducts: allProducts.filter((p: any) => !p.status).length,
        totalStores: storesWithProducts.length,
      });
    } catch (error) {
      toast.error("Failed to load dashboard stats");
    }
  }, [storesWithProducts]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
          <p className="mt-4 text-sm text-gray-500">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            Welcome back! Here's an overview of your store{stats.totalStores > 1 ? "s" : ""}
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => navigate("/vendor/products")}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <Plus size={18} />
            Add Product
          </button>
          <button
            onClick={() => navigate("/vendor/store")}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Eye size={18} />
            View Store{stats.totalStores > 1 ? "s" : ""}
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Products"
          value={stats.totalProducts}
          icon={Package}
          subtitle={`${stats.activeProducts} active`}
          color="indigo"
        />

        <StatsCard
          title="Active Products"
          value={stats.activeProducts}
          icon={CheckCircle}
          subtitle={`${stats.inactiveProducts} inactive`}
          color="green"
        />

        <StatsCard
          title={stats.totalStores > 1 ? "Total Stores" : "My Store"}
          value={stats.totalStores}
          icon={Store}
          subtitle={stats.totalStores > 1 ? "stores managed" : "store managed"}
          color="blue"
        />

        <StatsCard
          title="Products Per Store"
          value={stats.totalStores > 0 ? Math.round(stats.totalProducts / stats.totalStores) : 0}
          icon={TrendingUp}
          subtitle="average"
          color="purple"
        />
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50">
          <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>
          <p className="text-sm text-gray-500 mt-1">Common tasks and shortcuts</p>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <button
              onClick={() => navigate("/vendor/products")}
              className="bg-white rounded-xl border border-gray-200 p-6 text-left hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                  <Package size={24} />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Manage Products</h3>
                  <p className="text-sm text-gray-500 mt-1">Add, edit, or remove products</p>
                </div>
              </div>
            </button>

            <button
              onClick={() => navigate("/vendor/store")}
              className="bg-white rounded-xl border border-gray-200 p-6 text-left hover:border-green-300 hover:shadow-md transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100 text-green-600">
                  <Store size={24} />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">
                    Store{stats.totalStores > 1 ? "s" : ""} Details
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">Update store information</p>
                </div>
              </div>
            </button>

            <button
              onClick={() => navigate("/vendor/profile")}
              className="bg-white rounded-xl border border-gray-200 p-6 text-left hover:border-purple-300 hover:shadow-md transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100 text-purple-600">
                  <Eye size={24} />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Profile Settings</h3>
                  <p className="text-sm text-gray-500 mt-1">Manage your profile and preferences</p>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Store Overview - Only show if multiple stores */}
      {stats.totalStores > 1 && (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b bg-gray-50">
            <h2 className="text-lg font-semibold text-gray-900">My Stores</h2>
            <p className="text-sm text-gray-500 mt-1">
              You manage {stats.totalStores} stores
            </p>
          </div>

          <div className="p-6">
            <div className="text-center py-8">
              <Store size={48} className="mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Managing {stats.totalStores} Stores
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                Visit the Stores page to view and manage each store individually
              </p>
              <button
                onClick={() => navigate("/vendor/store")}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <Eye size={16} />
                View All Stores
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Welcome Message for New Vendors */}
      {stats.totalProducts === 0 && (
        <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-xl border border-indigo-100 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
              <Package size={32} />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">
                Welcome to Your Vendor Dashboard!
              </h3>
              <p className="text-sm sm:text-base text-gray-600 mb-4">
                Get started by adding your first product. Build your inventory and start selling!
              </p>
              <button
                onClick={() => navigate("/vendor/products")}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <Plus size={18} />
                Add Your First Product
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorDashboard;