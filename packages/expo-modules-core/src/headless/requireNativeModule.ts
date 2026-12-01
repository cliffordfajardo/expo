import type {} from '../ts-declarations/global';

type GlobalWithDomWebView = typeof globalThis & {
  ExpoDomWebView?: {
    expoModulesProxy?: Record<string, unknown>;
  };
};

/**
 * Web and server-safe implementation of headless native module lookup.
 * Supports Expo DOM WebView (both initialized `globalThis.expo.modules` and first-import
 * `globalThis.ExpoDomWebView.expoModulesProxy`) and returns `{}` during SSR.
 */
export function requireNativeModule<ModuleType = any>(moduleName: string): ModuleType {
  const nativeModule = requireOptionalNativeModule<ModuleType>(moduleName);
  if (nativeModule != null) {
    return nativeModule;
  }
  if (typeof window === 'undefined') {
    // For SSR, we expect not to have native modules available, but to avoid crashing from SSR resolutions, we return an empty object.
    return {} as ModuleType;
  }
  throw new Error(`Cannot find native module '${moduleName}'`);
}

export function requireOptionalNativeModule<ModuleType = any>(
  moduleName: string
): ModuleType | null {
  const g = globalThis as GlobalWithDomWebView;
  if (typeof g.ExpoDomWebView === 'object' && g.ExpoDomWebView != null) {
    const modules = g.expo?.modules ?? g.ExpoDomWebView.expoModulesProxy;
    if (modules != null) {
      return (modules[moduleName] as ModuleType | undefined) ?? null;
    }
  }
  return null;
}
