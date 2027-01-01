import { create } from "zustand";

type UiState = {
  activeDrawer: string | null;
  openDrawer: (drawer: string) => void;
  closeDrawer: () => void;
};

export const useUiStore = create<UiState>((set) => ({
  activeDrawer: null,
  openDrawer: (drawer) => set({ activeDrawer: drawer }),
  closeDrawer: () => set({ activeDrawer: null }),
}));
