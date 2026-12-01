import type {} from '../ts-declarations/global';
import { ensureHeadlessNativeModulesAreInstalled } from './ensureInstalled.native';

/**
 * Imports a native module installed on `globalThis.expo.modules` through the JSI host object.
 * Unlike the root `expo-modules-core` export, this does not import `react`, `react-native`,
 * UI `.fx` side effects, `NativeModulesProxy`, or `TurboModuleRegistry`.
 *
 * @param moduleName Name of the requested native module.
 * @returns Object representing the native module.
 * @throws Error when the Expo native runtime is unavailable or the module cannot be found.
 */
export function requireNativeModule<ModuleType = any>(moduleName: string): ModuleType {
  const nativeModule = requireOptionalNativeModule<ModuleType>(moduleName);

  if (!nativeModule) {
    if (globalThis.expo?.modules == null) {
      throw new Error(
        `Cannot find native module '${moduleName}' because the Expo native runtime ('globalThis.expo.modules') is not installed in this JavaScript environment.`
      );
    }
    throw new Error(`Cannot find native module '${moduleName}'`);
  }
  return nativeModule;
}

/**
 * Imports a native module installed on `globalThis.expo.modules` through the JSI host object,
 * returning `null` when the runtime or module is unavailable.
 *
 * @param moduleName Name of the requested native module.
 * @returns Object representing the native module or `null` when it cannot be found.
 */
export function requireOptionalNativeModule<ModuleType = any>(
  moduleName: string
): ModuleType | null {
  ensureHeadlessNativeModulesAreInstalled();

  try {
    return (globalThis.expo?.modules?.[moduleName] as ModuleType | undefined) ?? null;
  } catch (e) {
    const error = e as Error;
    console.warn(`An error occurred while requiring the '${moduleName}' module: ${error.message}`);
    return null;
  }
}
