import { CodedError as RootCodedError } from '../errors/CodedError';
import { CodedError, requireNativeModule, requireOptionalNativeModule } from '../internal/headless';

jest.unmock('../internal/headless');

describe('expo-modules-core/internal/headless (native)', () => {
  const originalExpo = globalThis.expo;
  const originalCodedError = (globalThis as any).ExpoModulesCore_CodedError;
  const originalNativeModuleProxy = (globalThis as any).nativeModuleProxy;
  const originalTurboModuleProxy = (globalThis as any).__turboModuleProxy;

  afterEach(() => {
    globalThis.expo = originalExpo;
    (globalThis as any).ExpoModulesCore_CodedError = originalCodedError;
    (globalThis as any).nativeModuleProxy = originalNativeModuleProxy;
    (globalThis as any).__turboModuleProxy = originalTurboModuleProxy;
    jest.restoreAllMocks();
  });

  it('exports the same CodedError class as root expo-modules-core', () => {
    expect(CodedError).toBe(RootCodedError);
  });

  it('returns an already-installed JSI module without calling native installers', () => {
    const fetchModule = { NativeRequest: class {} };
    const installModules = jest.fn();
    globalThis.expo = { modules: { ExpoFetchModule: fetchModule } } as any;
    (globalThis as any).nativeModuleProxy = { ExpoModulesCore: { installModules } };

    expect(requireNativeModule('ExpoFetchModule')).toBe(fetchModule);
    expect(requireOptionalNativeModule('ExpoFetchModule')).toBe(fetchModule);
    expect(installModules).not.toHaveBeenCalled();
  });

  it('registers ExpoModulesCore_CodedError before calling installModules via nativeModuleProxy', () => {
    const fetchModule = { ok: true };
    let codedErrorDuringInstall: unknown;
    const installModules = jest.fn(() => {
      codedErrorDuringInstall = (globalThis as any).ExpoModulesCore_CodedError;
      globalThis.expo = { modules: { ExpoFetchModule: fetchModule } } as any;
      return true;
    });

    (globalThis as any).expo = undefined;
    (globalThis as any).ExpoModulesCore_CodedError = undefined;
    (globalThis as any).__turboModuleProxy = undefined;
    (globalThis as any).nativeModuleProxy = { ExpoModulesCore: { installModules } };

    expect(requireNativeModule('ExpoFetchModule')).toBe(fetchModule);
    expect(installModules).toHaveBeenCalledTimes(1);
    expect(codedErrorDuringInstall).toBe(RootCodedError);

    // Subsequent lookup must not re-invoke installModules once globalThis.expo exists.
    expect(requireOptionalNativeModule('ExpoFetchModule')).toBe(fetchModule);
    expect(installModules).toHaveBeenCalledTimes(1);
  });

  it('prefers __turboModuleProxy when available on cold start', () => {
    const fetchModule = { viaTurbo: true };
    const turboInstall = jest.fn(() => {
      globalThis.expo = { modules: { ExpoFetchModule: fetchModule } } as any;
      return true;
    });
    const legacyInstall = jest.fn();

    (globalThis as any).expo = undefined;
    (globalThis as any).__turboModuleProxy = jest.fn((name: string) =>
      name === 'ExpoModulesCore' ? { installModules: turboInstall } : null
    );
    (globalThis as any).nativeModuleProxy = { ExpoModulesCore: { installModules: legacyInstall } };

    expect(requireNativeModule('ExpoFetchModule')).toBe(fetchModule);
    expect(turboInstall).toHaveBeenCalledTimes(1);
    expect(legacyInstall).not.toHaveBeenCalled();
  });

  it('reports missing runtime if installModules returns true without installing globalThis.expo.modules', () => {
    const installModules = jest.fn(() => true);
    (globalThis as any).expo = undefined;
    (globalThis as any).__turboModuleProxy = undefined;
    (globalThis as any).nativeModuleProxy = { ExpoModulesCore: { installModules } };

    expect(requireOptionalNativeModule('ExpoFetchModule')).toBeNull();
    expect(() => requireNativeModule('ExpoFetchModule')).toThrow(
      "Cannot find native module 'ExpoFetchModule' because the Expo native runtime ('globalThis.expo.modules') is not installed"
    );
    expect(installModules).toHaveBeenCalledTimes(2);
  });

  it('catches throwing installModules and logs an error', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const installModules = jest.fn(() => {
      throw new Error('registry unavailable');
    });
    (globalThis as any).expo = undefined;
    (globalThis as any).__turboModuleProxy = undefined;
    (globalThis as any).nativeModuleProxy = { ExpoModulesCore: { installModules } };

    expect(requireOptionalNativeModule('ExpoFetchModule')).toBeNull();
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('Unable to install Expo modules: Error: registry unavailable')
    );
  });

  it('catches throwing module getters and warns like root requireOptionalNativeModule', () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const modules = {};
    Object.defineProperty(modules, 'BrokenModule', {
      get() {
        throw new Error('getter exploded');
      },
    });
    globalThis.expo = { modules } as any;

    expect(requireOptionalNativeModule('BrokenModule')).toBeNull();
    expect(warnSpy).toHaveBeenCalledWith(
      "An error occurred while requiring the 'BrokenModule' module: getter exploded"
    );
  });

  it('throws the standard missing-module error when runtime is installed but module is absent', () => {
    globalThis.expo = { modules: {} } as any;

    expect(requireOptionalNativeModule('MissingModule')).toBeNull();
    expect(() => requireNativeModule('MissingModule')).toThrow(
      /^Cannot find native module 'MissingModule'$/
    );
  });

  it('still attempts installation when window is undefined in headless runtimes', () => {
    const hadWindow = Object.prototype.hasOwnProperty.call(globalThis, 'window');
    const originalWindowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
    const fetchModule = { headless: true };
    const installModules = jest.fn(() => {
      globalThis.expo = { modules: { ExpoFetchModule: fetchModule } } as any;
    });

    try {
      Object.defineProperty(globalThis, 'window', {
        value: undefined,
        configurable: true,
        writable: true,
      });
      (globalThis as any).expo = undefined;
      (globalThis as any).__turboModuleProxy = undefined;
      (globalThis as any).nativeModuleProxy = { ExpoModulesCore: { installModules } };

      expect(requireNativeModule('ExpoFetchModule')).toBe(fetchModule);
      expect(installModules).toHaveBeenCalledTimes(1);
    } finally {
      if (hadWindow && originalWindowDescriptor) {
        Object.defineProperty(globalThis, 'window', originalWindowDescriptor);
      } else {
        delete (globalThis as any).window;
      }
    }
  });
});
