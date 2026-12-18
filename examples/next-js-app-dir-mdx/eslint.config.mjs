import { defineConfig, globalIgnores } from 'eslint/config'
import eslintPlugin from '@eslint/js'
import nextPlugin from '@next/eslint-plugin-next'
import reactHooksPlugin from 'eslint-plugin-react-hooks'
import { configs as tseslintConfigs } from 'typescript-eslint'

// eslint-config-next is not used, because some of the
// plugins it depends on don't support eslint 10 (yet)
export default defineConfig([
    globalIgnores([
        '.next/',
        'out/',
        'build/',
        'next-env.d.ts',
    ]),
    eslintPlugin.configs.recommended,
    ...tseslintConfigs.recommended,
    reactHooksPlugin.configs.flat['recommended-latest'],
    nextPlugin.configs['core-web-vitals'],
])
