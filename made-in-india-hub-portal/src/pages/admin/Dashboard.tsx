import { useEffect, useState } from "react";
import {
  LayoutGrid, Package, Users, Store,
  TrendingUp, TrendingDown, ArrowRight,
  ShoppingBag, Activity, Image, Eye,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import api from "../../api/axios";

type DashboardData = {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  totalStores: number;
  totalProducts: number;
  totalCategories: number;
  totalProductInquiries: number;
  totalMediaFiles: number;
  productStatusCounts: { status: string; count: number }[];
};

const useAdminStats = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get("/admin/dashboard/summary");
        if (res.data?.status) setData(res.data.data);
        else setError(true);
      } catch { setError(true); }
      finally { setLoading(false); }
    };
    fetchStats();
  }, []);

  const activeListings =
    data?.productStatusCounts?.find((p) => p.status === "active")?.count ?? 0;

  return { data, activeListings, loading, error };
};

// ── Animated counter ──────────────────────────────────────────────────────────
const Counter = ({ target, prefix = "", suffix = "" }: { target: number; prefix?: string; suffix?: string }) => {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (target === 0) return;
    const step = Math.ceil(target / 40);
    let current = 0;
    const id = setInterval(() => {
      current = Math.min(current + step, target);
      setVal(current);
      if (current >= target) clearInterval(id);
    }, 20);
    return () => clearInterval(id);
  }, [target]);
  return <>{prefix}{val.toLocaleString()}{suffix}</>;
};

// ── Stat card ─────────────────────────────────────────────────────────────────
type StatCardProps = {
  label: string;
  value: number;
  icon: React.ReactNode;
  accent: string;        // bg color of icon box
  iconColor: string;     // icon color
  accentBar: string;     // colored left border / bottom bar
  trend?: number;
  href?: string;
  loading: boolean;
  sub?: string;
};

