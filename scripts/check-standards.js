// Checks the rules in CLAUDE.md that ESLint cannot: test size, CSS rules and reasons for disabled rules.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';

const TEST = /\.(test|spec)\.tsx?$|^(e2e|tests)\/.*\.tsx?$/;
const RAW_COLOURS_ALLOWED = /^src\/(styles\/tokens\.css|ui\/(WordArt|Confetti)\/)/;
const CSS_COLOUR = /#[\da-f]{3,8}\b|\b(rgb|hsl|hwb|lab|lch|oklab|oklch)a?\(/i;
const TS_COLOUR = /['"`]#[\da-f]{3,8}['"`]|\b(rgb|hsl)a?\(/i;
const PHYSICAL =
  /(^|[\s;{])((margin|padding|border)-(left|right)|left|right)[\w-]*\s*:|(text-align|float|clear)\s*:\s*(left|right)/;
const REMOTE = /https?:|@import\s+url/;
const BARE_DISABLE = /(\/\/|\/\*)\s*eslint-disable(?!-(next-)?line \S.* -- \S)/;

const problems = [];
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' })
  .split('\n')
  .filter((file) => /\.(tsx?|js|css)$/.test(file) && existsSync(file));

/** Removes matches but keeps line breaks, so line numbers stay right. */
const blank = (text, pattern) => text.replace(pattern, (match) => match.replace(/[^\n]/g, ''));
const withoutComments = (text) => blank(text, /\/\*[\s\S]*?\*\//g);

const countLines = (file) =>
  withoutComments(readFileSync(file, 'utf8'))
    .split('\n')
    .filter((line) => line.trim() && !line.trim().startsWith('//')).length;
const total = (list) => list.reduce((sum, file) => sum + countLines(file), 0);

const tests = files.filter((file) => TEST.test(file));
const code = files.filter((file) => /^src\/(?!i18n\/).*\.tsx?$/.test(file) && !TEST.test(file));

/** A unit test is named after the file or the src folder it covers: dates.test.ts, domain.test.ts. */
for (const test of tests.filter((file) => /\.test\.tsx?$/.test(file))) {
  const name = basename(test).replace(/\.test\.tsx?$/, '');
  const sameName = code.filter((file) => basename(file).replace(/\.tsx?$/, '') === name);
  const covered = sameName.length
    ? sameName
    : code.filter((file) => file.startsWith(`src/${name}/`));
  if (!covered.length) problems.push(`${test}: name it after the file or src folder it covers`);
  else if (countLines(test) > total(covered))
    problems.push(`${test}: ${countLines(test)} test lines for ${total(covered)} lines of code`);
}
if (total(tests) > total(code))
  problems.push(`All tests: ${total(tests)} lines for ${total(code)} lines of code`);

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const check = (content, pattern, message) =>
    content.split('\n').forEach((line, index) => {
      if (pattern.test(line)) problems.push(`${file}:${index + 1}: ${message}`);
    });
  const mayUseColours = RAW_COLOURS_ALLOWED.test(file) || !file.startsWith('src/');

  if (file.endsWith('.css')) {
    const declarations = blank(withoutComments(text), /[^{};]*\{/g);
    check(declarations, PHYSICAL, 'use a logical property');
    check(withoutComments(text), REMOTE, 'no remote resources');
    if (!mayUseColours) check(declarations, CSS_COLOUR, 'use a colour token');
  } else {
    if (!mayUseColours) check(text, TS_COLOUR, 'use a colour token');
    check(text, BARE_DISABLE, 'disable one named rule for one line, with a reason after "--"');
  }
}

console.log(`Tests: ${total(tests)} lines. Code: ${total(code)} lines.`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
