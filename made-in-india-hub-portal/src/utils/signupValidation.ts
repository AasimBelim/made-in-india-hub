type SignupForm = {
  user_name: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  password: string;

  // Vendor-only (optional for user)
  store_name?: string;
  store_description?: string;
  logo_image?: File | null;
  banner_image?: File | null;
};

export const validateSignup = (form: SignupForm,
  role: "user" | "vendor"): string | null => {
  if (!form.user_name.trim()) return "Username is required";
  if (!form.first_name.trim()) return "First name is required";
  if (!form.last_name.trim()) return "Last name is required";
  if (!form.email.trim()) return "Email is required";
  if (!form.phone.trim()) return "Phone number is required";
  if (!form.password.trim()) return "Password is required";

  // Email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(form.email)) {
    return "Please enter a valid email address";
  }

  // Phone validation (10 digits)
  const phoneRegex = /^[0-9]{10}$/;
  if (!phoneRegex.test(form.phone)) {
    return "Phone number must be 10 digits";
  }

  // Password length
  if (form.password.length < 6) {
    return "Password must be at least 6 characters";
  }

  if (role === "vendor") {
    if (!form.store_name?.trim()) {
      return "Store name is required";
    }

    if (!form.store_description?.trim()) {
      return "Store description is required";
    }

    if (!form.logo_image) {
      return "Store logo is required";
    }

    if (!form.banner_image) {
      return "Store banner is required";
    }
  }


  return null;      // valid
};