const StatCard = ({ label, value, icon, accent, iconColor, accentBar, trend, href, loading, sub }: StatCardProps) => {
  const navigate = useNavigate();
  return (
    <div
      onClick={() => href && navigate(href)}
      className={`relative bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 ${href ? "cursor-pointer group active:scale-[0.98]" : ""}`}
    >
      {/* Colored left accent bar */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${accentBar}`} />

      <div className="pl-5 pr-4 pt-5 pb-5">
        {/* Top row: icon + label + number + arrow */}
        <div className="flex items-center justify-between gap-4 mb-3">
          <div className="flex items-center gap-3 flex-1">
            <div className={`h-11 w-11 rounded-xl flex items-center justify-center flex-shrink-0 ${accent}`}>
              <span className={iconColor}>{icon}</span>
            </div>
            <div className="flex-1">
              <p className="text-base font-bold text-gray-700 leading-snug">{label}</p>
              {/* Sub-label under the title */}
              {!loading && sub && (
                <p className="text-xs text-gray-400 font-medium mt-0.5 leading-snug">{sub}</p>
              )}
            </div>
          </div>

          {/* Number on the right */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="text-4xl font-bold text-gray-900 tracking-tight leading-none">
              {loading ? (
                <span className="inline-block h-9 w-16 bg-gray-100 rounded-xl animate-pulse" />
              ) : (
                <Counter target={value} />
              )}
            </div>
            {href && (
              <ArrowRight
                size={15}
                className="text-gray-300 group-hover:text-gray-500 group-hover:translate-x-0.5 transition-all"
              />
            )}
          </div>
        </div>

        {/* Trend badge */}
        {!loading && trend !== undefined && (
          <div className="flex items-center gap-2 mt-1">
            <span className={`flex items-center gap-0.5 text-xs font-semibold px-1.5 py-0.5 rounded-full ${trend >= 0 ? "bg-green-50 text-green-600" : "bg-red-50 text-red-500"}`}>
              {trend >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
              {Math.abs(trend)}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

// ── User breakdown bar ────────────────────────────────────────────────────────
const UserBreakdownBar = ({ active, inactive, loading }: { active: number; inactive: number; loading: boolean }) => {
  const total = active + inactive;
  const pct = total > 0 ? Math.round((active / total) * 100) : 0;
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-1">
        <p className="text-sm font-semibold text-gray-700">User Breakdown</p>
        {!loading && <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">{pct}% active</span>}
      </div>

      {loading ? (
        <div className="space-y-3 mt-4">
          <div className="h-3 bg-gray-100 rounded-full animate-pulse" />
          <div className="flex gap-6">
            <div className="h-4 w-20 bg-gray-100 rounded animate-pulse" />
            <div className="h-4 w-20 bg-gray-100 rounded animate-pulse" />
          </div>
        </div>
      ) : (
        <>
          {/* Big numbers */}
          <div className="flex items-end gap-4 mt-3 mb-4">
            <div>
              <p className="text-3xl font-bold text-gray-900 leading-none">{active.toLocaleString()}</p>
              <p className="text-xs text-gray-400 mt-1">Active users</p>
            </div>
            <div className="text-gray-200 text-2xl font-light mb-1">/</div>
            <div>
              <p className="text-3xl font-bold text-gray-400 leading-none">{inactive.toLocaleString()}</p>
              <p className="text-xs text-gray-400 mt-1">Inactive</p>
            </div>
          </div>

          {/* Bar */}
          <div className="flex rounded-full overflow-hidden h-2 bg-gray-100">
            <div className="bg-green-500 transition-all duration-700" style={{ width: `${pct}%` }} />
            <div className="bg-red-300 transition-all duration-700" style={{ width: `${100 - pct}%` }} />
          </div>

          <div className="flex gap-5 mt-3">
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <span className="h-2 w-2 rounded-full bg-green-500 flex-shrink-0" />
              Active
            </div>
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <span className="h-2 w-2 rounded-full bg-red-300 flex-shrink-0" />
              Inactive
            </div>
          </div>
        </>
      )}
    </div>
  );
};

// ── Product status bar ────────────────────────────────────────────────────────
const ProductStatusBar = ({ counts, loading }: { counts: { status: string; count: number }[]; loading: boolean }) => {
  const total = counts.reduce((s, r) => s + r.count, 0);
  const colorMap: Record<string, { bar: string; dot: string; label: string }> = {
    active: { bar: "bg-green-500", dot: "bg-green-500", label: "Active" },
    inactive: { bar: "bg-red-400", dot: "bg-red-400", label: "Inactive" },
    draft: { bar: "bg-yellow-400", dot: "bg-yellow-400", label: "Draft" },
    pending: { bar: "bg-blue-400", dot: "bg-blue-400", label: "Pending" },
  };

  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-1">
        <p className="text-sm font-semibold text-gray-700">Product Status</p>
        {!loading && <span className="text-xs text-gray-400">{total.toLocaleString()} total</span>}
      </div>

      {loading ? (
        <div className="space-y-3 mt-4">
          <div className="h-3 bg-gray-100 rounded-full animate-pulse" />
          <div className="flex gap-4">
            {[1, 2, 3].map(i => <div key={i} className="h-4 w-16 bg-gray-100 rounded animate-pulse" />)}
          </div>
        </div>
      ) : (
        <>
          {/* Big numbers per status */}
          <div className="flex items-end gap-4 mt-3 mb-4 flex-wrap">
            {counts.map((r) => (
              <div key={r.status}>
                <p className="text-3xl font-bold text-gray-900 leading-none">{r.count.toLocaleString()}</p>
                <p className="text-xs text-gray-400 mt-1 capitalize">{r.status}</p>
              </div>
            ))}
          </div>

          {/* Bar */}
          <div className="flex rounded-full overflow-hidden h-2 bg-gray-100 gap-px">
            {counts.map((r) => (
              <div
                key={r.status}
                className={`${colorMap[r.status]?.bar ?? "bg-gray-400"} transition-all duration-700`}
                style={{ width: total > 0 ? `${(r.count / total) * 100}%` : "0%" }}
              />
            ))}
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-3">
            {counts.map((r) => (
              <div key={r.status} className="flex items-center gap-1.5 text-xs text-gray-500">
                <span className={`h-2 w-2 rounded-full flex-shrink-0 ${colorMap[r.status]?.dot ?? "bg-gray-400"}`} />
                {colorMap[r.status]?.label ?? r.status}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// ── Section wrapper ───────────────────────────────────────────────────────────
const Section = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">{label}</p>
    {children}
  </div>
);

// ── Main ──────────────────────────────────────────────────────────────────────
const AdminDashboard = () => {
  const { data, activeListings, loading } = useAdminStats();

  const primaryCards: StatCardProps[] = [
    {
      label: "Total Categories",
      value: data?.totalCategories ?? 0,
      icon: <LayoutGrid size={22} />,
      accent: "bg-indigo-50",
      iconColor: "text-indigo-600",
      accentBar: "bg-indigo-500",
      href: "/admin/categories",
      loading,
    },
    {
      label: "Total Products",
      value: data?.totalProducts ?? 0,
      icon: <Package size={22} />,
      accent: "bg-green-50",
      iconColor: "text-green-600",
      accentBar: "bg-green-500",
      sub: activeListings ? `${activeListings} active listings` : undefined,
      href: "/admin/products",
      loading,
    },
    {
      label: "Total Users",
      value: data?.totalUsers ?? 0,
      icon: <Users size={22} />,
      accent: "bg-blue-50",
      iconColor: "text-blue-600",
      accentBar: "bg-blue-500",
      sub: data ? `${data.activeUsers} active · ${data.inactiveUsers} inactive` : undefined,
      href: "/admin/users",
      loading,
    },
    {
      label: "Total Stores",
      value: data?.totalStores ?? 0,
      icon: <Store size={22} />,
      accent: "bg-orange-50",
      iconColor: "text-orange-600",
      accentBar: "bg-orange-500",
      href: "/admin/stores",
      loading,
    },
  ];

  const secondaryCards: StatCardProps[] = [
    {
      label: "Product Inquiries",
      value: data?.totalProductInquiries ?? 0,
      icon: <Activity size={20} />,
      accent: "bg-pink-50",
      iconColor: "text-pink-600",
      accentBar: "bg-pink-400",
      loading,
    },
    {
      label: "Active Listings",
      value: activeListings,
      icon: <ShoppingBag size={20} />,
      accent: "bg-teal-50",
      iconColor: "text-teal-600",
      accentBar: "bg-teal-400",
      loading,
    },
    {
      label: "Media Files",
      value: data?.totalMediaFiles ?? 0,
      icon: <Image size={20} />,
      accent: "bg-purple-50",
      iconColor: "text-purple-600",
      accentBar: "bg-purple-400",
      loading,
    },
    {
      label: "Total Views",
      value: data?.totalProducts ?? 0,
      icon: <Eye size={20} />,
      accent: "bg-sky-50",
      iconColor: "text-sky-600",
      accentBar: "bg-sky-400",
      loading,
    },
  ];

  return (
    <DashboardLayout title="Dashboard" subtitle="Welcome back — here's what's happening today.">
      <div className="space-y-8 max-w-7xl mx-auto">

        <Section label="Overview">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {primaryCards.map((card) => <StatCard key={card.label} {...card} />)}
          </div>
        </Section>

        <Section label="Breakdown">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UserBreakdownBar
              active={data?.activeUsers ?? 0}
              inactive={data?.inactiveUsers ?? 0}
              loading={loading}
            />
            <ProductStatusBar
              counts={data?.productStatusCounts ?? []}
              loading={loading}
            />
          </div>
        </Section>

        <Section label="Details">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {secondaryCards.map((card) => <StatCard key={card.label} {...card} />)}
          </div>
        </Section>

      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;