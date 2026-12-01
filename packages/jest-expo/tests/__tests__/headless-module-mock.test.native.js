import * as ExpoModulesCore from 'expo-modules-core';
import * as ExpoModulesCoreHeadless from 'expo-modules-core/internal/headless';

describe('expo-modules-core/internal/headless mock parity', () => {
  it('exposes only the headless API surface', () => {
    expect(Object.keys(ExpoModulesCoreHeadless).sort()).toEqual([
      'CodedError',
      'requireNativeModule',
      'requireOptionalNativeModule',
    ]);
  });

  it('preserves CodedError class identity with root expo-modules-core', () => {
    expect(ExpoModulesCoreHeadless.CodedError).toBe(ExpoModulesCore.CodedError);
    const err = new ExpoModulesCoreHeadless.CodedError('ERR_TEST', 'boom');
    expect(err).toBeInstanceOf(ExpoModulesCore.CodedError);
  });

  it('resolves generated jest-expo mocks not present on globalThis.expo.modules', () => {
    // ExpoNotificationsHandlerModule is provided via jest-expo's generated module mocks
    // rather than globalThis.expo.modules — without jest-expo mocking the headless subpath,
    // real headless lookup would return null here.
    expect(globalThis.expo.modules.ExpoNotificationsHandlerModule).toBeUndefined();
    const notifications = ExpoModulesCoreHeadless.requireNativeModule(
      'ExpoNotificationsHandlerModule'
    );
    expect(notifications).toBeDefined();
    expect(typeof notifications.addListener).toBe('function');
    expect(jest.isMockFunction(notifications.addListener)).toBe(true);
  });

  it('resolves globalThis.expo.modules stubs like ExpoFetchModule', () => {
    const fetchModule = ExpoModulesCoreHeadless.requireNativeModule('ExpoFetchModule');
    expect(fetchModule).toBeDefined();
    expect(typeof fetchModule.NativeRequest).toBe('function');
    expect(typeof fetchModule.NativeResponse).toBe('function');
  });

  it('returns null / throws for unknown modules consistently with root mock', () => {
    expect(ExpoModulesCoreHeadless.requireOptionalNativeModule('DoesNotExist')).toBeNull();
    expect(() => ExpoModulesCoreHeadless.requireNativeModule('DoesNotExist')).toThrow(
      "Cannot find native module 'DoesNotExist'"
    );
  });
});
