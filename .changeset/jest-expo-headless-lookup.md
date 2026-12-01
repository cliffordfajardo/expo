---
'jest-expo': patch
---

Mock `expo-modules-core/internal/headless` (when exported by the copy of `expo-modules-core` resolved from `expo`) by delegating to the root `expo-modules-core` mock.
