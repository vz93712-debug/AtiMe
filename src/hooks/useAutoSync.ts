import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { syncData } from '../database/sync';
import { useAuthStore } from '../store/authStore';
import { useSyncStore } from '../store/syncStore';

export function useAutoSync() {
  const appState = useRef(AppState.currentState);
  const token = useAuthStore((state) => state.token);
  const { autoSync, setLastSyncTime } = useSyncStore();

  useEffect(() => {
    if (!token || !autoSync) return;

    const performSync = async () => {
      try {
        const success = await syncData();
        if (success) {
          setLastSyncTime(new Date());
        }
      } catch (e) {
        console.error(e);
      }
    };

    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (appState.current?.match(/inactive|background/) && nextAppState === "active") {
        performSync();
      }
      appState.current = nextAppState;
    });

    const interval = setInterval(() => {
      if (appState.current === "active") {
        performSync();
      }
    }, 60000);

    performSync();

    return () => {
      subscription.remove();
      clearInterval(interval);
    };
  }, [token, autoSync, setLastSyncTime]);
}
