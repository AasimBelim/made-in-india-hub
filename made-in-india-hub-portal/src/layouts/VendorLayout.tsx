import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  Package,
  Store,
  Menu,
  X,
  User,
  RefreshCw,
} from "lucide-react";
import { Outlet } from "react-router-dom";

const VendorLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, activeRole, setActiveRole } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showRoleSwitcher, setShowRoleSwitcher] = useState(false);

  const navigation = [
    { name: "Dashboard", href: "/vendor/dashboard", icon: LayoutDashboard },
    { name: "My Products", href: "/vendor/products", icon: Package },
    { name: "My Store", href: "/vendor/store", icon: Store },
    { name: "My Profile", href: "/vendor/profile", icon: User },
  ];



  const handleRoleSwitch = (role: string) => {
    setActiveRole(role as any);
    setShowRoleSwitcher(false);

    // Navigate based on role
    if (role === "ADMIN") {
      navigate("/admin");
    } else if (role === "VENDOR") {
      navigate("/vendor/dashboard");
    } else if (role === "CUSTOMER") {
      navigate("/customer");
    }
  };

  // Check if user has multiple roles
  const hasMultipleRoles = user?.roles && user.roles.length > 1;

  const getRoleLabel = (role: string) => {
    switch (role) {
      case "ADMIN":
        return "Admin";
      case "VENDOR":
        return "Vendor";
      case "CUSTOMER":
        return "Customer";
      default:
        return role;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "ADMIN":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "VENDOR":
        return "bg-indigo-100 text-indigo-800 border-indigo-200";
      case "CUSTOMER":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-gray-200">
        <div className="flex items-center justify-between px-4 h-16">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <h1 className="text-lg font-semibold text-gray-900">Vendor Portal</h1>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
             <Link to="/vendor/profile">
              <User size={16} />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar - Desktop */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
        <div className="flex flex-col flex-grow bg-white border-r border-gray-200 overflow-y-auto">
          {/* Logo */}
          <div className="flex items-center gap-3 px-6 py-6 border-b border-gray-200">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Store size={20} />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">Vendor Portal</h1>
              <p className="text-xs text-gray-500">Manage your store</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${isActive
                      ? "bg-indigo-50 text-indigo-600"
                      : "text-gray-700 hover:bg-gray-100"
                    }`}
                >
                  <item.icon size={20} />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* User Info & Role Switcher */}
          <div className="border-t border-gray-200 p-4">
            {/* User Info */}
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                <User size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {user?.fname} {user?.lname}
                </p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
            </div>

            {/* Role Switcher - Only if multiple roles */}
            {hasMultipleRoles && (
              <div className="mb-3 relative">
                <button
                  onClick={() => setShowRoleSwitcher(!showRoleSwitcher)}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200"
                >
                  <RefreshCw size={16} />
                  <span className="flex-1 text-left">Switch Role</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${getRoleColor(activeRole || "")}`}>
                    {getRoleLabel(activeRole || "")}
                  </span>
                </button>

                {/* Role Dropdown */}
                {showRoleSwitcher && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setShowRoleSwitcher(false)}
                    />
                    <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg z-20 overflow-hidden">
                      <div className="p-2">
                        <div className="text-xs font-medium text-gray-500 px-2 py-1 mb-1">
                          Switch to:
                        </div>
                        {user?.roles?.map((role) => (
                          <button
                            key={role}
                            onClick={() => handleRoleSwitch(role)}
                            disabled={role === activeRole}
                            className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-md transition-colors ${role === activeRole
                                ? "bg-indigo-50 text-indigo-600 cursor-not-allowed"
                                : "text-gray-700 hover:bg-gray-100"
                              }`}
                          >
                            <span className="font-medium">{getRoleLabel(role)}</span>
                            {role === activeRole && (
                              <span className="text-xs text-indigo-600">Active</span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}


          </div>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <>
          <div
            className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="lg:hidden fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 overflow-y-auto">
            <div className="flex flex-col h-full">
              {/* Logo */}
              <div className="flex items-center gap-3 px-6 py-6 border-b border-gray-200">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <Store size={20} />
                </div>
                <div>
                  <h1 className="text-lg font-semibold text-gray-900">Vendor Portal</h1>
                  <p className="text-xs text-gray-500">Manage your store</p>
                </div>
              </div>

              {/* Navigation */}
              <nav className="flex-1 px-3 py-4 space-y-1">
                {navigation.map((item) => {
                  const isActive = location.pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${isActive
                          ? "bg-indigo-50 text-indigo-600"
                          : "text-gray-700 hover:bg-gray-100"
                        }`}
                    >
                      <item.icon size={20} />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>

              {/* User Info & Role Switcher */}
              <div className="border-t border-gray-200 p-4">
                {/* User Info */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                    <User size={20} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {user?.fname} {user?.lname}
                    </p>
                    <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                  </div>
                </div>

                {/* Role Switcher - Only if multiple roles */}
                {hasMultipleRoles && (
                  <div className="mb-3 relative">
                    <button
                      onClick={() => setShowRoleSwitcher(!showRoleSwitcher)}
                      className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200"
                    >
                      <RefreshCw size={16} />
                      <span className="flex-1 text-left">Switch Role</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${getRoleColor(activeRole || "")}`}>
                        {getRoleLabel(activeRole || "")}
                      </span>
                    </button>

                    {/* Role Dropdown */}
                    {showRoleSwitcher && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setShowRoleSwitcher(false)}
                        />
                        <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg z-20 overflow-hidden">
                          <div className="p-2">
                            <div className="text-xs font-medium text-gray-500 px-2 py-1 mb-1">
                              Switch to:
                            </div>
                            {user?.roles?.map((role) => (
                              <button
                                key={role}
                                onClick={() => {
                                  handleRoleSwitch(role);
                                  setSidebarOpen(false);
                                }}
                                disabled={role === activeRole}
                                className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-md transition-colors ${role === activeRole
                                    ? "bg-indigo-50 text-indigo-600 cursor-not-allowed"
                                    : "text-gray-700 hover:bg-gray-100"
                                  }`}
                              >
                                <span className="font-medium">{getRoleLabel(role)}</span>
                                {role === activeRole && (
                                  <span className="text-xs text-indigo-600">Active</span>
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}


              </div>
            </div>
          </aside>
        </>
      )}

      {/* Main Content */}
      <main className="lg:pl-64">
        <div className="pt-16 lg:pt-0">
          <div className="p-4 sm:p-6 lg:p-8">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
};

export default VendorLayout;