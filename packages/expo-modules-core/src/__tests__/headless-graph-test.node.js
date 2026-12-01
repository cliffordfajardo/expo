const fs = require('node:fs');
const path = require('node:path');

const SRC_ROOT = path.resolve(__dirname, '..');
const ENTRY = path.join(SRC_ROOT, 'internal/headless.ts');

const FORBIDDEN_PATTERNS = [
  /^react($|\/)/,
  /^react-native($|\/)/,
  /\.fx(\.[a-z]+)?$/,
  /NativeView/,
  /NativeModulesProxy/,
  /ensureNativeModulesAreInstalled/,
  /polyfill/,
];

function extractRuntimeSpecifiers(source) {
  const withoutComments = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const specifiers = [];

  // Match static runtime import/export statements, ignoring `import type` / `export type`.
  const staticRe = /^\s*(?:import|export)\s+(?!type\b)(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/gm;
  for (const match of withoutComments.matchAll(staticRe)) {
    if (match[1]) {
      specifiers.push(match[1]);
    }
  }

  // Match dynamic/CommonJS require('...') and import('...').
  const callRe = /\b(?:require|import)\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const match of withoutComments.matchAll(callRe)) {
    if (match[1]) {
      specifiers.push(match[1]);
    }
  }

  return specifiers;
}

function resolveRelative(fromFile, specifier, platformExts) {
  const base = path.resolve(path.dirname(fromFile), specifier);
  const candidates = [
    ...platformExts.map((ext) => `${base}${ext}`),
    ...platformExts.map((ext) => path.join(base, `index${ext}`)),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  throw new Error(`Could not resolve '${specifier}' from '${fromFile}'`);
}

function collectGraph(entry, platformExts) {
  const visited = new Set();
  const externals = new Set();
  const queue = [entry];

  while (queue.length > 0) {
    const file = queue.shift();
    if (visited.has(file)) continue;
    visited.add(file);

    const source = fs.readFileSync(file, 'utf8');
    for (const specifier of extractRuntimeSpecifiers(source)) {
      if (specifier.startsWith('.')) {
        const resolved = resolveRelative(file, specifier, platformExts);
        queue.push(resolved);
      } else {
        externals.add(specifier);
      }
    }
  }

  return {
    files: [...visited].map((f) => path.relative(SRC_ROOT, f)).sort(),
    externals: [...externals].sort(),
  };
}

describe('expo-modules-core/internal/headless import graph guardrail', () => {
  it.each([
    ['native', ['.native.ts', '.native.tsx', '.ts', '.tsx']],
    ['web', ['.web.ts', '.web.tsx', '.ts', '.tsx']],
  ])('has zero forbidden runtime dependencies on %s', (_platform, exts) => {
    const { files, externals } = collectGraph(ENTRY, exts);

    expect(externals).toEqual([]);
    for (const file of files) {
      for (const pattern of FORBIDDEN_PATTERNS) {
        expect(file).not.toMatch(pattern);
      }
    }
  });
});
