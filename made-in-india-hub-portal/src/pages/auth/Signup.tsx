import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, User, Users, Upload, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { uiRoleToApiRole } from "../../utils/roleMapper";
import { toastSuccess, toastError } from "../../utils/toast";
import { validateSignup } from "../../utils/signupValidation";

const SignUp = () => {
  const navigate = useNavigate();
  const { signup } = useAuth();

  const [accountType, setAccountType] = useState<"user" | "vendor">("user");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const extractImageMeta = (file: File): Promise<{
    fileName: string;
    mimeType: string;
    fileSize: number;
    width: number;
    height: number;
  }> => {
    return new Promise((resolve) => {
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
  };

  const [form, setForm] = useState({
    user_name: "",
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
    store_name: "",
    store_description: "",
    logo_image: null as File | null,
    banner_image: null as File | null,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (name === "phone") {
      const numericValue = value.replace(/\D/g, "");
      setForm({ ...form, [name]: numericValue });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, files } = e.target;
    if (!files || !files[0]) return;

    setForm({ ...form, [name]: files[0] });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const error = validateSignup(form, accountType);

    if (error) {
      toastError(error);
      return;
    }

    try {
      setLoading(true);

      const payload: any = {
        user_name: form.user_name,
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        password: form.password,
        phone_number: form.phone,
        role: uiRoleToApiRole(accountType),
      };

      if (accountType === "vendor") {
        let logoMeta = null;
        let bannerMeta = null;

        if (form.logo_image) {
          logoMeta = await extractImageMeta(form.logo_image);
        }

        if (form.banner_image) {
          bannerMeta = await extractImageMeta(form.banner_image);
        }

        payload.store_name = form.store_name;
        payload.store_description = form.store_description;
        payload.logo_image = logoMeta;
        payload.banner_image = bannerMeta;
      }

      await signup(payload);

      toastSuccess("Account created successfully");
      navigate("/login");
    } catch (err: any) {
      toastError(err?.response?.data?.message || err?.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen bg-gray-50">
      {/* Left Side - Form */}
      <div className="flex flex-col w-full lg:w-1/2 bg-white">
        <div className="flex-1 flex flex-col justify-center px-6 py-8 sm:px-12 lg:px-16 xl:px-20">
          {/* Back Button */}
          <Link
            to="/login"
            className={`mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors w-fit ${loading ? 'pointer-events-none opacity-50' : ''}`}
          >
            <ArrowLeft size={18} />
            Back to Login
          </Link>

          {/* Header */}
          <div className="mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
              Create an account
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              Join Made in India Hub today
            </p>
          </div>

          {/* Account Type Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              I want to register as
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAccountType("user")}
                disabled={loading}

                className={`relative rounded-lg border-2 p-3 sm:p-4 text-left transition-all ${loading ? 'opacity-50 cursor-not-allowed' : ''} ${accountType === "user" ? "border-indigo-600 bg-indigo-50" : "border-gray-200 bg-white hover:border-gray-300"}`}

              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                  <div
                    className={`flex-shrink-0 rounded-lg p-1.5 sm:p-2 w-fit ${accountType === "user"
                      ? "bg-indigo-100 text-indigo-600"
                      : "bg-gray-100 text-gray-600"
                      }`}
                  >
                    <User size={18} className="sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`font-medium text-sm sm:text-base ${accountType === "user" ? "text-indigo-900" : "text-gray-900"
                        }`}
                    >
                      Customer
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">Browse & purchase</p>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAccountType("vendor")}
                className={`relative rounded-lg border-2 p-3 sm:p-4 text-left transition-all ${accountType === "vendor"
                  ? "border-indigo-600 bg-indigo-50"
                  : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                  <div
                    className={`flex-shrink-0 rounded-lg p-1.5 sm:p-2 w-fit ${accountType === "vendor"
                      ? "bg-indigo-100 text-indigo-600"
                      : "bg-gray-100 text-gray-600"
                      }`}
                  >
                    <Users size={18} className="sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`font-medium text-sm sm:text-base ${accountType === "vendor" ? "text-indigo-900" : "text-gray-900"
                        }`}
                    >
                      Vendor
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">Sell products</p>
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Username <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="user_name"
                placeholder="Choose a username"
                value={form.user_name}
                onChange={handleChange}
                disabled={loading}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 sm:py-3 text-sm sm:text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                required
              />
            </div>

            {/* First & Last Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  First Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="first_name"
                  placeholder="First name"
                  value={form.first_name}
                  onChange={handleChange}
                  disabled={loading}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 sm:py-3 text-sm sm:text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Last Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="last_name"
                  placeholder="Last name"
                  value={form.last_name}
                  onChange={handleChange}
                  disabled={loading}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 sm:py-3 text-sm sm:text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Email Address <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                name="email"
                placeholder="your@email.com"
                value={form.email}
                disabled={loading}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 sm:py-3 text-sm sm:text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                required
              />
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                name="phone"
                placeholder="10-digit mobile number"
                inputMode="numeric"
                maxLength={10}
                disabled={loading}
                value={form.phone}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 sm:py-3 text-sm sm:text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                required
              />
              <p className="mt-1 text-xs text-gray-500">Enter 10 digits without spaces or dashes</p>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Create a strong password"
                  value={form.password}
                  disabled={loading}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 sm:py-3 pr-10 text-sm sm:text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                  required
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <p className="mt-1 text-xs text-gray-500">Minimum 6 characters required</p>
            </div>

            {/* Vendor Information Section */}
            {accountType === "vendor" && (
              <div className="space-y-4 border-t-2 border-gray-200 pt-5 mt-5">
                <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 sm:p-4">
                  <h3 className="text-sm sm:text-base font-semibold text-indigo-900 mb-1">
                    Store Information
                  </h3>
                  <p className="text-xs sm:text-sm text-indigo-700">
                    These details will be visible to customers on your store page
                  </p>
                </div>

                {/* Store Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Store Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="store_name"
                    value={form.store_name}
                    onChange={handleChange}
                    disabled={loading}
                    placeholder="e.g. Artisan Crafts Store"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 sm:py-3 text-sm sm:text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                    required
                  />
                </div>

                {/* Store Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Store Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="store_description"
                    value={form.store_description}
                    disabled={loading}
                    onChange={(e) => setForm({ ...form, store_description: e.target.value })}
                    rows={3}
                    placeholder="Brief description about your store and products"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 sm:py-3 text-sm sm:text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none transition-colors"
                    required
                  />
                  <p className="mt-1 text-xs text-gray-500">Maximum 200 characters recommended</p>
                </div>

                {/* Logo Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Store Logo <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="logo-upload"
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 sm:py-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                    >
                      <Upload size={16} className="text-gray-500 flex-shrink-0" />
                      <span className="text-sm sm:text-base text-gray-600 truncate">
                        {form.logo_image ? form.logo_image.name : "Upload logo image"}
                      </span>
                      <input
                        type="file"
                        id="logo-upload"
                        name="logo_image"
                        accept="image/*"
                        disabled={loading}
                        onChange={handleFileChange}
                        className="hidden"
                        required
                      />
                    </label>
                    {form.logo_image && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, logo_image: null })}
                        className="p-2 sm:p-2.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
                        title="Remove logo"
                      >
                        <X size={18} />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Recommended: Square image, 400x400px minimum</p>
                </div>

                {/* Banner Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Store Banner <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="banner-upload"
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 sm:py-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                    >
                      <Upload size={16} className="text-gray-500 flex-shrink-0" />
                      <span className="text-sm sm:text-base text-gray-600 truncate">
                        {form.banner_image ? form.banner_image.name : "Upload banner image"}
                      </span>
                      <input
                        type="file"
                        id="banner-upload"
                        name="banner_image"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                        disabled={loading}
                        required
                      />
                    </label>
                    {form.banner_image && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, banner_image: null })}
                        className="p-2 sm:p-2.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
                        title="Remove banner"
                      >
                        <X size={18} />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Recommended: Wide image, 1200x400px minimum</p>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full rounded-lg py-2.5 sm:py-3 text-white text-sm sm:text-base font-medium transition-all ${loading
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800"
                }`}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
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
                  Creating account...
                </span>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          {/* Login Link */}
          <p className="mt-6 text-sm text-center text-gray-600">
            Already have an account?{" "}
            <Link
              to="/login"
              className={`font-medium text-indigo-600 hover:text-indigo-700 transition-colors ${loading ? 'pointer-events-none opacity-50' : ''}`}            >
              Sign in
            </Link>
          </p>
        </div>
      </div>

      {/* Right Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-900 via-indigo-800 to-indigo-900 items-center justify-center p-12">
        <div className="text-center max-w-md">
          {/* Logo */}
          <div className="flex items-center justify-center w-20 h-20 mx-auto mb-6 bg-white/10 backdrop-blur-sm rounded-2xl shadow-xl">
            <span className="text-3xl font-bold text-white">MIH</span>
          </div>

          {/* Text */}
          <h2 className="text-4xl font-bold text-white mb-4">Made in India Hub</h2>
          <p className="text-lg text-indigo-200 mb-8">Empowering Indian Businesses</p>

          {/* Features */}
          <div className="space-y-4 text-left">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-white/20 flex items-center justify-center mt-0.5">
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <p className="text-white font-medium">Connect with Local Vendors</p>
                <p className="text-indigo-200 text-sm">Discover quality Indian products</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-white/20 flex items-center justify-center mt-0.5">
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <p className="text-white font-medium">Secure Transactions</p>
                <p className="text-indigo-200 text-sm">Safe and reliable platform</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-white/20 flex items-center justify-center mt-0.5">
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <p className="text-white font-medium">Support Local Economy</p>
                <p className="text-indigo-200 text-sm">Contribute to Make in India</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUp;