import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ProfileProvider } from "./context/ProfileContext";
import Login from "./pages/auth/Login";
import SignUp from "./pages/auth/Signup";
import SelectRole from "./pages/auth/SelectRole";
import AdminDashboard from "./pages/admin/Dashboard";
import VendorDashboard from "./pages/vendor/Dashboard";
import CategoryList from "./pages/admin/categories/CategoriesList";
import { RoleProtectedRoute } from "./utils/RouteGuards";
import ProtectedRoute from "./utils/ProtectedRoute";
import UsersPage from "./pages/admin/users/UsersPage";
import ResetPassword from "./pages/auth/ResetPassword";
import ForgotPassword from "./pages/auth/ForgotPassword";
import StoresList from "./pages/admin/stores/Storeslist";
import ProductsPage from "./pages/admin/Products";
import StoreDetails from "./pages/admin/stores/Storedetails";
import AttributesManagementPage from "./pages/admin/AttributesManagementPage";
import VendorLayout from "./layouts/VendorLayout";
import VendorProducts from "./pages/vendor/Products";
import VendorStore from "./pages/vendor/Store";
import VendorSettings from "./pages/vendor/Settings";
import CustomerOrders, { CustomerSettings, CustomerWishlist } from "./pages/customer/Customerplaceholders";
import CustomerProfile from "./pages/customer/Customerprofile";
import CustomerProducts from "./pages/customer/Customerproducts";
import CustomerLayout from "./layouts/Customerlayout";
import ProductDetailPage from "./pages/customer/ProductDetailPage";
import ProductDetailsPage from "./pages/admin/ProductDetailsPage";
import VendorProductDetailPage from "./pages/vendor/Vendorproductdetailpage";

function App() {
  return (
    <AuthProvider>
      <ProfileProvider>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/" element={<Navigate to="/customer/products" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Protected Role Selection */}
          <Route
            path="/select-role"
            element={
              <ProtectedRoute>
                <SelectRole />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <RoleProtectedRoute role="ADMIN">
                <AdminDashboard />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/admin/categories"
            element={
              <RoleProtectedRoute role="ADMIN">
                <CategoryList />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/admin/users"
            element={
              <RoleProtectedRoute role="ADMIN">
                <UsersPage />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/admin/products"
            element={
              <RoleProtectedRoute role="ADMIN">
                <ProductsPage />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/admin/products/:id"
            element={
              <RoleProtectedRoute role="ADMIN">
                <ProductDetailsPage />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/admin/stores"
            element={
              <RoleProtectedRoute role="ADMIN">
                <StoresList />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/admin/stores/:id"
            element={
              <RoleProtectedRoute role="ADMIN">
                <StoreDetails />
              </RoleProtectedRoute>
            }
          />

          <Route path="/admin/attributes" element={<AttributesManagementPage />} />

          {/* Vendor Routes */}
          <Route
            path="/vendor/*"
            element={
              <RoleProtectedRoute role="VENDOR">
                <VendorLayout />
              </RoleProtectedRoute>
            }
          >
            <Route path="dashboard" element={<VendorDashboard />} />
            <Route path="products" element={<VendorProducts />} />
            <Route path="store" element={<VendorStore />} />
            <Route path="profile" element={<VendorSettings />} />
          </Route>
          <Route path="/vendor/products/:id" element={<VendorProductDetailPage />} />

          {/* ✅ PUBLIC Customer Routes - No Authentication Required */}
          <Route path="/customer/*" element={<CustomerLayout />}>
            {/* Public Routes */}
            <Route path="products" element={<CustomerProducts />} />
            <Route path="products/:productId" element={<ProductDetailPage />} />
            
            {/* Protected Customer Routes - Require Authentication */}
            <Route
              path="orders"
              element={
                <RoleProtectedRoute role="CUSTOMER">
                  <CustomerOrders />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="wishlist"
              element={
                <RoleProtectedRoute role="CUSTOMER">
                  <CustomerWishlist />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="profile"
              element={
                <RoleProtectedRoute role="CUSTOMER">
                  <CustomerProfile />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="settings"
              element={
                <RoleProtectedRoute role="CUSTOMER">
                  <CustomerSettings />
                </RoleProtectedRoute>
              }
            />
            
            <Route index element={<Navigate to="/customer/products" replace />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/customer/products" replace />} />
        </Routes>
      </ProfileProvider>
    </AuthProvider>
  );
}

export default App;