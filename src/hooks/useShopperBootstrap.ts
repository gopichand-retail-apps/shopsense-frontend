"use client";

import {
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { LocationsStatus } from "@/components/LocationPicker";
import { createShopperCatalog, getHealth, type ShopperCatalogApi } from "@/lib/api";
import type { CatalogFreshness, CatalogProduct, PublicModel, StoreLocation, ThemeMode } from "@/lib/model";
import { userFacingErrorCopy } from "@/lib/user-facing-error-copy";

type Setter<T> = Dispatch<SetStateAction<T>>;

export interface ShopperBootstrap {
  model: PublicModel | null;
  catalogApi: ShopperCatalogApi;
  catalogOnly: boolean;
  catalog: CatalogProduct[];
  catalogTotal: number | null;
  setCatalogTotal: Setter<number | null>;
  referencedProducts: CatalogProduct[];
  setReferencedProducts: Dispatch<SetStateAction<CatalogProduct[]>>;
  setCatalog: Dispatch<SetStateAction<CatalogProduct[]>>;
  catalogError: string | null;
  setCatalogError: Dispatch<SetStateAction<string | null>>;
  catalogLoading: boolean;
  setCatalogLoading: Dispatch<SetStateAction<boolean>>;
  serviceConnected: boolean;
  aiAvailable: boolean;
  setAiAvailable: Dispatch<SetStateAction<boolean>>;
  setServiceConnected: Dispatch<SetStateAction<boolean>>;
  offline: boolean;
  theme: ThemeMode;
  setTheme: Dispatch<SetStateAction<ThemeMode>>;
  savedIds: string[];
  setSavedIds: Dispatch<SetStateAction<string[]>>;
  catalogFreshness: CatalogFreshness | null;
  setCatalogFreshness: Setter<CatalogFreshness | null>;
  unavailableSavedIds: string[];
  setUnavailableSavedIds: Setter<string[]>;
  locations: StoreLocation[];
  locationsStatus: LocationsStatus;
  locationId: string | null;
  setLocationId: Setter<string | null>;
}

type InitialLoadSetters = Pick<
  ShopperBootstrap,
  | "setCatalog"
  | "setCatalogTotal"
  | "setCatalogError"
  | "setCatalogFreshness"
  | "setReferencedProducts"
  | "setUnavailableSavedIds"
  | "setServiceConnected"
  | "setAiAvailable"
  | "setSavedIds"
> & {
  catalogApi: ShopperCatalogApi;
  setTheme: Setter<ThemeMode>;
  setLoadedPreferenceKeys: Setter<string | null>;
  setLocations: Setter<StoreLocation[]>;
  setLocationsStatus: Setter<LocationsStatus>;
  setLocationId: Setter<string | null>;
};
type LoadContext = InitialLoadSetters & { signal: AbortSignal; isMounted: () => boolean };

export function useShopperBootstrap(model: PublicModel | null): ShopperBootstrap {
  const [fallbackBase, setFallbackBase] = useState<string | null>(null);
  const [catalogApi] = useState(() => createShopperCatalog(setFallbackBase));
  const { setters: catalogSetters, ...catalogState } = useCatalogState();
  const [serviceConnected, setServiceConnected] = useState(false);
  const [aiAvailable, setAiAvailable] = useState(false);
  const { setLoadedPreferenceKeys, ...preferences } = useShopperPreferences(model);
  const { setters: locationSetters, ...locationState } = useLocationState();

  useInitialShopperData(model, {
    catalogApi,
    setTheme: preferences.setTheme,
    setSavedIds: preferences.setSavedIds,
    setLoadedPreferenceKeys,
    ...catalogSetters,
    ...locationSetters,
    setServiceConnected,
    setAiAvailable,
  });

  const offline = useNetworkStatus(model, setServiceConnected);
  return {
    model,
    catalogApi,
    catalogOnly: model?.app.apiBaseUrl === fallbackBase,
    ...catalogState,
    serviceConnected,
    aiAvailable,
    setAiAvailable,
    setServiceConnected,
    offline,
    ...preferences,
    ...locationState,
  };
}

function preferenceKeys(model: PublicModel) {
  return JSON.stringify([model.app.themeStorageKey, model.app.savedStorageKey]);
}

function useShopperPreferences(model: PublicModel | null) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loadedKeys, setLoadedPreferenceKeys] = useState<string | null>(null);
  useEffect(() => {
    if (!model || preferenceKeys(model) !== loadedKeys) return;
    window.localStorage.setItem(model.app.themeStorageKey, theme);
    window.localStorage.setItem(model.app.savedStorageKey, JSON.stringify(savedIds));
  }, [model, loadedKeys, theme, savedIds]);
  return { theme, setTheme, savedIds, setSavedIds, setLoadedPreferenceKeys };
}

function useInitialShopperData(model: PublicModel | null, setters: InitialLoadSetters) {
  const start = useEffectEvent(() => model && beginInitialLoad(model, setters));
  const base = model?.app.apiBaseUrl;
  const keys = model && preferenceKeys(model);

  // A copy-only refresh keeps active catalog, search and preference state.
  useEffect(() => start() ?? undefined, [base, keys]);
  useEffect(() => {
    if (model) updateDocumentMetadata(model);
  }, [model]);
}

