import eslintPlugin from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import { configs as tseslintConfigs } from 'typescript-eslint'
import stylisticPlugin from '@stylistic/eslint-plugin'
import globals from 'globals'

export default defineConfig(
    globalIgnores([
        'coverage/',
        'dist/',
        // the demo page, built by npm run demo-build
        '.demo-build/',
        // the examples are projects of their own, the demo page (examples/demo) is not
        'examples/simple-remark-example/',
        'examples/next-js-app-dir-mdx/',
        // local, git-ignored folders: plans and the agent workspace
        'plans/',
        '.superpowers/',
    ]),
    {
        name: 'custom/linter-options',
        linterOptions: {
            reportUnusedDisableDirectives: 'error',
            reportUnusedInlineConfigs: 'error',
        },
    },
    {
        name: 'custom/eslint/recommended',
        files: ['**/*.ts', '**/*.js'],
        ...eslintPlugin.configs.recommended,
    },
    {
        name: 'custom/typescript-eslint/recommended',
        files: ['**/*.ts'],
        extends: [
            ...tseslintConfigs.strictTypeChecked,
            ...tseslintConfigs.stylisticTypeChecked,
        ],
        languageOptions: {
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                warnOnUnsupportedTypeScriptVersion: true,
            },
        },
        rules: {
            '@typescript-eslint/ban-ts-comment': [
                'error',
                {
                    'ts-expect-error': 'allow-with-description',
                    'ts-ignore': 'allow-with-description',
                    'ts-nocheck': false,
                    'ts-check': false,
                    'minimumDescriptionLength': 3,
                },
            ],
            // the names of the interfaces start with an I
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
    {
        // the tests are javascript files that run in node.js, the functions
        // that the example test passes to playwright run in the browser
        name: 'custom/tests',
        files: ['test/**/*.js'],
        languageOptions: {
            globals: {
                ...globals.node,
                document: 'readonly',
                window: 'readonly',
            },
        },
        rules: {
            'prefer-const': 'error',
            'no-var': 'error',
            'eqeqeq': 'error',
        },
    },
    {
        // the demo page: plain browser code
        name: 'custom/demo',
        files: ['examples/demo/**/*.js'],
        languageOptions: {
            globals: globals.browser,
        },
    },
    {
        // the scripts run in node.js
        name: 'custom/scripts',
        files: ['scripts/**/*.js'],
        languageOptions: {
            globals: globals.node,
        },
    },
    {
        name: 'custom/stylistic/recommended',
        files: ['**/*.ts', '**/*.js'],
        plugins: {
            '@stylistic': stylisticPlugin,
        },
        rules: {
            // this removes all legacy rules from eslint, typescript-eslint and react
            ...stylisticPlugin.configs['disable-legacy'].rules,
            // this adds the recommended rules from stylistic
            ...stylisticPlugin.configs['recommended'].rules,
            // custom rules
            // https://github.com/typescript-eslint/typescript-eslint/issues/1824
            '@stylistic/indent': ['warn', 4],
            '@stylistic/quotes': ['warn', 'single', { avoidEscape: true, allowTemplateLiterals: 'always' }],
            '@stylistic/semi': ['warn', 'never'],
            '@stylistic/eol-last': 'off',
            '@stylistic/comma-dangle': ['warn', 'only-multiline'],
            '@stylistic/padded-blocks': 'off',
            '@stylistic/spaced-comment': 'off',
            '@stylistic/multiline-ternary': ['warn', 'always-multiline', { ignoreJSX: false }],
            '@stylistic/arrow-parens': ['warn', 'as-needed', { requireForBlockBody: true }],
            '@stylistic/brace-style': ['warn', '1tbs', { allowSingleLine: true }],
            '@stylistic/operator-linebreak': ['warn', 'after'],
            '@stylistic/no-multiple-empty-lines': ['warn'],
            '@stylistic/no-trailing-spaces': ['warn'],
        },
    },
    {
        name: 'custom/typescript-eslint/overrides',
        files: ['**/*.ts'],
        rules: {
            '@typescript-eslint/dot-notation': 'off',
        },
    },
)
