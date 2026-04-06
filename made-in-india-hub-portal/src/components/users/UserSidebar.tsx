import { useState } from "react";
import { Offcanvas } from "reactstrap";
import { toast } from "react-toastify";
import { addUserApi } from "../../api/users.api";

const UserSidebar = ({ isOpen, onClose, onSuccess }: any) => {
  const [form, setForm] = useState({
    user_name: "",
    email: "",
    password: "",
    phone_number: "",
  });
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    try {
      setLoading(true);
      await addUserApi(form);
      toast.success("User added");
      onClose();
      onSuccess();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Offcanvas isOpen={isOpen} toggle={onClose} direction="end" className="w-[420px]">
      <div className="flex h-full flex-col">
        {/* Header */}
        <div className="border-b px-6 py-4">
          <h2 className="text-lg font-semibold">Add New User</h2>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 px-6 py-4">
          {["Username", "Email", "Password", "Phone"].map((label, i) => (
            <input
              key={label}
              type={label === "Password" ? "password" : "text"}
              placeholder={label}
              className="w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
              onChange={(e) =>
                setForm({ ...form, [Object.keys(form)[i]]: e.target.value })
              }
            />
          ))}
        </div>

        {/* Footer */}
        <div className="border-t px-6 py-4">
          <button
            onClick={submit}
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            {loading ? "Saving..." : "Save User"}
          </button>
        </div>
      </div>
    </Offcanvas>
  );
};

export default UserSidebar;
