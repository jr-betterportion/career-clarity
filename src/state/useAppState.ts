// The only React in the state layer: one app-wide store bound to localStorage, read with useSyncExternalStore.
import { useSyncExternalStore } from 'react';
import { createStore, type Store, type StorageLike, type StoreSnapshot } from './store';

function browserStorage(): StorageLike | null {
  try {
    return window.localStorage; // can throw when storage is blocked
  } catch {
    return null;
  }
}

let appStore: Store | undefined;

/** The app-wide store. Created on first use and wired to cross-tab `storage` events. */
export function getAppStore(): Store {
  if (!appStore) {
    const store = createStore({ storage: browserStorage() });
    window.addEventListener('storage', (event) => {
      // Only changes to this origin's localStorage matter.
      if (event.storageArea === browserStorage()) store.handleStorageEvent({ key: event.key, newValue: event.newValue });
    });
    appStore = store;
  }
  return appStore;
}

/**
 * `const { state, status, dispatch, store } = useAppState()`.
 * `dispatch(action, payload)` takes any action from `src/state/actions` and returns `{ ok, error?, removed? }`.
 */
export function useAppState(): StoreSnapshot & { dispatch: Store['dispatch']; store: Store } {
  const store = getAppStore();
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return { ...snapshot, dispatch: store.dispatch, store };
}
