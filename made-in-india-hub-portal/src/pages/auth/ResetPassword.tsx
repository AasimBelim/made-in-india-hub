import { useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff, Lock, CheckCircle2 } from "lucide-react";
import { toastSuccess, toastError } from "../../utils/toast";
import api from "../../api/axios";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token");

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 6) {
      toastError("Password must be at least 6 characters");
      return;
    }

    if (password !== confirm) {
      toastError("Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      await api.post("/auth/forgot-password", {
        token,
        password,
      });

      toastSuccess("Password reset successful");
      navigate("/login");
    } catch {
      toastError("Reset link is invalid or expired");
    } finally {
      setLoading(false);
    }
  };

  // Invalid token UI
  if (!token) {
    return (
      <div className="relative flex min-h-screen bg-gray-50">
        <div className="flex flex-col w-full lg:w-1/2 bg-white">
          <div className="flex-1 flex flex-col justify-center px-6 py-8 sm:px-12 lg:px-16 xl:px-20">
            <div className="text-center">
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-100 mb-4">
                <Lock size={32} className="text-red-600" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
                Invalid Reset Link
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mb-6">
                This password reset link is invalid or has expired.
              </p>
              <Link
                to="/forgot-password"
                className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
              >
                Request New Link
              </Link>
            </div>
          </div>
          <div className="px-6 py-6 sm:px-12 lg:px-16 xl:px-20 border-t border-gray-200">
            <p className="text-xs text-center text-gray-500">
              © {new Date().getFullYear()} Made in India Hub. All rights reserved.
            </p>
          </div>
        </div>
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-800" />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen bg-gray-50">
      {/* Left Side - Form */}
      <div className="flex flex-col w-full lg:w-1/2 bg-white">
        <div className="flex-1 flex flex-col justify-center px-6 py-8 sm:px-12 lg:px-16 xl:px-20">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
              Reset Your Password
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              Enter your new password below
            </p>
          </div>

          {/* Form */}
          <form onSubmit={submit} className="space-y-5">
            {/* New Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                New Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter new password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 pr-10 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-gray-500">
                Must be at least 6 characters
              </p>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Confirm Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  placeholder="Confirm new password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 pr-10 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {password && confirm && (
                <p className={`mt-1.5 text-xs ${password === confirm ? 'text-green-600' : 'text-red-600'}`}>
                  {password === confirm ? '✓ Passwords match' : '✗ Passwords do not match'}
                </p>
              )}
            </div>

            {/* Password Requirements */}
            <div className="rounded-lg bg-gray-50 p-4">
              <p className="text-xs font-medium text-gray-700 mb-2">
                Password Requirements:
              </p>
              <ul className="space-y-1 text-xs text-gray-600">
                <li className={`flex items-center gap-2 ${password.length >= 6 ? 'text-green-600' : ''}`}>
                  <span className={`flex h-4 w-4 items-center justify-center rounded-full ${password.length >= 6 ? 'bg-green-100' : 'bg-gray-200'}`}>
                    {password.length >= 6 && <CheckCircle2 size={12} className="text-green-600" />}
                  </span>
                  At least 6 characters
                </li>
                <li className={`flex items-center gap-2 ${password === confirm && password.length > 0 ? 'text-green-600' : ''}`}>
                  <span className={`flex h-4 w-4 items-center justify-center rounded-full ${password === confirm && password.length > 0 ? 'bg-green-100' : 'bg-gray-200'}`}>
                    {password === confirm && password.length > 0 && <CheckCircle2 size={12} className="text-green-600" />}
                  </span>
                  Passwords match
                </li>
              </ul>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || password.length < 6 || password !== confirm}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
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
                  Updating Password...
                </span>
              ) : (
                "Reset Password"
              )}
            </button>

            {/* Back to Login */}
            <div className="text-center">
              <Link
                to="/login"
                className="text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
              >
                Back to Sign In
              </Link>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="px-6 py-6 sm:px-12 lg:px-16 xl:px-20 border-t border-gray-200">
          <p className="text-xs text-center text-gray-500">
            © {new Date().getFullYear()} Made in India Hub. All rights reserved.
          </p>
        </div>
      </div>

      {/* Right Side - Features/Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-800 p-12 items-center justify-center">
        <div className="max-w-md text-white">
          {/* Icon */}
          <div className="mb-8 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm">
            <Lock size={32} className="text-white" />
          </div>

          {/* Title */}
          <h2 className="text-3xl font-bold mb-4">
            Secure Password Reset
          </h2>

          {/* Description */}
          <p className="text-indigo-100 mb-8 leading-relaxed">
            You're just one step away from securing your account with a new password.
          </p>

          {/* Features */}
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 mt-0.5">
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold mb-1">Strong Encryption</h3>
                <p className="text-sm text-indigo-100">
                  Your password is encrypted and securely stored
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 mt-0.5">
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold mb-1">One-Time Link</h3>
                <p className="text-sm text-indigo-100">
                  This reset link can only be used once
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 mt-0.5">
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold mb-1">Instant Access</h3>
                <p className="text-sm text-indigo-100">
                  Sign in immediately after resetting your password
                </p>
              </div>
            </div>
          </div>

          {/* Decorative Element */}
          <div className="mt-12 pt-8 border-t border-white/10">
            <p className="text-sm text-indigo-200">
              "Your account security is our top priority."
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}