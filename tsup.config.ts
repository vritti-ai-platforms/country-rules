import { defineConfig } from 'tsup';

export default defineConfig({
  // One entry per subpath, so checking a number never loads every country's address data; no runtime dependencies,
  // so browsers and servers load the same files
  entry: {
    address: 'src/address/index.ts',
    identifiers: 'src/identifiers/index.ts',
  },
  format: ['cjs', 'esm'],
  dts: { compilerOptions: { skipLibCheck: true } },
  clean: true,
  sourcemap: true,
  target: 'es2022',
  outDir: 'dist',
  splitting: false,
  platform: 'neutral',
  tsconfig: './tsconfig.src.json',
});
