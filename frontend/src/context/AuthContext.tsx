import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { loginRequest, registerRequest } from "../api/auth";
import type { User } from "../types/api";

interface AuthValue {
  user: User | null;
  token: string | null;
  isAdmin: boolean;
  login(email: string, password: string): Promise<void>;
  register(name: string, email: string, password: string): Promise<void>;
  logout(): void;
}
const AuthContext = createContext<AuthValue | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(() =>
    localStorage.getItem("ticket_token"),
  );
  const [user, setUser] = useState<User | null>(() => {
    const value = localStorage.getItem("ticket_user");
    return value ? (JSON.parse(value) as User) : null;
  });
  const save = (result: { token: string; user: User }) => {
    localStorage.setItem("ticket_token", result.token);
    localStorage.setItem("ticket_user", JSON.stringify(result.user));
    setToken(result.token);
    setUser(result.user);
  };
  const value = useMemo<AuthValue>(
    () => ({
      user,
      token,
      isAdmin: user?.role === "ADMIN",
      login: async (email, password) =>
        save(await loginRequest(email, password)),
      register: async (name, email, password) =>
        save(await registerRequest(name, email, password)),
      logout: () => {
        localStorage.removeItem("ticket_token");
        localStorage.removeItem("ticket_user");
        setToken(null);
        setUser(null);
      },
    }),
    [user, token],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