function useCatalogState() {
  const [catalog, setCatalog] = useState<CatalogProduct[]>([]);
  const [catalogTotal, setCatalogTotal] = useState<number | null>(0);
  const [referencedProducts, setReferencedProducts] = useState<CatalogProduct[]>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogFreshness, setCatalogFreshness] = useState<CatalogFreshness | null>(null);
  const [unavailableSavedIds, setUnavailableSavedIds] = useState<string[]>([]);
  const setters = useMemo(
    () => ({
      setCatalog,
      setCatalogTotal,
      setReferencedProducts,
      setCatalogError,
      setCatalogFreshness,
      setUnavailableSavedIds,
    }),
    [],
  );
  return {
    catalog,
    catalogTotal,
    referencedProducts,
    catalogError,
    catalogLoading,
    setCatalogLoading,
    catalogFreshness,
    unavailableSavedIds,
    ...setters,
    setters,
  };
}

// The selected store lives in memory only: no new browser-storage key.
function useLocationState() {
  const [locations, setLocations] = useState<StoreLocation[]>([]);
  const [locationsStatus, setLocationsStatus] = useState<LocationsStatus>("loading");
  const [locationId, setLocationId] = useState<string | null>(null);
  const setters = useMemo(() => ({ setLocations, setLocationsStatus, setLocationId }), []);
  return { locations, locationsStatus, locationId, setLocationId, setters };
}

function beginInitialLoad(model: PublicModel, setters: InitialLoadSetters) {
  const controller = new AbortController();
  let mounted = true;
  void initializeShopper(model, { ...setters, signal: controller.signal, isMounted: () => mounted });
  return () => {
    mounted = false;
    controller.abort();
  };
}

async function initializeShopper(model: PublicModel, context: LoadContext) {
  try {
    const savedIds = readSavedIds(model.app.savedStorageKey);
    context.setTheme(readTheme(model));
    context.setSavedIds(savedIds);
    context.setLoadedPreferenceKeys(preferenceKeys(model));
    const locationId = await loadLocations(model, context);
    await loadInitialCatalog(model, locationId, context);
    if (!context.isMounted()) return;
    const saved = await context.catalogApi.byIds(model, savedIds, locationId, context.signal);
    if (!context.isMounted()) return;
    context.setReferencedProducts(saved.items);
    context.setUnavailableSavedIds(saved.unavailableIds);
  } catch (error) {
    if (context.isMounted()) context.setCatalogError(userFacingErrorCopy(model, error, "loadError"));
  }
}

// Stores are optional for browsing: a failure leaves "any store" and an explanation, not a broken page.
async function loadLocations(model: PublicModel, context: LoadContext): Promise<string | null> {
  try {
    const locations = await context.catalogApi.locations(model, context.signal);
    if (!context.isMounted()) return null;
    const first = locations[0]?.id ?? null;
    context.setLocations(locations);
    context.setLocationId(first);
    context.setLocationsStatus("ready");
    return first;
  } catch {
    if (context.isMounted()) context.setLocationsStatus("error");
    return null;
  }
}

async function loadInitialCatalog(model: PublicModel, locationId: string | null, context: LoadContext) {
  try {
    const [health, page] = await Promise.all([
      getHealth(model, context.signal),
      context.catalogApi.page(model, { locationId }, context.signal),
    ]);
    if (!context.isMounted()) return;
    context.setServiceConnected(health.status === "ok");
    context.setAiAvailable(health.ai?.available === true);
    context.setCatalog(page.items);
    context.setCatalogTotal(page.total);
    context.setCatalogFreshness(page.catalog);
  } catch (error) {
    if (!context.isMounted()) return;
    context.setServiceConnected(false);
    context.setCatalogError(userFacingErrorCopy(model, error, "loadError"));
  }
}

function useNetworkStatus(model: PublicModel | null, setServiceConnected: Dispatch<SetStateAction<boolean>>) {
  const offline = useSyncExternalStore(subscribeToNetworkStatus, getOfflineSnapshot, getServerOfflineSnapshot);
  useEffect(() => {
    let active = true;
    let healthController: AbortController | null = null;
    const handleOffline = () => {
      setServiceConnected(false);
    };
    const handleOnline = () => {
      if (!model) return;
      healthController?.abort();
      healthController = new AbortController();
      void getHealth(model, healthController.signal)
        .then((health) => {
          if (active) setServiceConnected(health.status === "ok");
        })
        .catch(() => {
          if (active) setServiceConnected(false);
        });
    };
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      active = false;
      healthController?.abort();
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [model, setServiceConnected]);
  return offline;
}

function subscribeToNetworkStatus(onChange: () => void) {
  window.addEventListener("offline", onChange);
  window.addEventListener("online", onChange);
  return () => {
    window.removeEventListener("offline", onChange);
    window.removeEventListener("online", onChange);
  };
}

function getOfflineSnapshot() {
  return !navigator.onLine;
}

function getServerOfflineSnapshot() {
  return false;
}

function readSavedIds(key: string): string[] {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(stored) && stored.every((id): id is string => typeof id === "string")
      ? [...new Set(stored)]
      : [];
  } catch {
    return [];
  }
}

function readTheme(model: PublicModel): ThemeMode {
  const stored = window.localStorage.getItem(model.app.themeStorageKey);
  return stored === "dark" || stored === "light" ? stored : model.app.defaultTheme;
}

function updateDocumentMetadata(model: PublicModel) {
  document.title = `${model.app.name} | ${model.app.descriptor}`;
  document.documentElement.lang = model.app.locale.split("-")[0];
  let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (!description) {
    description = document.createElement("meta");
    description.name = "description";
    document.head.append(description);
  }
  description.content = model.app.description;
}
