// CustomerOrders.tsx
import { Package } from "lucide-react";

const CustomerOrders = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">My Orders</h1>
        <p className="text-sm text-gray-500 mt-1">
          Track and manage your orders
        </p>
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-12 text-center">
        <Package size={48} className="mx-auto text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          No orders yet
        </h3>
        <p className="text-sm text-gray-500 mb-6">
          Start shopping to see your orders here
        </p>
        <button className="px-6 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700">
          Browse Products
        </button>
      </div>
    </div>
  );
};

export default CustomerOrders;


// CustomerWishlist.tsx
import { Heart } from "lucide-react";

export const CustomerWishlist = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">My Wishlist</h1>
        <p className="text-sm text-gray-500 mt-1">
          Save your favorite products
        </p>
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-12 text-center">
        <Heart size={48} className="mx-auto text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Your wishlist is empty
        </h3>
        <p className="text-sm text-gray-500 mb-6">
          Add products you love to your wishlist
        </p>
        <button className="px-6 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700">
          Browse Products
        </button>
      </div>
    </div>
  );
};


// CustomerSettings.tsx
import { Settings, Lock, Bell, CreditCard } from "lucide-react";

export const CustomerSettings = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage your account preferences
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Password */}
        <div className="bg-white rounded-xl border shadow-sm p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Lock size={24} className="text-green-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Password</h3>
              <p className="text-sm text-gray-500">Change your password</p>
            </div>
          </div>
          <button className="w-full px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">
            Update Password
          </button>
        </div>

        {/* Notifications */}
        <div className="bg-white rounded-xl border shadow-sm p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Bell size={24} className="text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Notifications</h3>
              <p className="text-sm text-gray-500">
                Manage notification preferences
              </p>
            </div>
          </div>
          <button className="w-full px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">
            Configure
          </button>
        </div>

        {/* Payment Methods */}
        <div className="bg-white rounded-xl border shadow-sm p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <CreditCard size={24} className="text-purple-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Payment Methods</h3>
              <p className="text-sm text-gray-500">Manage payment options</p>
            </div>
          </div>
          <button className="w-full px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">
            Add Payment
          </button>
        </div>

        {/* Privacy */}
        <div className="bg-white rounded-xl border shadow-sm p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-red-100 rounded-lg">
              <Settings size={24} className="text-red-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Privacy</h3>
              <p className="text-sm text-gray-500">Privacy & data settings</p>
            </div>
          </div>
          <button className="w-full px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">
            Manage Privacy
          </button>
        </div>
      </div>
    </div>
  );
};