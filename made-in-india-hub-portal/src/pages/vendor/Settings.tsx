import { useState } from "react";
import { Save, Mail, Phone, UserCircle, Pencil, X, LogOut } from "lucide-react";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { updateProfileApi } from "../../api/profile.api";

const VendorSettings = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [profileForm, setProfileForm] = useState({
    fname: user?.fname || "",
    lname: user?.lname || "",
    username: user?.username || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });

  const handleEditClick = () => {
    setProfileForm({
      fname: user?.fname || "",
      lname: user?.lname || "",
      username: user?.username || "",
      email: user?.email || "",
      phone: user?.phone || "",
    });
    setEditing(true);
  };

  const handleCancel = () => {
    setProfileForm({
      fname: user?.fname || "",
      lname: user?.lname || "",
      username: user?.username || "",
      email: user?.email || "",
      phone: user?.phone || "",
    });
    setEditing(false);
  };

  const handleSave = async () => {
    if (!profileForm.fname.trim()) { toast.error("First name is required"); return; }
    if (!profileForm.lname.trim()) { toast.error("Last name is required"); return; }
    if (!profileForm.email.trim()) { toast.error("Email is required"); return; }
    try {
      setSaving(true);
      const res = await updateProfileApi({
        first_name: profileForm.fname,
        last_name: profileForm.lname,
        email: profileForm.email,
        phone_number: profileForm.phone,
      });
      const updatedUser = res.userData || res;
      updateUser({
        ...user,
        fname: updatedUser.firstName,
        lname: updatedUser.lastName,
        username: updatedUser.userName,
        email: updatedUser.email,
        phone: updatedUser.phoneNumber,
      });
      toast.success("Profile updated successfully");
      setEditing(false);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const inputClass = (active: boolean) =>
    `w-full px-3 py-2 border rounded-lg text-sm transition-colors ${
      active
        ? "border-indigo-300 bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        : "border-gray-200 bg-gray-50 text-gray-600 cursor-not-allowed"
    }`;

  return (
    <div className="space-y-4 sm:space-y-6 max-w-5xl mx-auto px-4 sm:px-0">

      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">My Profile</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Manage your account settings and preferences
          </p>
        </div>
        <button
          onClick={() => { logout(); navigate("/login"); }}
          className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
        >
          <LogOut size={15} />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        {/* Card header */}
        <div className="px-4 sm:px-6 py-4 border-b bg-gray-50 flex items-center justify-between">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900">Profile Information</h3>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Your personal information and contact details
            </p>
          </div>
          {!editing ? (
            <button
              onClick={handleEditClick}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-indigo-600 border border-indigo-200 rounded-lg hover:bg-indigo-50 transition-colors"
            >
              <Pencil size={14} /> Edit
            </button>
          ) : (
            <button
              onClick={handleCancel}
              disabled={saving}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              <X size={14} /> Cancel
            </button>
          )}
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          {/* Avatar row */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 flex-shrink-0">
              <UserCircle size={40} className="sm:w-12 sm:h-12" />
            </div>
            <div className="text-center sm:text-left">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
                {user?.fname} {user?.lname}
              </h2>
              <p className="text-sm text-gray-500">@{user?.username}</p>
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-2 sm:gap-4 mt-2">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-600">
                  <Mail size={14} />
                  <span className="break-all">{user?.email}</span>
                </div>
                {user?.phone && (
                  <div className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-600">
                    <Phone size={14} />
                    {user?.phone}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Form fields */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block mb-1.5 text-sm font-medium text-gray-700">
                  First Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={profileForm.fname}
                  disabled={!editing}
                  onChange={(e) => setProfileForm({ ...profileForm, fname: e.target.value })}
                  className={inputClass(editing)}
                  placeholder="John"
                />
              </div>
              <div>
                <label className="block mb-1.5 text-sm font-medium text-gray-700">
                  Last Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={profileForm.lname}
                  disabled={!editing}
                  onChange={(e) => setProfileForm({ ...profileForm, lname: e.target.value })}
                  className={inputClass(editing)}
                  placeholder="Doe"
                />
              </div>
            </div>

            <div>
              <label className="block mb-1.5 text-sm font-medium text-gray-700">Username</label>
              <input
                type="text"
                value={profileForm.username}
                disabled={!editing}
                onChange={(e) => setProfileForm({ ...profileForm, username: e.target.value })}
                className={inputClass(editing)}
                placeholder="johndoe"
              />
              <p className="mt-1.5 text-xs text-gray-500">Your unique identifier on the platform</p>
            </div>

            <div>
              <label className="block mb-1.5 text-sm font-medium text-gray-700">
                Email Address <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="email"
                  value={profileForm.email}
                  disabled={!editing}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  className={`${inputClass(editing)} pl-10`}
                  placeholder="john@example.com"
                />
              </div>
            </div>

            <div>
              <label className="block mb-1.5 text-sm font-medium text-gray-700">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="tel"
                  value={profileForm.phone}
                  disabled={!editing}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className={`${inputClass(editing)} pl-10`}
                  placeholder="+1 (555) 000-0000"
                />
              </div>
              <p className="mt-1.5 text-xs text-gray-500">
                Optional. For customer support and order updates.
              </p>
            </div>

            {editing && (
              <div className="pt-2 border-t">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Save size={15} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VendorSettings;