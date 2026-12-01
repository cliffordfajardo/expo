import { CodedError as RootCodedError } from '../errors/CodedError';
import { CodedError, requireNativeModule, requireOptionalNativeModule } from '../internal/headless';

jest.unmock('../internal/headless');

describe('expo-modules-core/internal/headless (web / SSR)', () => {
  const originalExpo = globalThis.expo;
  const originalDomWebView = (globalThis as any).ExpoDomWebView;

  afterEach(() => {
    globalThis.expo = originalExpo;
    (globalThis as any).ExpoDomWebView = originalDomWebView;
  });

  it('exports the same CodedError class as root expo-modules-core', () => {
    expect(CodedError).toBe(RootCodedError);
  });

  if (typeof window === 'undefined') {
    it('returns an empty object for requireNativeModule during SSR', () => {
      (globalThis as any).ExpoDomWebView = undefined;
      expect(requireNativeModule('ExpoFetchModule')).toEqual({});
      expect(requireOptionalNativeModule('ExpoFetchModule')).toBeNull();
    });
  } else {
    it('throws for requireNativeModule and returns null for optional outside DOM WebView', () => {
      (globalThis as any).ExpoDomWebView = undefined;
      expect(requireOptionalNativeModule('ExpoFetchModule')).toBeNull();
      expect(() => requireNativeModule('ExpoFetchModule')).toThrow(
        "Cannot find native module 'ExpoFetchModule'"
      );
    });
  }

  it('resolves modules from initialized globalThis.expo.modules in Expo DOM WebView', () => {
    const domModule = { fromExpoGlobal: true };
    (globalThis as any).ExpoDomWebView = {};
    globalThis.expo = { modules: { DomModule: domModule } } as any;

    expect(requireOptionalNativeModule('DomModule')).toBe(domModule);
    expect(requireNativeModule('DomModule')).toBe(domModule);
  });

  it('resolves modules from ExpoDomWebView.expoModulesProxy on first import before polyfill runs', () => {
    const domModule = { fromProxy: true };
    (globalThis as any).expo = undefined;
    (globalThis as any).ExpoDomWebView = {
      expoModulesProxy: { DomModule: domModule },
    };

    expect(requireOptionalNativeModule('DomModule')).toBe(domModule);
    expect(requireNativeModule('DomModule')).toBe(domModule);
  });

  it('handles null ExpoDomWebView safely', () => {
    (globalThis as any).ExpoDomWebView = null;
    expect(requireOptionalNativeModule('DomModule')).toBeNull();
  });
});
