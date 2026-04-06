import { useEffect, useState, useRef } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { Edit, Trash, Plus, X, Search, Settings, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "react-toastify";
import { getAllAttributesApi, createAttributeApi, updateAttributeApi, deleteAttributeApi } from "../../api/productAttributes.api";
import { getAllStoresApi } from "../../api/Stores.api";
import { ATTRIBUTE_DATA_TYPES } from "../../types/productAttributes.types";
import ConfirmDeleteModal from "../../components/common/ConfirmDeleteModal";

type AttributeOption = { value: string; displayText: string; sortOrder?: number };
type Attribute = { id: number; name: string; slug: string; dataType: string; storeId: number | null; isRequired: boolean; defaultValue?: string; options?: any[]; createdAt?: string };
type Store = { id: number; storeName: string };

const AttributesManagementPage = () => {
  const [attributes,       setAttributes]       = useState<Attribute[]>([]);
  const [stores,           setStores]           = useState<Store[]>([]);
  const [loading,          setLoading]          = useState(false);
  const [selectedAttribute,setSelectedAttribute]= useState<Attribute | null>(null);
  const [showForm,         setShowForm]         = useState(false);
  const [searchQuery,      setSearchQuery]      = useState("");
  const [typeFilter,       setTypeFilter]       = useState("");
  const [requiredFilter,   setRequiredFilter]   = useState("");
  const [deleteModalOpen,  setDeleteModalOpen]  = useState(false);
  const [deleteId,         setDeleteId]         = useState<number | null>(null);
  const [deleteLoading,    setDeleteLoading]    = useState(false);
  const [expandedOptionId, setExpandedOptionId] = useState<number | null>(null);
  const didFetch = useRef(false);

  const [form, setForm] = useState({ name: "", slug: "", dataType: "", storeId: "", isRequired: false, defaultValue: "", options: [] as AttributeOption[] });
  const needsOptions = ["select", "multiselect"].includes(form.dataType);

  const fetchStores = async () => {
    try { const res = await getAllStoresApi(); setStores(res.data?.stores || []); }
    catch { console.error("Failed to fetch stores"); }
  };

  const fetchAttributes = async () => {
    try {
      setLoading(true);
      const res = await getAllAttributesApi();
      setAttributes(Array.isArray(res.data) ? res.data : res.data?.attributes || []);
    } catch (error: any) { toast.error("Failed to fetch attributes"); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (didFetch.current) return;
    didFetch.current = true;
    fetchStores(); fetchAttributes();
  }, []);

  const generateSlug = (name: string) => name.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");

  const emptyForm = () => ({ name: "", slug: "", dataType: "", storeId: "", isRequired: false, defaultValue: "", options: [] as AttributeOption[] });

  const handleAddClick = () => { setSelectedAttribute(null); setForm(emptyForm()); setShowForm(true); };

  const handleEditClick = (attribute: Attribute) => {
    setSelectedAttribute(attribute);
    setForm({ name: attribute.name, slug: attribute.slug, dataType: attribute.dataType, storeId: attribute.storeId?.toString() || "", isRequired: attribute.isRequired, defaultValue: attribute.defaultValue || "", options: attribute.options?.map((opt: any) => ({ value: opt.value, displayText: opt.value, sortOrder: opt.sortOrder })) || [] });
    setShowForm(true);
  };

  const handleCancel = () => { setSelectedAttribute(null); setShowForm(false); setForm(emptyForm()); };

  const addOption = () => setForm((prev) => ({ ...prev, options: [...prev.options, { value: "", displayText: "", sortOrder: prev.options.length + 1 }] }));
  const updateOption = (index: number, key: keyof AttributeOption, value: string) => setForm((prev) => ({ ...prev, options: prev.options.map((opt, i) => i === index ? { ...opt, [key]: value } : opt) }));
  const removeOption = (index: number) => setForm((prev) => ({ ...prev, options: prev.options.filter((_, i) => i !== index) }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error("Attribute name is required"); return; }
    if (!form.dataType) { toast.error("Field type is required"); return; }
    if (needsOptions && form.options.length === 0) { toast.error("At least one option is required"); return; }
    if (needsOptions && form.options.some((opt) => !opt.value.trim() || !opt.displayText.trim())) { toast.error("All options must have both value and display text"); return; }
    try {
      setLoading(true);
      const payload: any = { name: form.name.trim(), slug: form.slug.trim(), dataType: form.dataType, storeId: form.storeId ? Number(form.storeId) : null, isRequired: form.isRequired, defaultValue: form.defaultValue.trim() || null };
      if (needsOptions) payload.options = form.options.map((opt, index) => ({ value: opt.value.trim(), slug: generateSlug(opt.value), sortOrder: index + 1 }));
      if (selectedAttribute) { await updateAttributeApi(selectedAttribute.id, payload); toast.success("Attribute updated successfully"); }
      else { await createAttributeApi(payload); toast.success("Attribute created successfully"); }
      await fetchAttributes(); handleCancel();
    } catch (error: any) { toast.error(error?.response?.data?.error || error?.response?.data?.message || "Action failed"); }
    finally { setLoading(false); }
  };

  const openDeleteModal  = (id: number) => { setDeleteId(id); setDeleteModalOpen(true); };
  const closeDeleteModal = () => { setDeleteId(null); setDeleteModalOpen(false); };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try { setDeleteLoading(true); await deleteAttributeApi(deleteId); toast.success("Attribute deleted successfully"); await fetchAttributes(); closeDeleteModal(); }
    catch { toast.error("Delete failed"); }
    finally { setDeleteLoading(false); }
  };

  const toggleOptionsDropdown = (attrId: number) => setExpandedOptionId(expandedOptionId === attrId ? null : attrId);

  const filteredAttributes = attributes.filter((attr) => {
    const matchesSearch   = attr.name.toLowerCase().includes(searchQuery.toLowerCase()) || attr.slug.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRequired = requiredFilter === "" ? true : attr.isRequired.toString() === requiredFilter;
    const matchesType     = !typeFilter || attr.dataType === typeFilter;
    return matchesSearch && matchesRequired && matchesType;
  });

  const hasActiveFilters = searchQuery || requiredFilter || typeFilter;
  const clearAllFilters = () => { setSearchQuery(""); setRequiredFilter(""); setTypeFilter(""); };

  return (
    <DashboardLayout title="Product Attributes" subtitle="Manage custom attributes for your products">
      <div className="space-y-4 sm:space-y-6">

        {/* ── Filters and Add Button - Single Row ───────────────────────── */}
        <div className="bg-white rounded-xl border shadow-sm p-4">
          <div className="flex flex-col lg:flex-row gap-3">
            {/* Left: Filters */}
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input 
                  type="text" 
                  placeholder="Search..." 
                  value={searchQuery} 
                  onChange={(e) => setSearchQuery(e.target.value)} 
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" 
                />
              </div>
              <select 
                value={requiredFilter} 
                onChange={(e) => setRequiredFilter(e.target.value)} 
                className="px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm"
              >
                <option value="">Required</option>
                <option value="true">Required Only</option>
                <option value="false">Not Required</option>
              </select>
              <select 
                value={typeFilter} 
                onChange={(e) => setTypeFilter(e.target.value)} 
                className="px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm"
              >
                <option value="">Type</option>
                {ATTRIBUTE_DATA_TYPES.map((type) => (<option key={type.value} value={type.value}>{type.label}</option>))}
              </select>
            </div>

            {/* Right: Add Attribute Button */}
            <div className="flex items-center gap-2 lg:flex-shrink-0">
              <button 
                onClick={handleAddClick}
                className="flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap w-full lg:w-auto"
              >
                <Plus size={16} /> 
                <span>Add Attribute</span>
              </button>
            </div>
          </div>

          {/* Active Filters Tags */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t">
              {searchQuery    && <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">Search: {searchQuery}<button onClick={() => setSearchQuery("")}><X size={12} /></button></span>}
              {requiredFilter && <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">{requiredFilter === "true" ? "Required" : "Not Required"}<button onClick={() => setRequiredFilter("")}><X size={12} /></button></span>}
              {typeFilter     && <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">Type: {ATTRIBUTE_DATA_TYPES.find(t => t.value === typeFilter)?.label}<button onClick={() => setTypeFilter("")}><X size={12} /></button></span>}
              <button onClick={clearAllFilters} className="px-3 py-1 text-xs text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors">Clear All</button>
            </div>
          )}
        </div>

        {/* ── Desktop Table ─────────────────────────────────────────────── */}
        <div className="w-full">
          <div className="hidden lg:block bg-white rounded-xl border shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    {["Attribute","Type","Options","Required","Actions"].map((h) => (
                      <th key={h} className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-gray-600 ${h==="Actions"?"text-right":"text-left"}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {loading && filteredAttributes.length === 0 ? (
                    <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500"><div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent" /><p className="mt-2 text-sm">Loading attributes...</p></td></tr>
                  ) : filteredAttributes.length === 0 ? (
                    <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">No attributes found</td></tr>
                  ) : filteredAttributes.map((attr) => (
                    <tr key={attr.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600"><Settings size={20} /></div>
                          <div><p className="font-medium text-gray-900">{attr.name}</p><p className="text-xs text-gray-500">{attr.slug}</p></div>
                        </div>
                      </td>
                      <td className="px-4 py-3"><span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-blue-100 text-blue-800">{ATTRIBUTE_DATA_TYPES.find((t) => t.value === attr.dataType)?.label || attr.dataType}</span></td>
                      <td className="px-4 py-3">
                        <div className="relative">
                          {attr.options && attr.options.length > 0 ? (
                            <>
                              <button onClick={() => toggleOptionsDropdown(attr.id)} className="flex items-center gap-1 text-gray-600 hover:text-gray-900 transition-colors">
                                <span>{attr.options.length} option{attr.options.length !== 1 ? "s" : ""}</span>
                                {expandedOptionId === attr.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                              </button>
                              {expandedOptionId === attr.id && (
                                <div className="absolute left-0 top-full mt-1 z-10 bg-white border border-gray-200 rounded-lg shadow-lg min-w-[200px] max-h-[300px] overflow-y-auto">
                                  <div className="p-2">
                                    <div className="text-xs font-medium text-gray-500 px-2 py-1 mb-1">Available Options:</div>
                                    {attr.options.map((opt: any, index: number) => (
                                      <div key={opt.id || index} className="px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded">
                                        <span className="font-medium">{opt.value}</span>
                                        {opt.displayText && opt.displayText !== opt.value && <span className="text-gray-500 ml-1">({opt.displayText})</span>}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </>
                          ) : <span className="text-gray-400">0 options</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3">{attr.isRequired ? <span className="text-red-600 font-medium">Yes</span> : <span className="text-gray-500">No</span>}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button onClick={() => handleEditClick(attr)} className="p-1.5 rounded-md hover:bg-gray-100 text-gray-600 transition-colors" title="Edit"><Edit size={16} /></button>
                          <button onClick={() => openDeleteModal(attr.id)} className="p-1.5 rounded-md hover:bg-red-50 text-red-600 transition-colors" title="Delete"><Trash size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Mobile Cards ──────────────────────────────────────────────── */}
          <div className="lg:hidden space-y-3">
            {loading && filteredAttributes.length === 0 ? (
              <div className="bg-white rounded-lg border shadow-sm p-8 text-center"><div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent" /><p className="mt-2 text-sm text-gray-500">Loading attributes...</p></div>
            ) : filteredAttributes.length === 0 ? (
              <div className="bg-white rounded-lg border shadow-sm p-8 text-center text-gray-500">No attributes found</div>
            ) : filteredAttributes.map((attr) => (
              <div key={attr.id} className="bg-white rounded-lg border shadow-sm p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3 mb-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600"><Settings size={24} /></div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 text-base">{attr.name}</h3>
                    <p className="text-xs text-gray-500 mt-1">{attr.slug}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-800">{ATTRIBUTE_DATA_TYPES.find((t) => t.value === attr.dataType)?.label}</span>
                      {attr.isRequired && <span className="text-xs text-red-600 font-medium">Required</span>}
                    </div>
                    {attr.options && attr.options.length > 0 && (
                      <div className="mt-2">
                        <button onClick={() => toggleOptionsDropdown(attr.id)} className="flex items-center gap-1 text-xs text-gray-600 hover:text-gray-900">
                          <span>{attr.options.length} option{attr.options.length !== 1 ? "s" : ""}</span>
                          {expandedOptionId === attr.id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                        {expandedOptionId === attr.id && (
                          <div className="mt-2 bg-gray-50 rounded-lg p-2 border border-gray-200">
                            <div className="text-xs font-medium text-gray-500 mb-1">Options:</div>
                            <div className="space-y-1">{attr.options.map((opt: any, index: number) => (<div key={opt.id || index} className="text-xs text-gray-700">• {opt.value}</div>))}</div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t">
                  <div className="text-xs text-gray-500">{attr.storeId ? stores.find((s) => s.id === attr.storeId)?.storeName : "Global"}</div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => handleEditClick(attr)} className="p-2 rounded-md hover:bg-gray-100 text-gray-600 transition-colors"><Edit size={16} /></button>
                    <button onClick={() => openDeleteModal(attr.id)} className="p-2 rounded-md hover:bg-red-50 text-red-600 transition-colors"><Trash size={16} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Form Slide-in ─────────────────────────────────────────────────── */}
      {showForm && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={handleCancel} />
          <div className="fixed right-0 top-0 z-50 h-full w-full sm:w-[480px] md:w-[600px] bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b px-4 sm:px-6 py-4 bg-gray-50">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900">{selectedAttribute ? "Edit Attribute" : "Add Attribute"}</h2>
              <button onClick={handleCancel} className="text-xl text-gray-400 hover:text-gray-700 p-1">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Attribute Name <span className="text-red-500">*</span></label>
                  <input type="text" value={form.name} onChange={(e) => { const name = e.target.value; setForm((prev) => ({ ...prev, name, slug: generateSlug(name) })); }} placeholder="e.g. Size, Color, Material" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" required />
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Slug <span className="text-red-500">*</span></label>
                  <input type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="size-color-material" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" required />
                  <p className="mt-1.5 text-xs text-gray-500">Auto-generated from name</p>
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Field Type <span className="text-red-500">*</span></label>
                  <select value={form.dataType} onChange={(e) => setForm({ ...form, dataType: e.target.value, options: [] })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" required>
                    <option value="">Select field type...</option>
                    {ATTRIBUTE_DATA_TYPES.map((type) => (<option key={type.value} value={type.value}>{type.label}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Store</label>
                  <select value={form.storeId} onChange={(e) => setForm({ ...form, storeId: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm">
                    <option value="">Global (All Stores)</option>
                    {stores.map((store) => (<option key={store.id} value={store.id}>{store.storeName}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-gray-700">Default Value</label>
                  <input type="text" value={form.defaultValue} onChange={(e) => setForm({ ...form, defaultValue: e.target.value })} placeholder="Optional default value" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm" />
                </div>
                <div>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked={form.isRequired} onChange={(e) => setForm({ ...form, isRequired: e.target.checked })} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500" />
                    <span className="text-sm text-gray-700">Required field</span>
                  </label>
                  <p className="ml-7 mt-1 text-xs text-gray-500">Users must fill this attribute when adding products</p>
                </div>
                {needsOptions && (
                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between mb-3">
                      <label className="text-sm font-medium text-gray-700">Options <span className="text-red-500">*</span></label>
                      <button type="button" onClick={addOption} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 border border-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors"><Plus size={14} />Add Option</button>
                    </div>
                    {form.options.length === 0 ? (
                      <div className="bg-gray-50 rounded-lg p-6 border-2 border-dashed border-gray-300 text-center">
                        <p className="text-sm text-gray-600 mb-2">No options added yet</p>
                        <button type="button" onClick={addOption} className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">Click "Add Option" to start</button>
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-64 overflow-y-auto">
                        {form.options.map((option, index) => (
                          <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                            <div className="flex-1 grid grid-cols-2 gap-3">
                              <input type="text" value={option.value} onChange={(e) => updateOption(index, "value", e.target.value)} placeholder="Value (e.g. S)" className="px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm" />
                              <input type="text" value={option.displayText} onChange={(e) => updateOption(index, "displayText", e.target.value)} placeholder="Display (e.g. Small)" className="px-3 py-2 border border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none text-sm" />
                            </div>
                            <button type="button" onClick={() => removeOption(index)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={16} /></button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <div className="flex gap-3 pt-4 border-t">
                  <button type="button" onClick={handleCancel} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-all">Cancel</button>
                  <button type="submit" disabled={loading} className="flex-1 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all">
                    {loading ? "Saving..." : selectedAttribute ? "Update Attribute" : "Create Attribute"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      <ConfirmDeleteModal open={deleteModalOpen} title="Delete Attribute" description="Are you sure you want to delete this attribute? This action cannot be undone and will affect all products using this attribute." loading={deleteLoading} onClose={closeDeleteModal} onConfirm={confirmDelete} />
    </DashboardLayout>
  );
};

export default AttributesManagementPage;