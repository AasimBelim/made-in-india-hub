import { useState, useEffect } from "react";
import { Outlet, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import {
    ShoppingBag,
    User,
    Heart,
    Package,
    LogOut,
    Menu,
    X,
    ChevronDown,
    Search,
    Filter,
    LogIn,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";
import type { UserRole } from "../types/auth.types";
import { getAllCategoriesPublicApi } from "../api/customer.api";

type Category = {
    id: number;
    name: string;
};

// ── Module-level cache — survives re-mounts, cleared on page reload ──────────
// This means the categories API is called at most once per browser session,
// regardless of how many times CustomerLayout mounts/unmounts during navigation.
let _categoriesCache: Category[] | null = null;

const CustomerLayout = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();
    const { user, logout, activeRole, setActiveRole } = useAuth();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [categories, setCategories] = useState<Category[]>(_categoriesCache ?? []);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

    const isAuthenticated = !!user;

    const navigation = [
        { name: "Browse Products", href: "/customer/products", icon: ShoppingBag },
        { name: "My Orders", href: "/customer/orders", icon: Package },
        { name: "Wishlist", href: "/customer/wishlist", icon: Heart },
        { name: "Profile", href: "/customer/profile", icon: User },
    ];

    useEffect(() => {
        // Only run on the exact products page
        if (location.pathname !== "/customer/products") return;

        if (_categoriesCache !== null) return;

        fetchCategories();
    }, [location.pathname]);

    useEffect(() => {
        const search = searchParams.get("search") || "";
        const category = searchParams.get("category");
        setSearchQuery(search);
        setSelectedCategory(category ? Number(category) : null);
    }, [searchParams]);

    const fetchCategories = async () => {
        try {
            const res = await getAllCategoriesPublicApi();
            if (res.status && res.categories) {
                _categoriesCache = res.categories;   // write to module cache
                setCategories(res.categories);
            }
        } catch (error) {
            console.error("Failed to load categories:", error);
        }
    };

    const handleLogout = () => {
        logout();
        toast.success("Logged out successfully");
        navigate("/customer/products");
    };

    const handleRoleSwitch = (role: UserRole) => {
        setActiveRole(role);
        setShowProfileMenu(false);
        if (role === "ADMIN") navigate("/admin");
        else if (role === "VENDOR") navigate("/vendor/dashboard");
        else if (role === "CUSTOMER") navigate("/customer/products");
    };

    const handleSearch = () => {
        const params = new URLSearchParams();
        if (searchQuery.trim()) params.set("search", searchQuery);
        if (selectedCategory) params.set("category", selectedCategory.toString());
        if (location.pathname !== "/customer/products") {
            navigate(`/customer/products?${params.toString()}`);
        } else {
            setSearchParams(params);
        }
    };

    const handleCategorySelect = (categoryId: number | null) => {
        setSelectedCategory(categoryId);
        setShowCategoryDropdown(false);
        if (location.pathname === "/customer/products") {
            const params = new URLSearchParams();
            if (searchQuery.trim()) params.set("search", searchQuery);
            if (categoryId) params.set("category", categoryId.toString());
            setSearchParams(params);
        }
    };

    const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") handleSearch();
    };

    const getSelectedCategoryName = () => {
        if (!selectedCategory) return "All Categories";
        return categories.find((c) => c.id === selectedCategory)?.name || "All Categories";
    };

    const hasMultipleRoles = user?.roles && user.roles.length > 1;

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Top Navigation */}
            <nav className="bg-white border-b border-gray-200 fixed w-full top-0 z-30 shadow-sm">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
                    {/* Main Header Row */}
                    <div className="flex items-center justify-between h-14 gap-2 sm:gap-4">
                        {/* Left: Mobile Menu + Logo */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                            {isAuthenticated && (
                                <button
                                    onClick={() => setSidebarOpen(!sidebarOpen)}
                                    className="lg:hidden p-1.5 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                                >
                                    {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
                                </button>
                            )}
                            <div
                                className="flex items-center cursor-pointer gap-2"
                                onClick={() => navigate("/customer/products")}
                            >
                                <div className="h-9 w-9 bg-gradient-to-br from-orange-500 to-green-500 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <span className="text-white font-bold text-sm">MIH</span>
                                </div>
                                <div className="hidden lg:block">
                                    <div className="text-sm font-bold text-gray-900 leading-tight">Made in India Hub</div>
                                    <div className="text-xs text-gray-500">Shop Local, Shop Proud</div>
                                </div>
                                <div className="hidden md:block lg:hidden">
                                    <div className="text-sm font-bold text-gray-900">Made in India Hub</div>
                                </div>
                            </div>
                        </div>

                        {/* Center: Search (Desktop) */}
                        <div className="hidden md:flex flex-1 max-w-2xl gap-2">
                            <div className="flex-1 relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
                                <input
                                    type="text"
                                    placeholder="Search products..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyPress={handleSearchKeyPress}
                                    className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500/20 text-sm"
                                />
                            </div>
                            <div className="relative w-40">
                                <button
                                    onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                                    className="w-full flex items-center justify-between gap-1 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm"
                                >
                                    <div className="flex items-center gap-1 min-w-0 flex-1">
                                        <Filter size={13} className="text-gray-500 flex-shrink-0" />
                                        <span className="text-gray-700 truncate text-xs">{getSelectedCategoryName()}</span>
                                    </div>
                                    <ChevronDown size={13} className={`text-gray-400 transition-transform flex-shrink-0 ${showCategoryDropdown ? "rotate-180" : ""}`} />
                                </button>
                                {showCategoryDropdown && (
                                    <>
                                        <div className="fixed inset-0 z-10" onClick={() => setShowCategoryDropdown(false)} />
                                        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20 max-h-64 overflow-y-auto">
                                            <button onClick={() => handleCategorySelect(null)} className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${selectedCategory === null ? "bg-green-50 text-green-600 font-medium" : "text-gray-700"}`}>All Categories</button>
                                            {categories.map((cat) => (
                                                <button key={cat.id} onClick={() => handleCategorySelect(cat.id)} className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${selectedCategory === cat.id ? "bg-green-50 text-green-600 font-medium" : "text-gray-700"}`}>{cat.name}</button>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Right: Profile/Login */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                            {isAuthenticated ? (
                                <div className="relative">
                                    <button onClick={() => setShowProfileMenu(!showProfileMenu)} className="flex items-center gap-2 hover:bg-gray-50 rounded-lg p-1.5 transition-colors">
                                        <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                                            <User size={16} className="text-green-600" />
                                        </div>
                                        <div className="hidden sm:block text-left">
                                            <p className="text-sm font-medium text-gray-900 truncate max-w-[120px]">{user?.fname} {user?.lname}</p>
                                        </div>
                                    </button>
                                    {showProfileMenu && (
                                        <>
                                            <div className="fixed inset-0 z-10" onClick={() => setShowProfileMenu(false)} />
                                            <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-gray-200 z-20 overflow-hidden">

                                                {/* Header: avatar + name + role */}
                                                <div className="flex items-center gap-3 px-4 py-4 border-b bg-gray-50">
                                                    <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                                                        <User size={20} className="text-green-600" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-semibold text-gray-900 truncate">{user?.fname} {user?.lname}</p>
                                                        <p className="text-xs text-gray-500 mt-0.5">{activeRole ? activeRole.charAt(0) + activeRole.slice(1).toLowerCase() : "Customer"}</p>
                                                    </div>
                                                </div>

                                                <div className="p-3 space-y-2">
                                                    <button
                                                        onClick={() => { navigate("/customer/profile"); setShowProfileMenu(false); }}
                                                        className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                                                    >
                                                        <User size={15} className="text-gray-400" />
                                                        My Profile
                                                    </button>

                                                    {hasMultipleRoles && (
                                                        <div>
                                                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-1 mb-1.5">Current Role</p>
                                                            <div className="relative">
                                                                <select
                                                                    value={activeRole ?? ""}
                                                                    onChange={(e) => { handleRoleSwitch(e.target.value as UserRole); setShowProfileMenu(false); }}
                                                                    className="w-full appearance-none px-3 py-2.5 pr-8 text-sm font-medium text-gray-800 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 cursor-pointer"
                                                                >
                                                                    {user?.roles?.map((role) => (
                                                                        <option key={role} value={role}>{role.charAt(0) + role.slice(1).toLowerCase()}</option>
                                                                    ))}
                                                                </select>
                                                                <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                                            </div>
                                                        </div>
                                                    )}

                                                    <div className="pt-1 border-t border-gray-100">
                                                        <button
                                                            onClick={() => { handleLogout(); setShowProfileMenu(false); }}
                                                            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                        >
                                                            <LogOut size={15} />
                                                            Logout
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ) : (
                                <div className="flex items-center gap-2">
                                    <button onClick={() => navigate("/login")} className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                                        <LogIn size={15} />
                                        <span className="">Sign In</span>
                                    </button>
                                    <button onClick={() => navigate("/signup")} className="px-3 py-1.5 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors">
                                        Sign Up
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Mobile Search Bar */}
                    <div className="md:hidden pb-2 flex gap-2">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
                            <input
                                type="text"
                                placeholder="Search products..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyPress={handleSearchKeyPress}
                                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500/20 text-sm"
                            />
                        </div>
                        <div className="relative flex-shrink-0">
                            <button onClick={() => setShowCategoryDropdown(!showCategoryDropdown)} className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                                <Filter size={17} className="text-gray-500" />
                            </button>
                            {showCategoryDropdown && (
                                <>
                                    <div className="fixed inset-0 z-10" onClick={() => setShowCategoryDropdown(false)} />
                                    <div className="absolute top-full right-0 mt-1 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-20 max-h-64 overflow-y-auto">
                                        <button onClick={() => handleCategorySelect(null)} className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${selectedCategory === null ? "bg-green-50 text-green-600 font-medium" : "text-gray-700"}`}>All Categories</button>
                                        {categories.map((cat) => (
                                            <button key={cat.id} onClick={() => handleCategorySelect(cat.id)} className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${selectedCategory === cat.id ? "bg-green-50 text-green-600 font-medium" : "text-gray-700"}`}>{cat.name}</button>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </nav>

            {/*
              MOBILE: navbar = h-14 (56px) + search bar ~44px = ~100px total
              DESKTOP: navbar = h-14 (56px) only
            */}
            <div className="flex pt-[100px] md:pt-14 mt-1">
                {/* Sidebar */}
                {isAuthenticated && (
                    <aside
                        className={`fixed inset-y-0 left-0 z-20 w-48 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-auto ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
                            } pt-[100px] md:pt-14 lg:pt-0`}
                    >
                        <nav className="p-2 pt-4 space-y-0.5">
                            {navigation.map((item) => {
                                const isActive = location.pathname === item.href;
                                return (
                                    <button
                                        key={item.name}
                                        onClick={() => { navigate(item.href); setSidebarOpen(false); }}
                                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${isActive ? "bg-green-50 text-green-700" : "text-gray-700 hover:bg-gray-50"
                                            }`}
                                    >
                                        <item.icon size={18} className={isActive ? "text-green-600" : "text-gray-500"} />
                                        {item.name}
                                    </button>
                                );
                            })}
                        </nav>
                    </aside>
                )}

                {/* Mobile overlay */}
                {sidebarOpen && (
                    <div className="fixed inset-0 bg-black/50 z-10 lg:hidden" onClick={() => setSidebarOpen(false)} />
                )}

                {/* Main content */}
                <main className="flex-1 p-3 sm:p-5 lg:p-7 max-w-7xl mx-auto w-full">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default CustomerLayout;