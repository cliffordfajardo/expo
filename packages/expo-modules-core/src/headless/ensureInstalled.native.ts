import { CodedError } from '../errors/CodedError';
import type {} from '../ts-declarations/global';

type ExpoModulesCoreNativeInstaller = {
  installModules?: () => unknown;
};

type GlobalWithNativeModuleProxies = typeof globalThis & {
  ExpoModulesCore_CodedError?: typeof CodedError;
  __turboModuleProxy?: (name: string) => unknown;
  nativeModuleProxy?: Record<string, unknown>;
};

/**
 * Registers `CodedError` on `globalThis` before crossing the native boundary and performs a
 * best-effort bootstrap of Expo JSI modules on supported Android React Native hosts when
 * `globalThis.expo` is not yet initialized — without importing `react-native`.
 */
export function ensureHeadlessNativeModulesAreInstalled(): void {
  const g = globalThis as GlobalWithNativeModuleProxies;

  // Register CodedError before any native call so Android C++ Exceptions.cpp can construct it.
  g.ExpoModulesCore_CodedError ??= CodedError;

  if (g.expo) {
    return;
  }

  try {
    const expoModulesCore = (g.__turboModuleProxy?.('ExpoModulesCore') ??
      g.nativeModuleProxy?.ExpoModulesCore) as ExpoModulesCoreNativeInstaller | null | undefined;
    expoModulesCore?.installModules?.();
  } catch (error) {
    console.error(`Unable to install Expo modules: ${error}`);
  }
}
