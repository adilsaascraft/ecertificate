
"use client";

import { useCallback, useEffect } from "react";

import {
  getAccessToken,
} from "@/services/api";

import { authService } from "@/services/auth.service";
import { useDelegateAuthStore } from "@/stores/delegate-auth.store";

// =========================================================
// DELEGATE AUTH HOOK
// =========================================================

export function useDelegateAuth() {
  const delegate = useDelegateAuthStore((state) => state.delegate);
  const token = useDelegateAuthStore((state) => state.token);
  const isAuthenticated = useDelegateAuthStore(
    (state) => state.isAuthenticated
  );
  const isLoading = useDelegateAuthStore((state) => state.isLoading);

  const setAuth = useDelegateAuthStore((state) => state.setAuth);
  const setLoading = useDelegateAuthStore((state) => state.setLoading);
  const logout = useDelegateAuthStore((state) => state.logout);

  // =======================================================
  // INITIALIZE AUTHENTICATION
  // =======================================================

  const initializeAuth = useCallback(async () => {
    const accessToken = getAccessToken();

    if (!accessToken) {
      logout();
      return;
    }

    setLoading(true);

    try {
      const currentDelegate = await authService.getCurrentDelegate();

      setAuth(accessToken, currentDelegate);
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [setAuth, setLoading, logout]);

  // =======================================================
  // INITIALIZE ON MOUNT
  // =======================================================

  useEffect(() => {
    void initializeAuth();
  }, [initializeAuth]);

  // =======================================================
  // RETURN AUTH STATE AND ACTIONS
  // =======================================================

  return {
    delegate,
    token,
    isAuthenticated,
    isLoading,
    initializeAuth,
    logout,
  };
}
