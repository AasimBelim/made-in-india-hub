import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import type { UserRole } from "../../types/auth.types";

const SelectRole = () => {
  const { user, authLoading, setActiveRole } = useAuth();
  const navigate = useNavigate();



  if (authLoading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return null; // or redirect if you want
  }


  const handleSelect = (role: UserRole) => {
    setActiveRole(role);

    switch (role) {
      case "ADMIN":
        navigate("/admin");
        break;
      case "VENDOR":
        navigate("/vendor/dashboard");
        break;
      case "CUSTOMER":
        navigate("/customer");
        break;
    }
  };

  const roleLabels: { [key in UserRole]: string } = {
    "ADMIN": "Admin",
    "VENDOR": "Vendor",
    "CUSTOMER": "Customer",
  };


  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-sm">
        <h1 className="mb-2 text-2xl font-semibold text-gray-900 text-center">
          Select Your Role
        </h1>
        <p className="mb-8 text-center text-sm text-gray-500">
          Choose how you want to continue
        </p>

        <div className="space-y-4">
          {user.roles.map((role) => (
            <button
              key={role}
              onClick={() => handleSelect(role)}
              className="w-full rounded-lg border border-gray-200 px-5 py-4 text-left transition hover:border-blue-500 hover:bg-blue-50"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-900">
                  Continue as {roleLabels[role]}
                </span>
                <span className="text-xs text-gray-400">
                  →
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SelectRole;
