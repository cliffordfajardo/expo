import { ExpoFetchModule } from '../ExpoFetchModule';
import { fetch } from '../index';

describe('ExpoFetchModule', () => {
  it('resolves ExpoFetchModule through expo-modules-core/internal/headless without mocking', () => {
    expect(ExpoFetchModule).toBeDefined();
    expect(typeof ExpoFetchModule.NativeRequest).toBe('function');
    expect(typeof ExpoFetchModule.NativeResponse).toBe('function');
  });

  it('exports fetch from the public entry alongside the headless module lookup', () => {
    expect(typeof fetch).toBe('function');
  });
});
