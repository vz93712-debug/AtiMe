import { create } from "zustand";

interface SyncState {
  autoSync: boolean;
  wifiOnly: boolean;
  lastSyncTime: Date | null;
  setAutoSync: (val: boolean) => void;
  setWifiOnly: (val: boolean) => void;
  setLastSyncTime: (date: Date) => void;
}

export const useSyncStore = create<SyncState>((set) => ({
  autoSync: true,
  wifiOnly: false,
  lastSyncTime: null,
  setAutoSync: (val) => set({ autoSync: val }),
  setWifiOnly: (val) => set({ wifiOnly: val }),
  setLastSyncTime: (date) => set({ lastSyncTime: date }),
}));
