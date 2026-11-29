// The store: holds the state in memory, persists it under `careerClarity:state:v1`, and implements the storage
// contract of PRODUCT_RULES section 8. No React here; storage, clock and id source are injectable.
import { catalog, type ContentIndex } from '../content';
import type { Action, ActionResult } from './actions';
import { emptyState, OWNED_KEYS, RECOVERY_KEY, STATE_KEY, type AppState } from './schema';
import { exportJson, findUnavailableReferences, parseStateDocument, summarizeState, type ParseErrorCode, type StateSummary, type UnavailableReferences } from './serialize';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StoreStatus {
  /**
   * `persistent`: changes are saved on this browser.
   * `memory_only`: storage is unavailable or full; the state lives in this tab only. Say so and offer export.
   * `paused`: another tab changed or deleted the saved data; nothing is written until `resolveExternal`.
   * `recovery`: the saved value could not be read; it is preserved untouched until the person decides.
   */
  mode: 'persistent' | 'memory_only' | 'paused' | 'recovery';
  memoryOnlyReason: 'unavailable' | 'quota' | null;
  recovery: { reason: 'corrupt' | 'unsupported_version'; message: string; raw: string } | null;
  external: { kind: 'newer_revision'; revision: number | null; updatedAt: string | null } | { kind: 'deleted' } | null;
  /** When this tab last wrote successfully. */
  lastSavedAt: string | null;
}

export interface StoreSnapshot {
  state: AppState;
  status: StoreStatus;
}

export type ImportPreview =
  | { ok: false; code: ParseErrorCode; message: string }
  | {
      ok: true;
      /** What is on this browser now. */
      current: StateSummary;
      /** What the file holds. */
      incoming: StateSummary;
      incomingContentVersion: string;
      /** Ids in the file that this version's content no longer has. They are kept as historical records. */
      unavailable: UnavailableReferences;
      /** Pass the whole preview to `applyImport` once the person confirms the replacement. */
      state: AppState;
    };

export interface StoreOptions {
  /** `null` or omitted means no storage at all (memory only). */
  storage?: StorageLike | null;
  now?: () => string;
  newId?: () => string;
  index?: ContentIndex;
}

export interface Store {
  getSnapshot(): StoreSnapshot;
  subscribe(listener: () => void): () => void;
  /** Runs a pure action from `./actions`. Commits and saves only if the state changed. */
  dispatch<P, R>(action: Action<P, R>, payload: P): Omit<ActionResult<R>, 'state'>;
  /** Wire this to the window `storage` event. Detects a newer revision or a deletion from another tab. */
  handleStorageEvent(event: { key: string | null; newValue: string | null }): void;
  /** `load`: take what the other tab saved (or its deletion). `keep`: keep this tab's version and save it over. */
  resolveExternal(choice: 'load' | 'keep'): void;
  /** The full JSON backup of the current state. */
  exportJson(): string;
  /** Validates import text and describes it. Changes nothing. */
  previewImport(text: string): ImportPreview;
  /** Replaces the state with a previewed import, after the person confirmed. Cancel is simply not calling this. */
  applyImport(preview: Extract<ImportPreview, { ok: true }>): { ok: boolean; message?: string };
  /** The unreadable stored value, for "Download the raw data" on the recovery screen. */
  exportRecoveryRaw(): string | null;
  /** Removes this app's keys (and only those) and starts empty. Also the confirmed reset out of recovery. */
  deleteEverything(): void;
}

