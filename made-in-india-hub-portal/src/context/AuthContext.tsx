import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Store, User, UserRole } from "../types/auth.types";
import { signupApi, loginApi } from "../api/auth.api";
import type { LoginPayload, SignupPayload } from "../api/auth.api";
// import api from "../api/axios";

interface AuthContextType {
  user: User | null;
  token: string | null;
  activeRole: UserRole | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  stores: Store[];
  storesWithProducts: any[];
  login: (payload: LoginPayload) => Promise<{ user: User; token: string }>;
  signup: (payload: SignupPayload) => Promise<any>;
  loadStoresNow: () => Promise<void>;
  logout: () => void;
  setActiveRole: (role: UserRole) => void;
  updateUser: (updatedFields: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const decodeToken = (token: string): any | null => {
  try {
    return JSON.parse(atob(token.split(".")[1]));
  } catch {
    return null;
  }
};

const normaliseStores = (raw: any): Store[] => {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  return raw
    .map((s: any) => ({
      id: Number(s.id),
      storeName: s.storeName || s.name || s.store_name || s.title || "",
    }))
    .filter((s) => s.id && s.storeName);
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [activeRole, setActiveRoleState] = useState<UserRole | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [stores, setStores] = useState<Store[]>([]);
  const [storesWithProducts, setStoresWithProducts] = useState<any[]>([]);

  // Prevents /profile from firing more than once per app session
  const profileFetched = useRef(false);

  /* ── Restore session ─────────────────────────────────────────────────── */
  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    const loginTime = localStorage.getItem("loginTime");

    if (!storedToken || !loginTime) { logout(); setAuthLoading(false); return; }
    if (Date.now() - Number(loginTime) > 12 * 60 * 60 * 1000) { logout(); setAuthLoading(false); return; }

    const decoded = decodeToken(storedToken);
    if (!decoded || decoded.exp * 1000 < Date.now()) { logout(); setAuthLoading(false); return; }

    const storedUser = localStorage.getItem("user");
    const storedStores = localStorage.getItem("stores");
    const storedStoresWithProducts = localStorage.getItem("storesWithProducts");
    const storedRole = localStorage.getItem("activeRole");

    if (storedUser) { try { setUser(JSON.parse(storedUser)); } catch { /**/ } }
    if (storedStores) { try { const s = normaliseStores(JSON.parse(storedStores)); if (s.length) setStores(s); } catch { /**/ } }
    if (storedStoresWithProducts) { try { const s = JSON.parse(storedStoresWithProducts); if (Array.isArray(s) && s.length) setStoresWithProducts(s); } catch { /**/ } }
    if (storedRole) setActiveRoleState(storedRole as UserRole);

    setToken(storedToken);
    setAuthLoading(false);
  }, []);

  /* ── Load profile once per session — never fires again on re-renders ─── */
  // useEffect(() => {

  //   if (!token) return;

  //   // Only load profile if user is logged in and visiting protected pages
  //   if (!localStorage.getItem("user")) return;

  //   if (profileFetched.current) return;

  //   profileFetched.current = true;
  //   loadProfile();
  // }, [token]);

  // const loadProfile = async () => {
  //   try {
  //     const { data } = await api.get("/profile");  // no cache-busting params

  //     const userData = data?.userData || data?.user || data?.data || data;
  //     const rawStores = userData?.stores || data?.stores || [];
  //     const normStores = normaliseStores(rawStores);

  //     const roleMap: Record<string, UserRole> = {
  //       admin: "ADMIN", vendor: "VENDOR", user: "CUSTOMER",
  //     };

  //     const formattedUser: User = {
  //       id: userData?.id,
  //       fname: userData?.firstName || userData?.fname,
  //       lname: userData?.lastName || userData?.lname,
  //       username: userData?.userName || userData?.username,
  //       email: userData?.email,
  //       phone: userData?.phoneNumber || userData?.phone || "",
  //       roles: (userData?.roles ?? [])
  //         .map((r: string) => roleMap[r?.toLowerCase?.()])
  //         .filter(Boolean),
  //       stores: normStores,
  //     };

  //     setUser(formattedUser);
  //     setStores(normStores);
  //     setStoresWithProducts(rawStores);
  //     localStorage.setItem("user", JSON.stringify(formattedUser));
  //     localStorage.setItem("stores", JSON.stringify(normStores));
  //     localStorage.setItem("storesWithProducts", JSON.stringify(rawStores));

  //   } catch (err) {
  //     console.error("[AuthContext] loadProfile error:", err);
  //   }
  // };

  /* ── Login ───────────────────────────────────────────────────────────── */
  const login = async (payload: LoginPayload) => {
    const res = await loginApi(payload);

    localStorage.setItem("token", res.token);
    localStorage.setItem("loginTime", Date.now().toString());
    setToken(res.token);

    const decoded = decodeToken(res.token);
    if (!decoded || !Array.isArray(decoded.roles)) throw new Error("Invalid token");

    const roleMap: Record<string, UserRole> = {
      admin: "ADMIN", vendor: "VENDOR", user: "CUSTOMER",
    };

    const roles = decoded.roles
      .map((r: string) => roleMap[r.toLowerCase()])
      .filter(Boolean) as UserRole[];

    const userData: User = {
      id: decoded.userId, fname: decoded.firstName,
      lname: decoded.lastName, username: decoded.userName,
      email: decoded.email, phone: "", roles,
    };

    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));

    if (roles.includes("VENDOR")) {
      setActiveRoleState("VENDOR");
      localStorage.setItem("activeRole", "VENDOR");
    } else if (roles.length === 1) {
      setActiveRoleState(roles[0]);
      localStorage.setItem("activeRole", roles[0]);
    }

    return { user: userData, token: res.token };
  };

  /* ── Misc ────────────────────────────────────────────────────────────── */
  const signup = async (payload: SignupPayload) => signupApi(payload);

  const loadStoresNow = async () => {
    if ((stores.length > 0 || storesWithProducts.length > 0) || !user?.id) return;
    try {
      const { getUserByIdApi } = await import("../api/users.api");
      const resp = await getUserByIdApi(Number(user.id));
      const storesArr = resp.data?.userData?.stores;
      if (Array.isArray(storesArr) && storesArr.length > 0) {
        const normStores = normaliseStores(storesArr);
        setStores(normStores);
        setStoresWithProducts(storesArr);
        localStorage.setItem("stores", JSON.stringify(normStores));
        localStorage.setItem("storesWithProducts", JSON.stringify(storesArr));
      }
    } catch (err) {
      console.error("[AuthContext] Failed to load stores on-demand", err);
    }
  };

  const setActiveRole = (role: UserRole) => {
    localStorage.setItem("activeRole", role);
    setActiveRoleState(role);
  };

  const updateUser = (updatedFields: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...updatedFields };
      localStorage.setItem("user", JSON.stringify(next));
      return next;
    });
  };

  const logout = () => {
    ["token", "user", "activeRole", "loginTime", "stores", "storesWithProducts"].forEach(k => localStorage.removeItem(k));
    setUser(null); setToken(null); setActiveRoleState(null); setStores([]); setStoresWithProducts([]);
    profileFetched.current = false;  // allow fresh fetch on next login
  };

  return (
    <AuthContext.Provider value={{
      user, token, activeRole, isAuthenticated: !!token,
      authLoading, stores, storesWithProducts, login, signup, loadStoresNow, logout, setActiveRole, updateUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};