"use client";
// Holds the signed-in user. The JWT lives in localStorage and is sent as a Bearer token by the api client.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, tokenStore, UNAUTHORIZED_EVENT } from "@/lib/api-client";

export interface User {
  id: string;
  name: string;
  email: string;
}
type Status = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  user: User | null;
  status: Status;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>("loading");

  // Restore the session from the stored token on first load.
  useEffect(() => {
    if (!tokenStore.get()) {
      setStatus("unauthenticated");
      return;
    }
    api<{ user: User }>("/api/auth/me")
      .then((data) => {
        setUser(data.user);
        setStatus("authenticated");
      })
      .catch(() => {
        tokenStore.clear();
        setStatus("unauthenticated");
      });
  }, []);

  // Any 401 from the API (expired token) signs the user out.
  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      setStatus("unauthenticated");
      queryClient.clear();
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [queryClient]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await api<{ token: string; user: User }>("/api/auth/login", {
      method: "POST",
      body: { email, password },
      auth: false,
    });
    tokenStore.set(data.token);
    setUser(data.user);
    setStatus("authenticated");
  }, []);

  // The API's register endpoint only creates the account, so sign the new user in right after.
  const register = useCallback(
    async (name: string, email: string, password: string) => {
      await api("/api/auth/register", { method: "POST", body: { name, email, password }, auth: false });
      await login(email, password);
    },
    [login]
  );

  const logout = useCallback(() => {
    api("/api/auth/logout", { method: "POST" }).catch(() => undefined); // stateless JWT: the client simply discards it
    tokenStore.clear();
    setUser(null);
    setStatus("unauthenticated");
    queryClient.clear();
  }, [queryClient]);

  const value = useMemo(() => ({ user, status, login, register, logout }), [user, status, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