const defaultId = () => globalThis.crypto?.randomUUID?.() ?? `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function createStore(options: StoreOptions = {}): Store {
  const storage = options.storage ?? null;
  const now = options.now ?? (() => new Date().toISOString());
  const newId = options.newId ?? defaultId;
  const index = options.index ?? catalog;
  const contentVersion = index.content.contentVersion;
  const listeners = new Set<() => void>();

  let state: AppState = emptyState(contentVersion, now());
  const status: StoreStatus = { mode: storage ? 'persistent' : 'memory_only', memoryOnlyReason: storage ? null : 'unavailable', recovery: null, external: null, lastSavedAt: null };
  /** The raw value this tab last read or wrote. Anything else found in storage was put there by another tab. */
  let knownRaw: string | null = null;
  let snapshot: StoreSnapshot = { state, status: { ...status } };

  const publish = () => {
    snapshot = { state, status: { ...status } };
    for (const listener of listeners) listener();
  };
  const memoryOnly = (reason: 'unavailable' | 'quota') => {
    status.mode = 'memory_only';
    status.memoryOnlyReason = reason;
  };
  const read = (): { ok: true; raw: string | null } | { ok: false } => {
    try {
      return { ok: true, raw: storage!.getItem(STATE_KEY) };
    } catch {
      return { ok: false };
    }
  };

  function adopt(raw: string | null) {
    knownRaw = raw;
    status.recovery = null;
    status.external = null;
    status.mode = 'persistent';
    status.memoryOnlyReason = null;
    if (raw === null) {
      state = emptyState(contentVersion, now());
      return;
    }
    const parsed = parseStateDocument(raw);
    if (parsed.ok) {
      state = parsed.state;
      return;
    }
    // Unreadable: keep the raw value where it is, copy it to the recovery key, and write nothing else.
    state = emptyState(contentVersion, now());
    status.mode = 'recovery';
    status.recovery = {
      reason: parsed.code === 'unsupported_version' ? 'unsupported_version' : 'corrupt',
      message:
        parsed.code === 'unsupported_version'
          ? 'The data saved on this browser was written by a different version of Career Clarity and cannot be read here. It has not been changed.'
          : 'The data saved on this browser could not be read. It has not been changed or deleted.',
      raw,
    };
    try {
      storage!.setItem(RECOVERY_KEY, raw);
    } catch {
      // The original is still under the primary key; the copy is a convenience.
    }
  }

  function load() {
    if (!storage) return;
    const stored = read();
    if (!stored.ok) memoryOnly('unavailable');
    else adopt(stored.raw);
  }

  function persist(force = false) {
    if (!storage || status.mode === 'recovery' || (status.external && !force)) return;
    const stored = read();
    if (!stored.ok) return memoryOnly('unavailable');
    if (!force && stored.raw !== knownRaw) {
      // Another tab wrote or deleted since this tab last looked. Do not overwrite; let the person decide.
      if (stored.raw === null) return pause({ kind: 'deleted' });
      const other = parseStateDocument(stored.raw);
      const mine = knownRaw === null ? -1 : state.revision - 1;
      if (!other.ok) return pause({ kind: 'newer_revision', revision: null, updatedAt: null });
      if (other.state.revision >= mine) return pause({ kind: 'newer_revision', revision: other.state.revision, updatedAt: other.state.updatedAt });
    }
    const raw = exportJson(state);
    try {
      storage.setItem(STATE_KEY, raw);
      knownRaw = raw;
      status.mode = 'persistent';
      status.memoryOnlyReason = null;
      status.lastSavedAt = state.updatedAt;
    } catch (error) {
      // Blocked storage throws SecurityError; a full one throws a quota error.
      memoryOnly((error as Error | null)?.name === 'SecurityError' ? 'unavailable' : 'quota');
    }
  }

  function pause(external: NonNullable<StoreStatus['external']>) {
    status.external = external;
    status.mode = 'paused';
  }

  function commit(next: AppState, minimumRevision = 0) {
    state = { ...next, contentVersion, revision: Math.max(state.revision, minimumRevision) + 1, updatedAt: now() };
    persist();
    publish();
  }

  load();
  snapshot = { state, status: { ...status } };

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatch(action, payload) {
      if (status.mode === 'recovery') {
        return { ok: false, error: { code: 'recovery', message: 'Saved data could not be read. Download it or start again before making changes.' } };
      }
      const { state: next, ...result } = action(state, payload, { now: now(), newId, index });
      if (next !== state) commit(next);
      return result;
    },
    handleStorageEvent(event) {
      if (!storage || status.mode === 'recovery' || (event.key !== null && event.key !== STATE_KEY)) return;
      // `key === null` is `localStorage.clear()` from another tab.
      const raw = event.key === null ? null : event.newValue;
      if (raw === knownRaw) return;
      if (raw === null) pause({ kind: 'deleted' });
      else {
        const other = parseStateDocument(raw);
        if (other.ok && other.state.revision <= state.revision && knownRaw !== null) return; // older than what this tab has
        pause({ kind: 'newer_revision', revision: other.ok ? other.state.revision : null, updatedAt: other.ok ? other.state.updatedAt : null });
      }
      publish();
    },
    resolveExternal(choice) {
      if (!status.external) return;
      if (choice === 'load') {
        const stored = read();
        if (!stored.ok) memoryOnly('unavailable');
        else adopt(stored.raw);
      } else {
        const stored = read();
        const other = stored.ok && stored.raw !== null ? parseStateDocument(stored.raw) : null;
        status.external = null;
        status.mode = 'persistent';
        state = { ...state, revision: Math.max(state.revision, other?.ok ? other.state.revision : 0) + 1, updatedAt: now() };
        persist(true);
      }
      publish();
    },
    exportJson: () => exportJson(state),
    previewImport(text) {
      const parsed = parseStateDocument(text);
      if (!parsed.ok) return parsed;
      return {
        ok: true,
        current: summarizeState(state),
        incoming: summarizeState(parsed.state),
        incomingContentVersion: parsed.state.contentVersion,
        unavailable: findUnavailableReferences(parsed.state, index),
        state: parsed.state,
      };
    },
    applyImport(preview) {
      if (status.mode === 'recovery') return { ok: false, message: 'Saved data could not be read. Download it or start again before importing.' };
      // Revalidate: the preview object passed through UI code and must still be a valid document.
      const parsed = parseStateDocument(JSON.stringify(preview.state));
      if (!parsed.ok) return { ok: false, message: parsed.message };
      // Importing is an explicit replacement, so it also settles any pending cross-tab question.
      status.external = null;
      if (status.mode === 'paused') status.mode = 'persistent';
      state = { ...parsed.state, contentVersion, revision: Math.max(state.revision, parsed.state.revision) + 1, updatedAt: now() };
      persist(true);
      publish();
      return { ok: true };
    },
    exportRecoveryRaw: () => status.recovery?.raw ?? null,
    deleteEverything() {
      let removed = !!storage;
      for (const key of OWNED_KEYS) {
        try {
          storage?.removeItem(key);
        } catch {
          removed = false;
        }
      }
      state = emptyState(contentVersion, now());
      knownRaw = null;
      status.recovery = null;
      status.external = null;
      status.lastSavedAt = null;
      status.mode = removed ? 'persistent' : 'memory_only';
      status.memoryOnlyReason = removed ? null : 'unavailable';
      publish();
    },
  };
}
