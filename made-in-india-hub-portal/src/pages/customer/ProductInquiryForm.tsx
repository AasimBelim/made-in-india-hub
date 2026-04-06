import { useState } from "react";
import { MessageSquare, Send, CheckCircle, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "react-toastify";
import { createProductInquiryApi } from "../../api/customer.api";
import { useAuth } from "../../context/AuthContext";

type Props = {
  productId: number;
  storeId: number;
};

type FormData = {
  message: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
};

const ProductInquiryForm = ({ productId, storeId }: Props) => {
  const { user } = useAuth();
  const isAuthenticated = !!user;

  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<FormData>({
    message: "",
    guestName: "",
    guestEmail: "",
    guestPhone: "",
  });
  const [errors, setErrors] = useState<Partial<FormData>>({});

  const validate = (): boolean => {
    const newErrors: Partial<FormData> = {};
    if (!form.message.trim()) newErrors.message = "Message is required";
    if (!isAuthenticated) {
      if (!form.guestName.trim()) newErrors.guestName = "Name is required";
      if (!form.guestEmail.trim()) newErrors.guestEmail = "Email is required";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.guestEmail))
        newErrors.guestEmail = "Enter a valid email";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormData]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await createProductInquiryApi({
        productId,
        storeId,
        userId: user?.id ? Number(user.id) : null,
        message: form.message.trim(),
        ...(!isAuthenticated && {
          guestName: form.guestName.trim(),
          guestEmail: form.guestEmail.trim(),
          guestPhone: form.guestPhone.trim() || undefined,
        }),
      });
      setSubmitted(true);
      toast.success("Inquiry submitted successfully!");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to submit inquiry");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSubmitted(false);
    setForm({ message: "", guestName: "", guestEmail: "", guestPhone: "" });
    setErrors({});
  };

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      {/* Toggle Header */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 bg-white hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
            <MessageSquare size={16} className="text-green-600" />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-gray-900">Have a question?</p>
            <p className="text-xs text-gray-500">Ask the seller directly</p>
          </div>
        </div>
        {open ? (
          <ChevronUp size={18} className="text-gray-400" />
        ) : (
          <ChevronDown size={18} className="text-gray-400" />
        )}
      </button>

      {/* Form Body */}
      {open && (
        <div className="px-5 pb-5 pt-2 bg-gray-50 border-t border-gray-100">
          {submitted ? (
            <div className="flex flex-col items-center py-6 text-center gap-3">
              <CheckCircle size={40} className="text-green-500" />
              <p className="font-semibold text-gray-800">Inquiry Sent!</p>
              <p className="text-sm text-gray-500">
                The seller will get back to you soon.
              </p>
              <button
                onClick={handleReset}
                className="mt-2 text-sm text-green-600 hover:underline"
              >
                Send another inquiry
              </button>
            </div>
          ) : (
            <div className="space-y-3 mt-2">
              {/* Guest fields — only shown if not logged in */}
              {!isAuthenticated && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Your Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        name="guestName"
                        value={form.guestName}
                        onChange={handleChange}
                        placeholder="John Doe"
                        className={`w-full px-3 py-2 text-sm border rounded-lg outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 bg-white ${
                          errors.guestName ? "border-red-400" : "border-gray-300"
                        }`}
                      />
                      {errors.guestName && (
                        <p className="text-xs text-red-500 mt-0.5">{errors.guestName}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Email <span className="text-red-500">*</span>
                      </label>
                      <input
                        name="guestEmail"
                        type="email"
                        value={form.guestEmail}
                        onChange={handleChange}
                        placeholder="john@example.com"
                        className={`w-full px-3 py-2 text-sm border rounded-lg outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 bg-white ${
                          errors.guestEmail ? "border-red-400" : "border-gray-300"
                        }`}
                      />
                      {errors.guestEmail && (
                        <p className="text-xs text-red-500 mt-0.5">{errors.guestEmail}</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Phone{" "}
                      <span className="text-gray-400 font-normal">(optional)</span>
                    </label>
                    <input
                      name="guestPhone"
                      value={form.guestPhone}
                      onChange={handleChange}
                      placeholder="+91 98765 43210"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 bg-white"
                    />
                  </div>
                </>
              )}

              {/* Authenticated user info pill */}
              {isAuthenticated && (
                <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-lg">
                  <div className="h-6 w-6 rounded-full bg-green-200 flex items-center justify-center text-xs font-bold text-green-700">
                    {user?.fname?.[0]?.toUpperCase()}
                  </div>
                  <span className="text-xs text-green-700 font-medium">
                    Sending as {user?.fname} {user?.lname}
                  </span>
                </div>
              )}

              {/* Message */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Message <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Ask about availability, customization, bulk orders..."
                  className={`w-full px-3 py-2 text-sm border rounded-lg outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 resize-none bg-white ${
                    errors.message ? "border-red-400" : "border-gray-300"
                  }`}
                />
                {errors.message && (
                  <p className="text-xs text-red-500 mt-0.5">{errors.message}</p>
                )}
                <p className="text-xs text-gray-400 mt-1 text-right">
                  {form.message.length}/500
                </p>
              </div>

              <button
                onClick={handleSubmit}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="inline-block h-4 w-4 border-2 border-white border-r-transparent rounded-full animate-spin" />
                ) : (
                  <Send size={15} />
                )}
                {loading ? "Sending..." : "Send Inquiry"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductInquiryForm;