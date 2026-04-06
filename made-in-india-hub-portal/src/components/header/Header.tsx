import { useState, useRef, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { User, ChevronDown, LogOut, Mail, UserCircle, Badge } from "lucide-react";

const Header = () => {
  const { user, activeRole, setActiveRole, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleRoleChange = (role: string) => {
    setActiveRole(role as any);
    const r = role.toUpperCase().trim();
    if (r === "ADMIN") navigate("/admin");
    else if (r === "VENDOR") navigate("/vendor/dashboard");
    else if (r === "CUSTOMER") navigate("/customer");
    else navigate("/select-role");
    setOpen(false);
  };

  const handleLogout = () => { logout(); navigate("/login"); };

  if (!user) return null;

  const profile = {
    email: user.email,
    userName: user.username,
    firstName: user.fname,
    lastName: user.lname,
    roles: user.roles,
  };

  const displayName =
    profile.firstName && profile.lastName
      ? `${profile.firstName} ${profile.lastName}`
      : profile.userName;

  const initials =
    profile.firstName && profile.lastName
      ? `${profile.firstName[0]}${profile.lastName[0]}`.toUpperCase()
      : (profile.userName?.[0] ?? "U").toUpperCase();

  return (
    <div className="relative" ref={ref}>

      {/* ── Avatar button ── */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 bg-white rounded-xl px-2 py-1.5 sm:px-3 sm:py-2 shadow-sm border border-gray-200 hover:shadow-md transition-all"
      >
        {/* Initials circle — always visible */}
        <div className="h-7 w-7 flex items-center justify-center rounded-full bg-indigo-100 flex-shrink-0">
          <User size={15} className="text-indigo-600" />
        </div>

        {/* Name + role — hidden on mobile to give page title room */}
        <div className="hidden sm:flex flex-col items-start leading-tight">
          <span className="text-sm font-semibold text-gray-900 truncate max-w-[110px]">{displayName}</span>
          {activeRole && (
            <span className="text-xs text-gray-500">
              {activeRole.charAt(0) + activeRole.slice(1).toLowerCase()}
            </span>
          )}
        </div>

        <ChevronDown
          size={13}
          className={`hidden sm:block text-gray-400 transition-transform flex-shrink-0 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* ── Dropdown ── */}
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 w-72 rounded-xl border bg-white shadow-xl z-50 overflow-hidden">

            {/* Profile summary */}
            <div className="flex items-center gap-3 px-4 py-4 bg-gray-50 border-b">
              <div className="h-10 w-10 flex items-center justify-center rounded-full bg-indigo-600 flex-shrink-0">
                <span className="text-sm font-bold text-white">{initials}</span>
              </div>

              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{displayName}</p>
                <p className="text-xs text-gray-500 truncate">{profile.email}</p>
              </div>
            </div>

            {/* Role switcher */}
            <div className="border-b p-4 bg-gray-50">
              <label className="block mb-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Switch Role
              </label>
              <select
                value={activeRole ?? ""}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                {user.roles.map((role: string) => (
                  <option key={role} value={role}>
                    {role.charAt(0).toUpperCase() + role.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>

            {/* Info */}
            <div className="p-4 space-y-3">
              <InfoItem icon={<Mail size={14} />} label="Email" value={profile.email} />
              <InfoItem icon={<UserCircle size={14} />} label="Username" value={profile.userName} />
              <InfoItem icon={<User size={14} />} label="First Name" value={profile.firstName} />
              <InfoItem icon={<User size={14} />} label="Last Name" value={profile.lastName} />
              <InfoItem
                icon={<Badge size={14} />}
                label="Roles"
                value={profile.roles
                  .map((r: string) => r === "user" ? "Customer" : r.charAt(0).toUpperCase() + r.slice(1).toLowerCase())
                  .join(", ")}
              />
            </div>

            {/* Logout */}
            <div className="border-t p-3 bg-gray-50">
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut size={15} /> Logout
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const InfoItem = ({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string }) => (
  <div className="flex items-start gap-3 text-sm">
    <div className="text-gray-400 mt-0.5 flex-shrink-0">{icon}</div>
    <div className="flex-1 min-w-0">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="font-medium text-gray-900 truncate">{value || "—"}</p>
    </div>
  </div>
);

export default Header;