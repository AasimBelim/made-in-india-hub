import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Navigate } from "react-router-dom";
import { Search, X, Plus, SlidersHorizontal } from "lucide-react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import UsersTable from "../../../components/users/UsersTable";
import UserForm from "../../../components/users/UserForm";
import ConfirmDeleteModal from "../../../components/common/ConfirmDeleteModal";
import { fetchUsersApi, deleteUserApi } from "../../../api/users.api";
import { useAuth } from "../../../context/AuthContext";

const UsersPage = () => {
  const { activeRole } = useAuth();
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [editUser, setEditUser] = useState<any | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [filterRole, setFilterRole] = useState("");
  const [appliedRole, setAppliedRole] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [appliedStatus, setAppliedStatus] = useState("");
  const [totalPages, setTotalPages] = useState(1);

  if (activeRole !== "ADMIN") return <Navigate to="/login" replace />;

  const fetchAllUsers = async (page = 1) => {
    setLoading(true);
    try {
      const hasFilters = appliedSearch || appliedRole || appliedStatus;
      const params: any = hasFilters ? { limit: -1, page: 1 } : { page };
      const res = await fetchUsersApi(params);
      setAllUsers(res.data.userData || []);
      if (!hasFilters) {
        setTotalPages(res.data.pagination?.totalPages || 1);
        setCurrentPage(res.data.pagination?.currentPage || page);
      } else { setTotalPages(1); setCurrentPage(1); }
    } catch { setAllUsers([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAllUsers(1); }, [appliedSearch, appliedRole, appliedStatus]);

  const filteredUsers = allUsers.filter((u: any) => {
    const q = appliedSearch.toLowerCase();
    return (
      (!q || u.email?.toLowerCase().includes(q) || u.userName?.toLowerCase().includes(q) || `${u.firstName} ${u.lastName}`.toLowerCase().includes(q)) &&
      (!appliedRole || (u.roles && Array.isArray(u.roles) && u.roles.includes(appliedRole))) &&
      (!appliedStatus || u.status?.toString() === appliedStatus)
    );
  });

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);
  const pagination = totalPages > 1 ? {
    currentPage, totalPages,
    pages: pageNumbers.slice(Math.max(0, currentPage - 3), Math.min(totalPages, currentPage + 2)),
    hasPreviousPage: currentPage > 1,
    hasNextPage: currentPage < totalPages,
  } : null;

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      setDeleteLoading(true);
      await deleteUserApi(deleteId);
      toast.success("User deleted");
      setAllUsers(prev => prev.filter(u => u.userId !== deleteId));
      setDeleteId(null);
    } catch { toast.error("Failed to delete user"); }
    finally { setDeleteLoading(false); }
  };

  const hasActiveFilters = searchQuery || filterRole || filterStatus;
  const activeFilterCount = [filterRole, filterStatus].filter(Boolean).length;

  const clearAllFilters = () => {
    setSearchQuery(""); setAppliedSearch("");
    setFilterRole(""); setAppliedRole("");
    setFilterStatus(""); setAppliedStatus("");
  };

  return (
    <DashboardLayout title="Users" subtitle={`${filteredUsers.length} of ${allUsers.length} users`}>
      <div className="space-y-4 sm:space-y-6">

        {/* ── Filters + Add Button ───────────────────────────────────────── */}
        <div className="bg-white rounded-xl border shadow-sm p-3 sm:p-4">
          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") setAppliedSearch(searchQuery); }}
                className="w-full pl-8 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {/* Filter toggle — mobile only */}
            <button
              onClick={() => setFiltersOpen(v => !v)}
              className={`sm:hidden relative flex items-center gap-1.5 px-3 py-2 text-sm border rounded-lg transition-colors ${filtersOpen || activeFilterCount > 0 ? "bg-indigo-50 border-indigo-300 text-indigo-700" : "border-gray-300 text-gray-600 hover:bg-gray-50"}`}
            >
              <SlidersHorizontal size={15} />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-indigo-600 text-white text-xs flex items-center justify-center leading-none">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Desktop filters */}
            <div className="hidden sm:flex items-center gap-2 flex-1">
              <select value={filterRole} onChange={(e) => { setFilterRole(e.target.value); setAppliedRole(e.target.value); }}
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none bg-white">
                <option value="">All Roles</option>
                <option value="admin">Admin</option>
                <option value="vendor">Vendor</option>
                <option value="user">Customer</option>
              </select>
              <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setAppliedStatus(e.target.value); }}
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none bg-white">
                <option value="">All Statuses</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>

            <button onClick={() => { setEditUser(null); setShowForm(true); }}
              className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap">
              <Plus size={15} /><span className="hidden sm:inline">Add User</span>
            </button>
          </div>

          {/* Mobile collapsible filter panel */}
          {filtersOpen && (
            <div className="sm:hidden mt-3 pt-3 border-t">
              <div className="grid grid-cols-2 gap-2">
                <select value={filterRole} onChange={(e) => { setFilterRole(e.target.value); setAppliedRole(e.target.value); }}
                  className="w-full px-2 py-2 text-sm border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none bg-white">
                  <option value="">All Roles</option>
                  <option value="admin">Admin</option>
                  <option value="vendor">Vendor</option>
                  <option value="user">Customer</option>
                </select>
                <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setAppliedStatus(e.target.value); }}
                  className="w-full px-2 py-2 text-sm border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none bg-white">
                  <option value="">All Statuses</option>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            </div>
          )}

          {/* Active filter chips */}
          {hasActiveFilters && (
            <div className="mt-3 pt-3 border-t flex flex-wrap gap-2">
              {appliedSearch && <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-indigo-50 text-indigo-700 rounded-full">Search: {appliedSearch}<button onClick={() => { setSearchQuery(""); setAppliedSearch(""); }}><X size={12} /></button></span>}
              {filterRole && <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-indigo-50 text-indigo-700 rounded-full">Role: {filterRole === "user" ? "Customer" : filterRole.charAt(0).toUpperCase() + filterRole.slice(1)}<button onClick={() => { setFilterRole(""); setAppliedRole(""); }}><X size={12} /></button></span>}
              {filterStatus && <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-indigo-50 text-indigo-700 rounded-full">Status: {filterStatus === "true" ? "Active" : "Inactive"}<button onClick={() => { setFilterStatus(""); setAppliedStatus(""); }}><X size={12} /></button></span>}
              <button onClick={clearAllFilters} className="px-3 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded transition-colors">Clear All</button>
            </div>
          )}
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border shadow-sm">
          <UsersTable
            users={filteredUsers.slice((currentPage-1)*10, currentPage*10)} loading={loading} pagination={pagination}
            onPageChange={(p: number) => { setCurrentPage(p); fetchAllUsers(p); }}
            onEdit={(u: any) => { setEditUser(u); setShowForm(true); }}
            onDelete={(id: number) => setDeleteId(id)} />
        </div>
      </div>

      {showForm && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={() => setShowForm(false)} />
          <div className="fixed right-0 top-0 z-50 h-full w-full sm:w-[480px] md:w-[520px] bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b px-4 sm:px-6 py-4 bg-gray-50">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900">{editUser ? "Edit User" : "Add User"}</h2>
              <button onClick={() => setShowForm(false)} className="text-xl text-gray-400 hover:text-gray-700 p-1">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <UserForm editUser={editUser} onSuccess={() => { setShowForm(false); setEditUser(null); fetchAllUsers(); }} />
            </div>
          </div>
        </>
      )}

      <ConfirmDeleteModal open={!!deleteId} loading={deleteLoading} onClose={() => setDeleteId(null)} onConfirm={handleDelete} />
    </DashboardLayout>
  );
};

export default UsersPage;