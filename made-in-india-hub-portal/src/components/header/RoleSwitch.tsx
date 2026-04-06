import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { toastInfo } from "../../utils/toast";

const RoleSwitch = () => {
  const { user, activeRole, setActiveRole } = useAuth();
  const navigate = useNavigate();

  if (!user || user.roles.length < 2) return null;

  const handleChange = (role: string) => {
    setActiveRole(role as any);
    toastInfo(`Switched to ${role} role`);

    if (role === "ADMIN") navigate("/admin");
    if (role === "VENDOR") navigate("/vendor/dashboard");
    if (role === "CUSTOMER") navigate("/customer");
  };


  return (
    <select
      className="border rounded px-2 py-1 text-sm"
      value={activeRole ?? ""}
      onChange={(e) => handleChange(e.target.value)}
    >
      {user.roles.map((role) => (
        <option key={role} value={role}>
          {role}
        </option>
      ))}
    </select>

  );
};

export default RoleSwitch;
