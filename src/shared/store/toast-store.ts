import { create } from "zustand";

interface ToastStore {
  toast: { id: number; message: string } | null;
  show: (message: string) => void;
  dismiss: () => void;
}

export const useToastStore = create<ToastStore>()((set, get) => ({
  toast: null,
  show: (message) => set({ toast: { id: (get().toast?.id ?? 0) + 1, message } }),
  dismiss: () => set({ toast: null }),
}));
