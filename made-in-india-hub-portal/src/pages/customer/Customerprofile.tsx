import { useState, useEffect, useRef } from "react";
import { User, Mail, Phone, Calendar, Save, X } from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";
import {
    getCustomerProfile,
    updateCustomerProfile,
} from "../../api/customer.api";

const CustomerProfile = () => {
    const { user, updateUser } = useAuth();
    const [loading, setLoading] = useState(false);
    const [editing, setEditing] = useState(false);
    const [profile, setProfile] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phoneNumber: "",
        userName: "",
        createdAt: "",
        status: true,
    });

    const [form, setForm] = useState({
        first_name: "",
        last_name: "",
        email: "",
        phone_number: "",
    });

    const hasFetched = useRef(false);

    useEffect(() => {
        if (hasFetched.current) return;
        hasFetched.current = true;

        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            setLoading(true);
            const res = await getCustomerProfile();
            const userData = res.data.userData;

            setProfile({
                firstName: userData.firstName || "",
                lastName: userData.lastName || "",
                email: userData.email || "",
                phoneNumber: userData.phoneNumber || "",
                userName: userData.userName || "",
                createdAt: userData.createdAt || "",
                status: userData.status || false,
            });

            setForm({
                first_name: userData.firstName || "",
                last_name: userData.lastName || "",
                email: userData.email || "",
                phone_number: userData.phoneNumber || "",
            });
        } catch (error) {
            toast.error("Failed to load profile");
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = () => {
        setEditing(true);
        setForm({
            first_name: profile.firstName,
            last_name: profile.lastName,
            email: profile.email,
            phone_number: profile.phoneNumber,
        });
    };

    const handleCancel = () => {
        setEditing(false);
        setForm({
            first_name: profile.firstName,
            last_name: profile.lastName,
            email: profile.email,
            phone_number: profile.phoneNumber,
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            setLoading(true);

            const payload: any = {};
            if (form.first_name !== profile.firstName)
                payload.first_name = form.first_name;
            if (form.last_name !== profile.lastName)
                payload.last_name = form.last_name;
            if (form.email !== profile.email) payload.email = form.email;
            if (form.phone_number !== profile.phoneNumber)
                payload.phone_number = form.phone_number;

            if (Object.keys(payload).length === 0) {
                toast.info("No changes to save");
                setEditing(false);
                return;
            }

            const res = await updateCustomerProfile(payload);
            const updatedData = res.data.userData;

            setProfile({
                firstName: updatedData.firstName || "",
                lastName: updatedData.lastName || "",
                email: updatedData.email || "",
                phoneNumber: updatedData.phoneNumber || "",
                userName: updatedData.userName || "",
                createdAt: updatedData.createdAt || "",
                status: updatedData.status || false,
            });

            // Update user in context
            if (user) {
                updateUser({
                    fname: updatedData.firstName,
                    lname: updatedData.lastName,
                    email: updatedData.email,
                    phone: updatedData.phoneNumber,
                });
            }

            toast.success("Profile updated successfully");
            setEditing(false);
        } catch (error: any) {
            toast.error(
                error?.response?.data?.message || "Failed to update profile"
            );
        } finally {
            setLoading(false);
        }
    };

    if (loading && !profile.email) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-center">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-green-600 border-r-transparent"></div>
                    <p className="mt-4 text-sm text-gray-500">Loading profile...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-semibold text-gray-900">My Profile</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Manage your personal information
                    </p>
                </div>

                {!editing && (
                    <button
                        onClick={handleEdit}
                        className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors"
                    >
                        Edit Profile
                    </button>
                )}
            </div>

            {/* Profile Card */}
            <div className="bg-white rounded-xl border shadow-sm">
                {/* Profile Header */}
                <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-8 rounded-t-xl">
                    <div className="flex items-center gap-4">
                        <div className="h-20 w-20 rounded-full bg-white flex items-center justify-center">
                            <User size={40} className="text-green-600" />
                        </div>
                        <div className="text-white">
                            <h2 className="text-2xl font-bold">
                                {profile.firstName} {profile.lastName}
                            </h2>
                            <p className="text-green-100 text-sm mt-1">@{profile.userName}</p>
                            <div className="flex items-center gap-2 mt-2">
                                <span
                                    className={`px-2 py-1 rounded text-xs font-medium ${profile.status
                                        ? "bg-green-400 text-green-900"
                                        : "bg-red-400 text-red-900"
                                        }`}
                                >
                                    {profile.status ? "Active" : "Inactive"}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Profile Form */}
                <div className="p-6">
                    {editing ? (
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* First Name */}
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-gray-700">
                                        First Name
                                    </label>
                                    <div className="relative">
                                        <User
                                            size={18}
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                        />
                                        <input
                                            type="text"
                                            value={form.first_name}
                                            onChange={(e) =>
                                                setForm({ ...form, first_name: e.target.value })
                                            }
                                            placeholder="Enter first name"
                                            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500/20"
                                        />
                                    </div>
                                </div>

                                {/* Last Name */}
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-gray-700">
                                        Last Name
                                    </label>
                                    <div className="relative">
                                        <User
                                            size={18}
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                        />
                                        <input
                                            type="text"
                                            value={form.last_name}
                                            onChange={(e) =>
                                                setForm({ ...form, last_name: e.target.value })
                                            }
                                            placeholder="Enter last name"
                                            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500/20"
                                        />
                                    </div>
                                </div>

                                {/* Email */}
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-gray-700">
                                        Email Address
                                    </label>
                                    <div className="relative">
                                        <Mail
                                            size={18}
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                        />
                                        <input
                                            type="email"
                                            value={form.email}
                                            onChange={(e) =>
                                                setForm({ ...form, email: e.target.value })
                                            }
                                            placeholder="Enter email"
                                            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500/20"
                                        />
                                    </div>
                                </div>

                                {/* Phone */}
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-gray-700">
                                        Phone Number
                                    </label>
                                    <div className="relative">
                                        <Phone
                                            size={18}
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                        />
                                        <input
                                            type="tel"
                                            value={form.phone_number}
                                            onChange={(e) =>
                                                setForm({ ...form, phone_number: e.target.value })
                                            }
                                            placeholder="Enter phone number"
                                            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500/20"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3 pt-4 border-t">
                                <button
                                    type="button"
                                    onClick={handleCancel}
                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                >
                                    <X size={18} />
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    <Save size={18} />
                                    {loading ? "Saving..." : "Save Changes"}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* First Name */}
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-gray-500">
                                        First Name
                                    </label>
                                    <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-lg">
                                        <User size={18} className="text-gray-400" />
                                        <span className="text-gray-900">
                                            {profile.firstName || "Not set"}
                                        </span>
                                    </div>
                                </div>

                                {/* Last Name */}
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-gray-500">
                                        Last Name
                                    </label>
                                    <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-lg">
                                        <User size={18} className="text-gray-400" />
                                        <span className="text-gray-900">
                                            {profile.lastName || "Not set"}
                                        </span>
                                    </div>
                                </div>

                                {/* Email */}
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-gray-500">
                                        Email Address
                                    </label>
                                    <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-lg">
                                        <Mail size={18} className="text-gray-400" />
                                        <span className="text-gray-900">{profile.email}</span>
                                    </div>
                                </div>

                                {/* Phone */}
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-gray-500">
                                        Phone Number
                                    </label>
                                    <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-lg">
                                        <Phone size={18} className="text-gray-400" />
                                        <span className="text-gray-900">
                                            {profile.phoneNumber || "Not set"}
                                        </span>
                                    </div>
                                </div>

                                {/* Username */}
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-gray-500">
                                        Username
                                    </label>
                                    <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-lg">
                                        <User size={18} className="text-gray-400" />
                                        <span className="text-gray-900">{profile.userName}</span>
                                    </div>
                                </div>

                                {/* Member Since */}
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-gray-500">
                                        Member Since
                                    </label>
                                    <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-lg">
                                        <Calendar size={18} className="text-gray-400" />
                                        <span className="text-gray-900">
                                            {profile.createdAt
                                                ? new Date(profile.createdAt).toLocaleDateString(
                                                    "en-US",
                                                    {
                                                        year: "numeric",
                                                        month: "long",
                                                        day: "numeric",
                                                    }
                                                )
                                                : "N/A"}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CustomerProfile;