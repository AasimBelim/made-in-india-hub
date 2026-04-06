import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../../layouts/DashboardLayout";
import { Edit, Trash, Plus, X, Upload, ImageIcon, Store, Eye, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "react-toastify";
import { getAllStoresApi, createStoreApi, updateStoreApi, deleteStoreApi } from "../../../api/Stores.api";
import { fetchUsersApi } from "../../../api/users.api";
import ConfirmDeleteModal from "../../../components/common/ConfirmDeleteModal";
import { useRef } from "react";

type Store = { id: number; storeName: string; slug: string; description?: string | null; logoImageUrl?: string | null; bannerImageUrl?: string | null; status: boolean; createdAt: string; users?: any[] };
type StoreOwner = { userId: number; userName: string; email: string };
type Pagination = { currentPage: number; limit: number; totalStores: number; totalPages: number; pages: number[]; hasNextPage: boolean; hasPreviousPage: boolean };

const StoresList = () => {
  const navigate = useNavigate();
  const [stores,           setStores]           = useState<Store[]>([]);
  const [loading,          setLoading]          = useState(false);
  const [selectedStore,    setSelectedStore]    = useState<Store | null>(null);
  const [showForm,         setShowForm]         = useState(false);
  const [deleteModalOpen,  setDeleteModalOpen]  = useState(false);
  const [storeToDelete,    setStoreToDelete]    = useState<number | null>(null);
  const [deleteLoading,    setDeleteLoading]    = useState(false);
  const [page,             setPage]             = useState(1);
  const [pagination,       setPagination]       = useState<Pagination | null>(null);
  const [owners,        setOwners]        = useState<StoreOwner[]>([]);
  const [ownersLoading, setOwnersLoading] = useState(false);
  const [ownerSearch,   setOwnerSearch]   = useState("");
  const [form, setForm] = useState({
    storeName: "", slug: "", description: "", status: true,
    selectedOwners: [] as number[],
    logoImage: null as File | null, bannerImage: null as File | null,
    existingLogoName: "" as string, existingBannerName: "" as string,
  });
  const hasFetched = useRef(false);

  const getFileName = (url: string) => { if (!url) return ""; return url.split("/").pop(); };

  const fetchOwners = async () => {
    try {
      setOwnersLoading(true);
      const res = await fetchUsersApi({ limit: -1, status: "true" });
      const users = Array.isArray(res.data?.users) ? res.data.users : Array.isArray(res.data?.data) ? res.data.data : Array.isArray(res.data?.userData) ? res.data.userData : [];
      setOwners(users);
    } catch (error) { console.error("Failed to fetch store owners:", error); setOwners([]); }
    finally { setOwnersLoading(false); }
  };

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    fetchStores(1);
  }, []);

  const fetchStores = async (pageNumber: number) => {
    try {
      setLoading(true);
      const res = await getAllStoresApi({ page: pageNumber });
      setStores(Array.isArray(res.data?.stores) ? res.data.stores : []);
      setPagination(res.data?.pagination || null);
      setPage(pageNumber);
    } catch (error) { toast.error("Failed to fetch stores"); console.error(error); setStores([]); }
    finally { setLoading(false); }
  };

  const filteredOwners = owners.filter((o) =>
    o.userName.toLowerCase().includes(ownerSearch.toLowerCase()) ||
    o.email.toLowerCase().includes(ownerSearch.toLowerCase())
  );

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>, type: "logo" | "banner") => {
    const file = e.target.files?.[0];
    if (!file) return;
    setForm((prev) => ({ ...prev, logoImage: type === "logo" ? file : prev.logoImage, bannerImage: type === "banner" ? file : prev.bannerImage }));
  };

  const removeImage = (type: "logo" | "banner") => {
    setForm((prev) => ({
      ...prev,
      logoImage: type === "logo" ? null : prev.logoImage,
      bannerImage: type === "banner" ? null : prev.bannerImage,
      existingLogoName: type === "logo" ? "" : prev.existingLogoName,
      existingBannerName: type === "banner" ? "" : prev.existingBannerName,
    }));
  };

  const generateSlug = (name: string) => name.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");

  const emptyForm = () => ({ storeName: "", slug: "", description: "", status: true, selectedOwners: [] as number[], logoImage: null as File | null, bannerImage: null as File | null, existingLogoName: "", existingBannerName: "" });

  const handleAddClick = async () => { setSelectedStore(null); setOwnerSearch(""); setForm(emptyForm()); await fetchOwners(); setShowForm(true); };

  const handleEditClick = async (store: any) => {
    setSelectedStore(store); setOwnerSearch(""); await fetchOwners();
    const ownerIds = Array.isArray(store.users) ? store.users.filter((u: any) => u.roleName === "owner").map((u: any) => u.userId) : [];
    setForm({ storeName: store.storeName, slug: store.slug, description: store.description || "", status: store.status, selectedOwners: ownerIds, logoImage: null, bannerImage: null, existingLogoName: store.logoImageUrl || "", existingBannerName: store.bannerImageUrl || "" });
    setShowForm(true);
  };

  const handleViewDetails = (storeId: number) => navigate(`/admin/stores/${storeId}`);

  const handleCancel = () => { setSelectedStore(null); setShowForm(false); setOwnerSearch(""); setForm(emptyForm()); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.storeName.trim()) { toast.error("Store name is required"); return; }
    if (!form.slug.trim()) { toast.error("Slug is required"); return; }
    if (form.selectedOwners.length === 0) { toast.error("At least one store owner is required"); return; }
    if (!selectedStore && form.selectedOwners.length > 1) { toast.error("Please select only one owner when creating a store"); return; }
    const formData = new FormData();
    formData.append("storeName", form.storeName.trim());
    formData.append("slug", form.slug.trim());
    formData.append("description", form.description || "");
    formData.append("status", String(form.status));
    if (selectedStore) { formData.append("ownerUserIds", JSON.stringify(form.selectedOwners)); }
    else { form.selectedOwners.forEach((id) => formData.append("ownerUserIds", String(id))); }
    try {
      setLoading(true);
      if (selectedStore) {
        if (form.logoImage) formData.append("logoImage", form.logoImage);
        if (form.bannerImage) formData.append("bannerImage", form.bannerImage);
        await updateStoreApi(selectedStore.id, formData);
        toast.success("Store updated successfully"); handleCancel();
      } else {
        if (!form.logoImage || !form.bannerImage) { toast.error("Logo and Banner images are required"); return; }
        formData.append("roleName", "owner");
        formData.append("logoImage", form.logoImage);
        formData.append("bannerImage", form.bannerImage);
        await createStoreApi(formData);
        toast.success("Store created successfully"); handleCancel();
      }
      await fetchStores(page);
    } catch (error: any) { toast.error(error?.response?.data?.error || "Action failed"); }
    finally { setLoading(false); }
  };

  const handleDeleteClick = (id: number) => { setStoreToDelete(id); setDeleteModalOpen(true); };

  const confirmDelete = async () => {
    if (!storeToDelete) return;
    try {
      setDeleteLoading(true);
      await deleteStoreApi(storeToDelete);
      toast.success("Store deleted successfully");
      await fetchStores(page);
    } catch (error: any) { toast.error(error?.response?.data?.message || "Delete failed"); }
    finally { setDeleteLoading(false); setDeleteModalOpen(false); setStoreToDelete(null); }
  };

  const toggleOwner = (userId: number) => {
    setForm((prev) => {
      if (!selectedStore) return { ...prev, selectedOwners: [userId] };
      return { ...prev, selectedOwners: prev.selectedOwners.includes(userId) ? prev.selectedOwners.filter((id) => id !== userId) : [...prev.selectedOwners, userId] };
    });
  };

  const getSelectedOwnerNames = () => form.selectedOwners.map((id) => { const o = owners.find((o) => o.userId === id); return o ? o.userName : null; }).filter(Boolean).join(", ");

  return (
    <DashboardLayout title="Stores" subtitle="Manage vendor stores and their settings">
      <div className="space-y-4 sm:space-y-6">

        {/* ── Action bar ─────────────────────────────────────────────────── */}
        <div className="flex justify-end">
          <button onClick={handleAddClick}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors flex items-center gap-2">
            <Plus size={18} /> Add Store
          </button>
        </div>

        {/* ── Desktop Table ─────────────────────────────────────────────── */}
        <div className="hidden lg:block bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {["Store","Slug","Status","Created","Actions"].map((h) => (
                    <th key={h} className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-gray-600 whitespace-nowrap ${h==="Actions"?"text-right":"text-left"}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {loading && stores.length === 0 ? (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500"><div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent" /><p className="mt-2 text-sm">Loading stores...</p></td></tr>
                ) : stores.length === 0 ? (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">No stores found</td></tr>
                ) : stores.map((store) => (
                  <tr key={store.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 flex-shrink-0"><Store size={20} /></div>
                        <div className="min-w-0"><p className="font-medium text-gray-900 truncate">{store.storeName}</p><p className="text-xs text-gray-500 truncate">{store.description || "No description"}</p></div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600"><code className="text-xs bg-gray-100 px-2 py-1 rounded">{store.slug}</code></td>
                    <td className="px-4 py-3"><span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${store.status ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{store.status ? "Active" : "Inactive"}</span></td>
                    <td className="px-4 py-3 text-gray-600 text-xs whitespace-nowrap">{new Date(store.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => handleViewDetails(store.id)} className="p-1.5 rounded-md hover:bg-indigo-50 text-indigo-600 transition-colors" title="View"><Eye size={16} /></button>
                        <button onClick={() => handleEditClick(store)} className="p-1.5 rounded-md hover:bg-gray-100 text-gray-600 transition-colors" title="Edit"><Edit size={16} /></button>
                        <button onClick={() => handleDeleteClick(store.id)} className="p-1.5 rounded-md hover:bg-red-50 text-red-600 transition-colors" title="Delete"><Trash size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pagination && (
            <div className="border-t bg-gray-50 flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3">
              <p className="text-sm text-gray-600">Page {pagination.currentPage} of {pagination.totalPages}</p>
              <div className="flex items-center gap-1">
                <button disabled={!pagination.hasPreviousPage} onClick={() => fetchStores(pagination.currentPage - 1)} className="p-2 rounded-md border disabled:opacity-50 hover:bg-gray-100 disabled:cursor-not-allowed transition-colors"><ChevronLeft size={16} /></button>
                {pagination.pages.map((p: number) => (<button key={p} onClick={() => fetchStores(p)} className={`px-3 py-1.5 text-sm rounded-md border transition-colors ${p === pagination.currentPage ? "bg-indigo-600 text-white border-indigo-600" : "hover:bg-gray-100 border-gray-300"}`}>{p}</button>))}
                <button disabled={!pagination.hasNextPage} onClick={() => fetchStores(pagination.currentPage + 1)} className="p-2 rounded-md border disabled:opacity-50 hover:bg-gray-100 disabled:cursor-not-allowed transition-colors"><ChevronRight size={16} /></button>
              </div>
            </div>
          )}
        </div>

        {/* ── Mobile Cards ──────────────────────────────────────────────── */}
        <div className="lg:hidden space-y-3">
          {loading && stores.length === 0 ? (
            <div className="bg-white rounded-lg border shadow-sm p-8 text-center"><div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent" /><p className="mt-2 text-sm text-gray-500">Loading stores...</p></div>
          ) : stores.length === 0 ? (
            <div className="bg-white rounded-lg border shadow-sm p-8 text-center text-gray-500">No stores found</div>
          ) : stores.map((store) => (
            <div key={store.id} className="bg-white rounded-lg border shadow-sm p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3 mb-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 flex-shrink-0"><Store size={24} /></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="font-medium text-gray-900 text-base truncate">{store.storeName}</h3>
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium flex-shrink-0 ${store.status ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{store.status ? "Active" : "Inactive"}</span>
                  </div>
                  <p className="text-sm text-gray-500 line-clamp-2 mb-2">{store.description || "No description"}</p>
                  <code className="text-xs bg-gray-100 px-2 py-1 rounded">{store.slug}</code>
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <span className="text-xs text-gray-500">{new Date(store.createdAt).toLocaleDateString()}</span>
                <div className="flex items-center gap-1">
                  <button onClick={() => handleViewDetails(store.id)} className="p-2 rounded-md hover:bg-indigo-50 text-indigo-600 transition-colors"><Eye size={16} /></button>
                  <button onClick={() => handleEditClick(store)} className="p-2 rounded-md hover:bg-gray-100 text-gray-600 transition-colors"><Edit size={16} /></button>
                  <button onClick={() => handleDeleteClick(store.id)} className="p-2 rounded-md hover:bg-red-50 text-red-600 transition-colors"><Trash size={16} /></button>
                </div>
              </div>
            </div>
          ))}
          {pagination && (
            <div className="bg-white rounded-lg border shadow-sm p-4">
              <div className="flex items-center justify-between mb-3"><p className="text-sm text-gray-600">Page {pagination.currentPage} of {pagination.totalPages}</p></div>
              <div className="flex items-center justify-center gap-2">
                <button disabled={!pagination.hasPreviousPage} onClick={() => fetchStores(pagination.currentPage - 1)} className="p-2 rounded-md border disabled:opacity-50 hover:bg-gray-100 disabled:cursor-not-allowed"><ChevronLeft size={16} /></button>
                <div className="flex gap-1">{pagination.pages.slice(0, 5).map((p: number) => (<button key={p} onClick={() => fetchStores(p)} className={`px-3 py-1.5 text-sm rounded-md border ${p === pagination.currentPage ? "bg-indigo-600 text-white" : "hover:bg-gray-100"}`}>{p}</button>))}</div>
                <button disabled={!pagination.hasNextPage} onClick={() => fetchStores(pagination.currentPage + 1)} className="p-2 rounded-md border disabled:opacity-50 hover:bg-gray-100 disabled:cursor-not-allowed"><ChevronRight size={16} /></button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Slide-in Form ─────────────────────────────────────────────────── */}
      {showForm && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={handleCancel} />
          <div className="fixed right-0 top-0 z-50 h-full w-full sm:w-[480px] md:w-[520px] bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b px-4 sm:px-6 py-4 bg-gray-50">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900">{selectedStore ? "Edit Store" : "Add Store"}</h2>
              <button onClick={handleCancel} className="text-xl text-gray-400 hover:text-gray-700 p-1">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Store Name <span className="text-red-500">*</span></label>
                  <input type="text" value={form.storeName} onChange={(e) => { const name = e.target.value; setForm((prev) => ({ ...prev, storeName: name, slug: generateSlug(name) })); }} placeholder="e.g. Fashion Hub" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" required />
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Slug <span className="text-red-500">*</span></label>
                  <input type="text" value={form.slug} onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))} placeholder="fashion-hub" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" required />
                  <p className="mt-1.5 text-xs text-gray-500">Auto-generated from store name</p>
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Store Owner{selectedStore ? "s" : ""} <span className="text-red-500">*</span></label>
                  <div className="relative mb-2">
                    <input type="text" placeholder="Search owners..." value={ownerSearch} onChange={(e) => setOwnerSearch(e.target.value)} className="w-full px-3 py-2 pl-9 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm" />
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  </div>
                  <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-lg p-2 space-y-1 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                    {ownersLoading ? <p className="text-sm text-gray-500 text-center py-2">Loading owners...</p>
                      : filteredOwners.length === 0 ? <p className="text-sm text-gray-500 text-center py-2">{ownerSearch ? "No owners found" : "No owners available"}</p>
                      : filteredOwners.map((owner) => (
                        <label key={owner.userId} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                          <input type={selectedStore ? "checkbox" : "radio"} name="owner" checked={form.selectedOwners.includes(owner.userId)} onChange={() => toggleOwner(owner.userId)} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500" />
                          <span className="text-sm text-gray-700 truncate">{owner.userName} ({owner.email})</span>
                        </label>
                      ))}
                  </div>
                  {form.selectedOwners.length > 0 && <p className="mt-1.5 text-xs text-gray-600">Selected: {getSelectedOwnerNames()}</p>}
                  <p className="mt-1.5 text-xs text-gray-500">{selectedStore ? "You can select multiple owners when editing" : "Select one owner for new store"}</p>
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Description</label>
                  <textarea value={form.description} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} placeholder="Store description" rows={3} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none text-sm" />
                </div>
                <div>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked={form.status} onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.checked }))} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500" />
                    <span className="text-sm text-gray-700">Active Status</span>
                  </label>
                  <p className="mt-1.5 ml-7 text-xs text-gray-500">Store will be visible to customers</p>
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Store Logo {!selectedStore && <span className="text-red-500">*</span>}</label>
                  <div className="flex items-center gap-3">
                    <label htmlFor="logo-upload" className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-all">
                      <ImageIcon size={16} className="text-gray-500 flex-shrink-0" />
                      <span className="text-sm text-gray-600 truncate">{form.logoImage ? form.logoImage.name : form.existingLogoName ? getFileName(form.existingLogoName) : "Upload Logo"}</span>
                      <input type="file" id="logo-upload" accept="image/*" onChange={(e) => handleImageSelect(e, "logo")} className="hidden" />
                    </label>
                    {(form.logoImage || form.existingLogoName) && <button type="button" onClick={() => removeImage("logo")} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all flex-shrink-0"><X size={18} /></button>}
                  </div>
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Store Banner {!selectedStore && <span className="text-red-500">*</span>}</label>
                  <div className="flex items-center gap-3">
                    <label htmlFor="banner-upload" className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-all">
                      <Upload size={16} className="text-gray-500 flex-shrink-0" />
                      <span className="text-sm text-gray-600 truncate">{form.bannerImage ? form.bannerImage.name : form.existingBannerName ? getFileName(form.existingBannerName) : "Upload Banner"}</span>
                      <input type="file" id="banner-upload" accept="image/*" onChange={(e) => handleImageSelect(e, "banner")} className="hidden" />
                    </label>
                    {(form.bannerImage || form.existingBannerName) && <button type="button" onClick={() => removeImage("banner")} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all flex-shrink-0"><X size={18} /></button>}
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={handleCancel} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-all">Cancel</button>
                  <button type="submit" disabled={loading} className="flex-1 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all">
                    {loading ? <span className="flex items-center justify-center gap-2"><div className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-white border-r-transparent" />Saving...</span> : selectedStore ? "Update Store" : "Add Store"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      <ConfirmDeleteModal open={deleteModalOpen} title="Delete Store" description="Are you sure you want to delete this store? This action cannot be undone." loading={deleteLoading} onClose={() => { setDeleteModalOpen(false); setStoreToDelete(null); }} onConfirm={confirmDelete} />
    </DashboardLayout>
  );
};

export default StoresList;