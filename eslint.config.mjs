import { defineConfig, globalIgnores } from 'eslint/config'
import eslintPlugin from '@eslint/js'
import { configs as tseslintConfigs } from 'typescript-eslint'
import globals from 'globals'

export default defineConfig([
    globalIgnores([
        'dist/',
        'examples/',
    ]),
    {
        name: 'project/recommended',
        files: ['**/*.ts', '**/*.mjs'],
        extends: [
            eslintPlugin.configs.recommended,
            ...tseslintConfigs.recommended,
        ],
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
            },
        },
        rules: {
            quotes: ['error', 'single'],
            semi: ['error', 'never'],
            '@typescript-eslint/naming-convention': ['error', {
                selector: 'interface',
                format: ['PascalCase'],

                custom: {
                    regex: '^I[A-Z]',
                    match: true,
                },
            }],
        },
    },
])
