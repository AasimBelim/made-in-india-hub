import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { addUserApi, updateUserApi } from "../../api/users.api";
import { getAllStoresApi } from "../../api/Stores.api";
import { Eye, EyeOff, Upload, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const UserForm = ({ editUser, onSuccess }: any) => {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [stores, setStores] = useState<any[]>([]);
  const [loadingStores, setLoadingStores] = useState(false);

  const [form, setForm] = useState({
    user_name: "",
    email: "",
    password: "",
    phone_number: "",
    first_name: "",
    last_name: "",
    roles: [] as string[],
    status: true,
    store_id: "", // For selecting existing store
    store_name: "",
    store_description: "",
    logo_image: null as File | null,
    banner_image: null as File | null,
  });

  const isVendor = form.roles.includes("vendor");

  const extractImageMeta = (file: File): Promise<any> =>
    new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);

      img.src = url;
      img.onload = () => {
        resolve({
          fileName: file.name,
          mimeType: file.type,
          fileSize: Number((file.size / 1024).toFixed(2)),
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
        URL.revokeObjectURL(url);
      };
    });

  const ROLE_OPTIONS = [
    { label: "Admin", value: "admin" },
    { label: "Vendor", value: "vendor" },
    { label: "Customer", value: "user" },
  ];

  // Fetch all stores
  const fetchStores = async () => {
    try {
      setLoadingStores(true);
      const res = await getAllStoresApi({ limit: -1 });
      setStores(res.data?.stores || []);
    } catch (error) {
      console.error("Failed to fetch stores", error);
    } finally {
      setLoadingStores(false);
    }
  };

  useEffect(() => {
    fetchStores();
  }, []);

  useEffect(() => {
    if (editUser) {
      setForm({
        user_name: editUser.userName,
        email: editUser.email,
        password: editUser.password || "",
        phone_number: editUser.phoneNumber || "",
        first_name: editUser.firstName || "",
        last_name: editUser.lastName || "",
        roles: editUser.roles || [],
        status: editUser.status ?? true,
        store_id: editUser.vendor?.storeId?.toString() || "",
        store_name: editUser.vendor?.storeName || "",
        store_description: editUser.vendor?.storeDescription || "",
        logo_image: null,
        banner_image: null,
      });
    } else {
      resetForm();
    }
  }, [editUser]);

  useEffect(() => {
    if (!isVendor && !editUser) {
      setForm((prev) => ({
        ...prev,
        store_id: "",
        store_name: "",
        store_description: "",
        logo_image: null,
        banner_image: null,
      }));
    }
  }, [isVendor, editUser]);

  const resetForm = () => {
    setForm({
      user_name: "",
      email: "",
      password: "",
      phone_number: "",
      first_name: "",
      last_name: "",
      roles: [],
      status: true,
      store_id: "",
      store_name: "",
      store_description: "",
      logo_image: null,
      banner_image: null,
    });
  };

  const validateForm = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) {
      toast.error("Please enter a valid email address");
      return false;
    }

    if (!/^\d{10}$/.test(form.phone_number)) {
      toast.error("Phone number must be 10 digits");
      return false;
    }

    if (!editUser) {
      if (!form.password || form.password.length < 6) {
        toast.error("Password must be at least 6 characters");
        return false;
      }
    } else {
      if (form.password && form.password.length < 6) {
        toast.error("New password must be at least 6 characters");
        return false;
      }
    }

    // Validate vendor fields
    if (form.roles.includes("vendor")) {
      // For edit: Must select existing store OR provide new store details
      if (editUser) {
        if (!form.store_id && !form.store_name.trim()) {
          toast.error("Please select an existing store or create a new one");
          return false;
        }

        // If creating new store, validate all fields
        if (!form.store_id && form.store_name.trim()) {
          if (!form.store_description.trim()) {
            toast.error("Store description is required for new store");
            return false;
          }
          if (!form.logo_image) {
            toast.error("Store logo is required for new store");
            return false;
          }
          if (!form.banner_image) {
            toast.error("Store banner is required for new store");
            return false;
          }
        }
      } else {
        // For new user: Must provide all store details
        if (!form.store_name.trim()) {
          toast.error("Store name is required for vendor");
          return false;
        }
        if (!form.store_description.trim()) {
          toast.error("Store description is required for vendor");
          return false;
        }
        if (!form.logo_image) {
          toast.error("Store logo is required for new vendor");
          return false;
        }
        if (!form.banner_image) {
          toast.error("Store banner is required for new vendor");
          return false;
        }
      }
    }

    return true;
  };

  const submit = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      if (editUser) {
        const payload: any = {
          email: form.email,
          first_name: form.first_name,
          last_name: form.last_name,
          phone_number: form.phone_number,
          roles: form.roles,
          status: form.status,
        };

        // Add vendor/store data if vendor role is selected
        if (isVendor) {
          // If existing store selected, send store_id
          if (form.store_id) {
            payload.store_id = parseInt(form.store_id);
          } else if (form.store_name.trim()) {
            // If creating new store, send all store details
            payload.store_name = form.store_name;
            payload.store_description = form.store_description;

            if (form.logo_image) {
              payload.logo_image = await extractImageMeta(form.logo_image);
            }

            if (form.banner_image) {
              payload.banner_image = await extractImageMeta(form.banner_image);
            }
          }
        }

        if (form.password) {
          payload.password = form.password;
        }

        await updateUserApi(editUser.userId, payload);

        if (user && user.id === editUser.userId) {
          updateUser({
            email: payload.email,
            roles: payload.roles,
          });
        }

        toast.success("User updated successfully");

        if (user && user.id === editUser.userId) {
          updateUser({
            fname: form.first_name,
            lname: form.last_name,
          });

          const storedUser = localStorage.getItem("user");
          if (storedUser) {
            const parsed = JSON.parse(storedUser);
            localStorage.setItem(
              "user",
              JSON.stringify({
                ...parsed,
                fname: form.first_name,
                lname: form.last_name,
              })
            );
          }
        }
      } else {
        const payload: any = { ...form };

        if (isVendor) {
          if (form.logo_image) {
            payload.logo_image = await extractImageMeta(form.logo_image);
          }
          if (form.banner_image) {
            payload.banner_image = await extractImageMeta(form.banner_image);
          }
        }

        await addUserApi(payload);
        toast.success("User added successfully");
      }

      resetForm();
      onSuccess();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Action failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Form Title */}
      <div>
        <h3 className="text-base sm:text-lg font-semibold text-gray-900">
          {editUser ? `Edit User: ${editUser.userName}` : "Add New User"}
        </h3>
        <p className="mt-1 text-xs sm:text-sm text-gray-500">
          {editUser ? "Update user information below" : "Fill in the details to create a new user"}
        </p>
      </div>

      {/* Form Fields */}
      <div className="space-y-4">
        {/* Username */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Username {!editUser && <span className="text-red-500">*</span>}
          </label>
          <input
            type="text"
            className="w-full rounded-lg border border-gray-300 px-3 sm:px-4 py-2 sm:py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-gray-50 disabled:text-gray-500 transition-colors"
            placeholder="Enter username"
            value={form.user_name}
            disabled={!!editUser}
            onChange={(e) => setForm({ ...form, user_name: e.target.value })}
          />
          {editUser && (
            <p className="mt-1 text-xs text-gray-500">Username cannot be changed</p>
          )}
        </div>

        {/* First Name & Last Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              First Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className="w-full rounded-lg border border-gray-300 px-3 sm:px-4 py-2 sm:py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
              placeholder="First name"
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Last Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className="w-full rounded-lg border border-gray-300 px-3 sm:px-4 py-2 sm:py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
              placeholder="Last name"
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
            />
          </div>
        </div>

        {/* Email */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Email <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            className="w-full rounded-lg border border-gray-300 px-3 sm:px-4 py-2 sm:py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
            placeholder="email@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>

        {/* Phone Number */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Phone Number <span className="text-red-500">*</span>
          </label>
          <input
            type="tel"
            className="w-full rounded-lg border border-gray-300 px-3 sm:px-4 py-2 sm:py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
            placeholder="10-digit phone number"
            value={form.phone_number}
            maxLength={10}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, "");
              setForm({ ...form, phone_number: value });
            }}
          />
          <p className="mt-1 text-xs text-gray-500">Enter 10 digits without spaces or dashes</p>
        </div>

        {/* Roles */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            User Roles <span className="text-red-500">*</span>
          </label>
          <div className="space-y-2.5 rounded-lg border border-gray-200 p-3 sm:p-4 bg-gray-50">
            {ROLE_OPTIONS.map((r) => (
              <label key={r.value} className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-0 cursor-pointer transition-colors"
                  checked={form.roles.includes(r.value)}
                  onChange={(e) => {
                    setForm((prev) => ({
                      ...prev,
                      roles: e.target.checked
                        ? [...prev.roles, r.value]
                        : prev.roles.filter((role) => role !== r.value),
                    }));
                  }}
                />
                <span className="text-sm text-gray-700 group-hover:text-gray-900 transition-colors">
                  {r.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Vendor Information Section */}
        {isVendor && (
          <div className="space-y-4 border-t-2 border-gray-200 pt-5 mt-5">
            <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 sm:p-4">
              <h4 className="text-sm sm:text-base font-semibold text-indigo-900 mb-1">
                Store Assignment
              </h4>
              <p className="text-xs sm:text-sm text-indigo-700">
                {editUser
                  ? "Select an existing store or create a new one"
                  : "Provide store details for the new vendor"}
              </p>
            </div>

            {/* EDIT MODE: Show dropdown to select existing store OR create new */}
            {editUser ? (
              <>
                {/* Store Selection Dropdown */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Select Existing Store
                  </label>
                  <select
                    value={form.store_id}
                    onChange={(e) => {
                      const storeId = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        store_id: storeId,
                        // Clear new store fields when selecting existing
                        store_name: storeId ? "" : prev.store_name,
                        store_description: storeId ? "" : prev.store_description,
                        logo_image: storeId ? null : prev.logo_image,
                        banner_image: storeId ? null : prev.banner_image,
                      }));
                    }}
                    className="w-full rounded-lg border border-gray-300 px-3 sm:px-4 py-2 sm:py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                    disabled={loadingStores}
                  >
                    <option value="">-- Select Store --</option>
                    {stores.map((store) => (
                      <option key={store.id} value={store.id}>
                        {store.storeName}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-gray-500">
                    Select an existing store to assign or leave blank to create new
                  </p>
                </div>

                {/* Show "OR Create New Store" section if no store selected */}
                {!form.store_id && (
                  <>
                    {/* <div className="flex items-center gap-3 my-4">
                      <div className="flex-1 border-t border-gray-300"></div>
                      <span className="text-sm font-medium text-gray-500">OR Create New Store</span>
                      <div className="flex-1 border-t border-gray-300"></div>
                    </div> */}


                    {/* <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Store Name
                      </label>
                      <input
                        type="text"
                        value={form.store_name}
                        onChange={(e) => setForm({ ...form, store_name: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 px-3 sm:px-4 py-2 sm:py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                        placeholder="e.g. Artisan Crafts Store"
                      />
                    </div> */}


                    {/* <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Store Description
                      </label>
                      <textarea
                        rows={3}
                        value={form.store_description}
                        onChange={(e) => setForm({ ...form, store_description: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 px-3 sm:px-4 py-2 sm:py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none transition-colors"
                        placeholder="Brief description about the store"
                      />
                    </div> */}


                    {/* <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Store Logo
                      </label>
                      <div className="flex items-center gap-3">
                        <label
                          htmlFor="logo-upload"
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                        >
                          <Upload size={16} className="text-gray-500" />
                          <span className="text-sm text-gray-600 truncate">
                            {form.logo_image ? form.logo_image.name : "Upload logo"}
                          </span>
                          <input
                            type="file"
                            id="logo-upload"
                            accept="image/*"
                            onChange={(e) => setForm({ ...form, logo_image: e.target.files?.[0] || null })}
                            className="hidden"
                          />
                        </label>
                        {form.logo_image && (
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, logo_image: null })}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <X size={18} />
                          </button>
                        )}
                      </div>
                    </div> */}


                    {/* <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Store Banner
                      </label>
                      <div className="flex items-center gap-3">
                        <label
                          htmlFor="banner-upload"
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                        >
                          <Upload size={16} className="text-gray-500" />
                          <span className="text-sm text-gray-600 truncate">
                            {form.banner_image ? form.banner_image.name : "Upload banner"}
                          </span>
                          <input
                            type="file"
                            id="banner-upload"
                            accept="image/*"
                            onChange={(e) => setForm({ ...form, banner_image: e.target.files?.[0] || null })}
                            className="hidden"
                          />
                        </label>
                        {form.banner_image && (
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, banner_image: null })}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <X size={18} />
                          </button>
                        )}
                      </div>
                    </div> */}
                  </>
                )}
              </>
            ) : (
              <>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Store Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.store_name}
                    onChange={(e) => setForm({ ...form, store_name: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 sm:px-4 py-2 sm:py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                    placeholder="e.g. Artisan Crafts Store"
                  />
                </div>


                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Store Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={form.store_description}
                    onChange={(e) => setForm({ ...form, store_description: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 sm:px-4 py-2 sm:py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none transition-colors"
                    placeholder="Brief description about the store and products"
                  />
                  <p className="mt-1 text-xs text-gray-500">Maximum 200 characters recommended</p>
                </div>


                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Store Logo <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="logo-upload"
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                    >
                      <Upload size={16} className="text-gray-500" />
                      <span className="text-sm text-gray-600 truncate">
                        {form.logo_image ? form.logo_image.name : "Upload logo image"}
                      </span>
                      <input
                        type="file"
                        id="logo-upload"
                        accept="image/*"
                        onChange={(e) => setForm({ ...form, logo_image: e.target.files?.[0] || null })}
                        className="hidden"
                      />
                    </label>
                    {form.logo_image && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, logo_image: null })}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Remove logo"
                      >
                        <X size={18} />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Recommended: Square image, 400x400px minimum</p>
                </div>


                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Store Banner <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="banner-upload"
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                    >
                      <Upload size={16} className="text-gray-500" />
                      <span className="text-sm text-gray-600 truncate">
                        {form.banner_image ? form.banner_image.name : "Upload banner image"}
                      </span>
                      <input
                        type="file"
                        id="banner-upload"
                        accept="image/*"
                        onChange={(e) => setForm({ ...form, banner_image: e.target.files?.[0] || null })}
                        className="hidden"
                      />
                    </label>
                    {form.banner_image && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, banner_image: null })}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Remove banner"
                      >
                        <X size={18} />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Recommended: Wide image, 1200x400px minimum</p>
                </div>
              </>
            )}
          </div>
        )}

        {/* Status */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Account Status
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, status: !prev.status }))}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.status ? "bg-indigo-600" : "bg-gray-300"
                }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${form.status ? "translate-x-6" : "translate-x-1"
                  }`}
              />
            </button>
            <span className="text-sm text-gray-700">
              {form.status ? "Active" : "Inactive"}
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            {form.status ? "User can access their account" : "User cannot log in"}
          </p>
        </div>

        {/* Password - Only for Add User */}
        {!editUser && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                className="w-full rounded-lg border border-gray-300 px-3 sm:px-4 py-2 sm:py-2.5 pr-10 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                placeholder="Enter password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors focus:outline-none"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-500">Minimum 6 characters</p>
          </div>
        )}

        {/* Submit Button */}
        <button
          onClick={submit}
          disabled={loading}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 sm:py-3 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Saving...
            </span>
          ) : editUser ? (
            "Update User"
          ) : (
            "Add User"
          )}
        </button>
      </div>
    </div>
  );
};

export default UserForm;