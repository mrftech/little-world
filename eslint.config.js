import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import hooks from 'eslint-plugin-react-hooks'
import refresh from 'eslint-plugin-react-refresh'
import globals from 'globals'

export default tseslint.config(
  {
    ignores: [
      'dist',
      'node_modules',
      'artifacts',
      'test-results',
      'playwright-report',
      'desktop/**/bin/**',
      'desktop/**/obj/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': hooks, 'react-refresh': refresh },
    rules: {
      ...hooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  { files: ['**/*.{js,mjs}'], languageOptions: { globals: globals.node } },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.name=/^(alert|confirm|prompt)$/]',
          message: 'Use app-owned feedback or confirmation components.',
        },
        {
          selector:
            'CallExpression[callee.type="MemberExpression"][callee.property.name=/^(alert|confirm|prompt|showPicker)$/]',
          message: 'Use app-owned UI instead of browser dialogs or pickers.',
        },
        {
          selector:
            'JSXOpeningElement[name.name=/^([a-z]|Button$|Input$|Link$|Switch$|Slider$|Select$|SegmentedControl$)/] > JSXAttribute[name.name="title"]',
          message: 'Use an accessible app-owned tooltip rather than a browser title tooltip.',
        },
      ],
    },
  },
  {
    files: ['src/**/*.tsx'],
    ignores: ['src/components/ui/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@radix-ui/*'],
              message: 'Import the shared app-owned component from components/ui.',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        ...[
          'button',
          'input',
          'select',
          'option',
          'textarea',
          'dialog',
          'a',
          'progress',
          'meter',
          'details',
          'summary',
          'p',
          'h1',
          'h2',
          'h3',
          'h4',
          'h5',
          'h6',
          'label',
        ].map((tag) => ({
          selector: `JSXOpeningElement[name.name="${tag}"]`,
          message: `Use a shared components/ui primitive instead of a raw <${tag}> control.`,
        })),
        {
          selector: 'CallExpression[callee.name=/^(alert|confirm|prompt)$/]',
          message: 'Use app-owned feedback or confirmation components.',
        },
        {
          selector:
            'CallExpression[callee.type="MemberExpression"][callee.property.name=/^(alert|confirm|prompt|showPicker)$/]',
          message: 'Use app-owned UI instead of browser dialogs or pickers.',
        },
        {
          selector:
            'JSXOpeningElement[name.name=/^([a-z]|Button$|Input$|Link$|Switch$|Slider$|Select$|SegmentedControl$)/] > JSXAttribute[name.name="title"]',
          message: 'Use an accessible app-owned tooltip rather than a browser title tooltip.',
        },
      ],
    },
  },
)
