
import { create } from "zustand";

import { authService } from "@/services/auth.service";
import type {
  DelegateAuthStore,
  DelegateProfile,
} from "@/types/auth.types";

export const useDelegateAuthStore = create<DelegateAuthStore>((set) => ({
  // =======================================================
  // STATE
  // =======================================================

  delegate: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,

  // =======================================================
  // SET AUTHENTICATION
  // =======================================================

  setAuth: (token, delegate) => {
    set({
      token,
      delegate,
      isAuthenticated: true,
      isLoading: false,
    });
  },

  // =======================================================
  // UPDATE DELEGATE PROFILE
  // =======================================================

  setDelegate: (delegate: DelegateProfile) => {
    set({ delegate });
  },

  // =======================================================
  // LOADING STATE
  // =======================================================

  setLoading: (isLoading) => {
    set({ isLoading });
  },

  // =======================================================
  // LOGOUT
  // =======================================================

  logout: () => {
    authService.logout();

    set({
      delegate: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },
}));
