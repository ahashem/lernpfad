import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const TESTS = ['**/*.{test,spec}.{ts,tsx}', 'e2e/**', 'tests/**'];

const ban = (selector, message) => ({ selector, message });
const noSilentCatch = ban(
  'CallExpression[callee.property.name="catch"] > :function > BlockStatement[body.length=0]',
  'Show the failure or let it rise.',
);
const noVoid = ban(
  'UnaryExpression[operator="void"]:not([argument.callee.name=/^(run|attempt)$/])',
  'Only run() and attempt() may be left unawaited, because they show failures.',
);
const noMemo = ban(
  'ImportDeclaration[source.value="react"] > ImportSpecifier[imported.name=/^(memo|useMemo|useCallback)$/]',
  'Measure first. Then disable this line with the measurement as the reason.',
);
const everywhere = [
  ban('TSEnumDeclaration', 'Use a union type.'),
  noSilentCatch,
  noVoid,
  noMemo,
  ban('ExportDefaultDeclaration', 'Use a named export.'),
  ban('MemberExpression[property.name="toISOString"]', 'Days are local. Use domain/dates.'),
  ban('JSXAttribute[name.name="dangerouslySetInnerHTML"]', 'Render plain text only.'),
];
const noGerman = [
  'Literal[value=/[äöüßÄÖÜ]/]',
  'TemplateElement[value.raw=/[äöüßÄÖÜ]/]',
  'JSXText[value=/\\p{L}{2}/u]',
].map((selector) => ban(selector, 'UI text belongs in i18n/.'));
const noGrade = [
  ban('MemberExpression[property.name="grade"]', 'Read the stage settings, not the grade.'),
];
const pure = [
  ban('NewExpression[callee.name="Date"][arguments.length=0]', 'Pass the time in.'),
  ban('MemberExpression[object.name="Date"][property.name="now"]', 'Pass the time in.'),
  ban('MemberExpression[object.name="Math"][property.name="random"]', 'Pass random values in.'),
];

/** Rules for one src folder: which folders and packages it must not import, and extra syntax bans. */
const folder = (name, forbidden, syntax) => ({
  files: [`src/${name}/**/*.{ts,tsx}`],
  ignores: TESTS,
  rules: {
    'no-restricted-syntax': ['error', ...everywhere, ...syntax],
    'no-restricted-imports': [
      'error',
      {
        patterns: forbidden.map((regex) => ({
          regex,
          message: `src/${name} must not import this.`,
        })),
      },
    ],
  },
});
const dir = (names) => `^(\\.|@|src/).*(^|/)(${names})(/|$)`;
const react = '^react(-dom)?(/|$)';
const dexie = '^dexie';

export default tseslint.config(
  { ignores: ['dist', 'dev-dist', '.wrangler', 'coverage', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  {
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      complexity: ['error', 15],
      eqeqeq: 'error',
      'max-depth': ['error', 3],
      'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
      'max-params': ['error', 4],
      'no-warning-comments': 'error',
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': 'allow-with-description' },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-console': 'error',
      'no-restricted-syntax': ['error', ...everywhere],
    },
  },
  folder('domain', [dir('db|app|ui|screens'), react, dexie], [...pure, ...noGerman]),
  folder('config', [dir('db|app|ui|screens'), react, dexie], [...pure, ...noGerman]),
  folder('i18n', [dir('db|app|ui|screens'), react, dexie], pure),
  folder('db', [dir('app|ui|screens')], noGerman),
  folder('app', [dir('ui|screens'), dexie], noGerman),
  folder('ui', [dir('screens'), dexie], [...noGerman, ...noGrade]),
  folder('screens', [dexie], [...noGerman, ...noGrade]),
  { files: ['src/i18n/**'], rules: { 'max-lines': 'off' } },
  {
    files: TESTS,
    rules: {
      'no-restricted-syntax': [
        'error',
        ban(
          'MemberExpression[object.name=/^(it|test|describe)$/][property.name=/^(only|skip|todo|fixme)$/]',
          'Run every test.',
        ),
        ban(
          'CallExpression[callee.property.name=/^toMatch(Inline)?Snapshot$/]',
          'Assert the behaviour itself.',
        ),
      ],
    },
  },
  prettier,
);
