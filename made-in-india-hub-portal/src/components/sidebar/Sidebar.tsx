import {
  LayoutDashboard, Layers, Boxes, Users, Store,
} from "lucide-react";
import { NavLink } from "react-router-dom";

// Sidebar is purely controlled by DashboardLayout via `expanded` + `setCollapsed`.
// No internal mobile state — the layout's hamburger button handles open/close.

const Sidebar = ({
  expanded,
  setCollapsed,
}: {
  expanded: boolean;
  setCollapsed: (v: boolean) => void;
}) => {
  const handleLinkClick = () => {
    // Close sidebar on mobile after navigation
    if (window.innerWidth < 1024) setCollapsed(true);
  };

  return (
    <aside
      onMouseEnter={() => { if (window.innerWidth >= 1024) setCollapsed(false); }}
      onMouseLeave={() => { if (window.innerWidth >= 1024) setCollapsed(true); }}
      className={`
        fixed left-0 top-0 h-full bg-white border-r border-gray-200 z-40
        transition-all duration-300
        ${expanded ? "w-56" : "w-0 lg:w-14"}
        ${expanded ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        overflow-hidden
      `}
    >
      {/* Logo */}
      <NavLink
        to="/admin"
        onClick={handleLinkClick}
        className="flex items-center justify-center h-14 border-b border-gray-100 flex-shrink-0"
      >
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
          MIH
        </div>
      </NavLink>

      {/* Nav items */}
      <nav className="px-2 py-3 space-y-0.5">
        <Item to="/admin" icon={<LayoutDashboard size={18} />} label="Dashboard" expanded={expanded} onClick={handleLinkClick} end />
        <Item to="/admin/categories" icon={<Layers size={18} />} label="Categories" expanded={expanded} onClick={handleLinkClick} />
        <Item to="/admin/products" icon={<Boxes size={18} />} label="Products" expanded={expanded} onClick={handleLinkClick} />
        <Item to="/admin/users" icon={<Users size={18} />} label="Users" expanded={expanded} onClick={handleLinkClick} />
        <Item to="/admin/stores" icon={<Store size={18} />} label="Stores" expanded={expanded} onClick={handleLinkClick} />
      </nav>
    </aside>
  );
};

const Item = ({
  icon, label, expanded, to, onClick, end = false,
}: {
  icon: React.ReactNode;
  label: string;
  expanded: boolean;
  to: string;
  onClick?: () => void;
  end?: boolean;
}) => (
  <NavLink
    to={to}
    end={end}
    onClick={onClick}
    className={({ isActive }) =>
      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap
       ${isActive ? "bg-indigo-50 text-indigo-600" : "text-gray-600 hover:bg-gray-100"}
       ${expanded ? "" : "lg:justify-center"}`
    }
  >
    <span className="flex-shrink-0">{icon}</span>
    {expanded && <span className="truncate">{label}</span>}
  </NavLink>
);

export default Sidebar;