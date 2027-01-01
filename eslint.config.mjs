import { defineConfig, globalIgnores } from 'eslint/config';
import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
  ...nextCoreWebVitals,
  ...nextTypescript,
  globalIgnores(['src/submodule/**/*']),
  {
    // ImageResponse はネイティブの img を描画する。Next.js のメタデータルート除外を Windows パスにも適用する。
    files: ['src/app/**/opengraph-image.tsx'],
    rules: { '@next/next/no-img-element': 'off' },
  },
  {
    rules: {
      // `as unknown as` パターンを禁止
      'no-restricted-syntax': [
        'error',
        {
          selector: 'TSAsExpression > TSUnknownKeyword',
          message: '`as unknown as` is prohibited. Use proper type guards or generics instead.',
        },
      ],
    },
  },
]);

export default eslintConfig;
