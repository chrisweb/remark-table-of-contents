# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A published npm package (ESM only): a remark plugin that builds a table of contents from a document's headings and inserts it where a placeholder paragraph (default `%toc%`) appears. The whole plugin is `src/index.ts`. It has a default export and a named export (`remarkTableOfContents`), plus the types of its options. The README is the documentation of the options: keep it in sync when changing `IRemarkTableOfContentsOptions`.

## Commands

- `npm run build`: esbuild to `dist/index.js`, then tsc for `dist/index.d.ts`
- `npm run lint`: ESLint over the repository (not the examples), warnings fail it
- `npm run typecheck`: type check of `src/`, `test/types.ts` and the ESLint config, without touching `dist/`
- `npm test`: build, type check, unit tests with the coverage gate (100%)
- `npm run test-unit`: the unit tests only, against the current `dist/` (run `npm run build` first after a source change)
- a single test: `node --test --test-name-pattern="replaces every placeholder" "test/unit/*.test.js"`
- `npm run example-install` (once), then `npm run test-example`: builds the plugin and the next.js example, tests both examples
- `npm run demo-build`: builds the plugin, then the demo page into `.demo-build/` (git-ignored); `npm run test-demo`: that, then the tests of the demo page
- the browser for the example and the demo tests: `npx playwright install chromium` (once, and after updating `playwright`)

### Updating dependencies

Never use `npm audit fix`, `overrides` or lock-file-only changes. Bump the versions in `package.json` and run `npm install`. If an advisory remains in an indirect package, report which dependency pulls it in. An update always includes both examples.

Dev dependencies and the examples use exact versions. The runtime `dependencies` keep `^` ranges, so that users of the plugin can share those packages with their other remark plugins. A package that the source only imports types from (`mdast-util-mdx-jsx`, `mdast-util-to-hast`) is a dev dependency, unless the published `dist/index.d.ts` imports it (`unified`, `@types/mdast`).

TypeScript stays on 6.0.x until `typescript-eslint` supports version 7 (its peer dependency is `typescript <6.1.0`).

`escape-goat` stays on 4.x: the only change of version 5 is that it requires Node.js 22, which would exclude users on older versions for no benefit.

`c8` 12 has moderate advisories in its own dependencies (`test-exclude`, `glob`, `minimatch`). They are accepted: it is a dev dependency, and the fix npm suggests is a downgrade to c8 10.

### Testing

- `test/unit/`: `node:test` files that import the plugin by its package name, so they test the build in `dist/` through the `exports` of `package.json`. `helpers.js` has the pipelines: markdown or MDX in, markdown, MDX or html out. The expected values are literal strings.
- `test/unit/ids.test.js` runs the real `rehype-slug` after the plugin and compares its ids with the links of the toc. A change to how ids get created needs a case there.
- Coverage is measured by `c8` on `dist/index.js` and has to be 100%. Code that no test can reach gets removed, not ignored.
- `remark-stringify` writes a list that directly follows another list with `-` instead of `*`. Put text between two lists when a test compares markdown.
- `test/types.ts` does not run: `npm run typecheck` verifies that the published types accept every way to use the plugin.
- `test/example/`: runs the remark example, and tests the next.js example in Chromium with Playwright, once with `next start` and once with `next dev`, on a free port. The server always gets stopped afterwards, with its whole process tree: `next dev` runs the server in a child process that survives its parent on Windows. The hooks and tests of the browser test are inside of a `describe`: top-level `before` / `after` hooks combined with `await test()` ran the `after` hook after the first test.
- `test/demo/`: the demo page (`.demo-build`) served by a real `sirv` server on a free port, used like a visitor does (typing, sliders with the keyboard, clicks inside of the frame). Every test also checks that the page had no error, no failed request and no request to another server. One test proves that html of a document can not run scripts, it fails when the `sandbox` attribute of the frame is removed.
- CI (`.github/workflows/ci.yml`): lint, `npm test`, `git diff --exit-code -- dist` (the committed build must match the source), the example tests, the demo tests, on Node 22, 24, 26 (Ubuntu) and 26 (Windows).
- A bug fix comes with a test that fails without the fix. To check that a new test fails against the old code, build the old source (`git stash` or `git show <commit>:dist/index.js > dist/index.js`), run the test, then restore `dist/`.

### Examples

- `dist/` is committed. Both examples use the build in `dist/`, not the package from npm, so a source change only shows up in them after `npm run build`. Commit the rebuilt `dist/` together with the source change.
- Each example has its own `package.json` and lock file. The root ESLint config ignores `examples/`, the next.js example has its own `npm run lint` (without `eslint-config-next`, which blocks ESLint 10).
- `examples/simple-remark-example`: markdown mode (`mdx: false`), `npm run start` prints the result.
- `examples/next-js-app-dir-mdx`: MDX mode with Turbopack. Turbopack only accepts serializable options, so `next.config.mjs` references the plugins as strings (the path to `dist/index.js` and `'rehype-slug'`) and next.js loads their default exports. The dependencies of the plugin get resolved from the root `node_modules`, so the root needs an `npm install` too. Its config turns off `agentRules` and `experimental.agentUpgrade`: with one of them on, `next dev` creates an `AGENTS.md` file in the example.

### The demo page

`examples/demo` is the public demo page (https://chrisweb.github.io/remark-table-of-contents/), aligned with the pages of web-audio-api-player, waveform-visualizer and waveform-data-generator: the same layout and `demo.css` structure, with its own colors (blue and cyan, theirs are purple and yellow). `index.html`, `demo.css`, `demo.js`: no framework, no request to another server, no CSS nesting, `color-mix()` or `light-dark()` (the maintainer's iPhone runs iOS 16).

- The page runs the real plugin in the browser. `remark.js` is its pipeline (remark, remark-mdx, the plugin from `dist/`, remark-rehype, rehype-slug); `scripts/demo-build.js` copies the page into `.demo-build/` and bundles `remark.js` with esbuild into one file. The bundle uses the browser builds of some packages, so it does not run in Node.js: test it in a browser. The script also writes `LICENSES.txt`, the licenses of every package in the bundle.
- The page of the document is inside of a frame with `sandbox="allow-same-origin"`: the visitor's document can contain html, but scripts never run in it, and the page can still write into the frame and listen to its clicks. Never add `allow-scripts`.
- "Your code" follows the settings and leaves out the options that have their default value (`DEFAULTS` in `demo.js`): MDX shows the next.js configuration, markdown a remark script.
- The list that the plugin created gets marked (`data-toc`) in `remark.js`, so that the page can highlight it. The mark is not part of the document that "Document" shows.

`.github/workflows/demo.yml` publishes `.demo-build` on GitHub Pages on every push to `beta` (upload and publish are two jobs: a publish step right after the upload did not find the artifact). At the stable release it switches to `main`, together with the deployment branch of the `github-pages` environment in the repository settings.

## How the plugin works

The options get resolved once, when the plugin is added to a processor (`??`: an option that is `undefined` or `null` uses its default). The transformer then runs these steps on the mdast tree:

1. `findHeadings` first collects the footnote references (their order gives the footnote numbers), then visits all `heading` nodes. Every heading goes through `github-slugger`, also the ones outside of `minDepth` / `maxDepth`, because duplicates get numbered. A heading that already has `data.hProperties.id` keeps that id and does not go through the slugger.
2. `createList` builds the nested mdast lists recursively: the lowest heading depth of the document is the first level, a level that a heading skips gets an empty list item. `createLinkContent` clones the content of a heading for its link, without positions, footnote references and links (no link inside of a link).
3. Every paragraph that only contains the placeholder text gets replaced (`isPlaceholder`), whatever its parent is. Each placeholder gets its own nodes.
4. `createToc` wraps the list in a `<nav>` and a container element (default `<aside>`).

A document without headings in range has no toc: its placeholders get removed and nothing replaces them. Without a placeholder the tree stays unchanged.

### The ids have to match rehype-slug

The plugin never adds ids to headings. `rehype-slug` does that later, from the text of the html heading. `getText` therefore returns the text a heading is going to have as html, which differs from `mdast-util-to-string`: no alt text of images, no html tags, no code of MDX expressions, but the number of a footnote reference. JSX headings (`<h2>`) get no id from `rehype-slug` and are not in the toc.

### Two output modes

`createToc` has two code paths that have to create the same html:

- `mdx: true` (default): nested `mdxJsxFlowElement` nodes. `class` becomes `className`. The attribute values are not escaped, the JSX renderer does that.
- `mdx: false`: flat sibling `html` nodes (opening tags, the list, closing tags). Attribute names and values get escaped with `escape-goat`.

Both read the attributes through `createAttributes` (`false`, `null` and `undefined` remove an attribute, arrays get joined with spaces).

## Code style

ESLint enforces the style (`@stylistic`): 4 spaces, single quotes, no semicolons, one statement per line. Interface names start with an `I` (`IHtmlAttributes`). The source is linted with the type-aware `strictTypeChecked` rules, which do not allow non-null assertions.

## Releases

Every release follows these steps:

1. Make sure there is a ticket (a GitHub issue) that explains everything that is in the release.
2. Work on a ticket branch, never directly on `main`. Branch names are descriptive snake_case (`remake_dependencies_tests_ci`), commit messages start with the ticket number (`#3 add tests`).
3. Merge into `main` only when everything is fully tested, for a stable release. For a beta release, merge into the `beta` branch.
4. The user publishes the releases on npm manually: never run `npm publish` (a dry run is fine, it publishes nothing). A beta gets published with `npm publish --tag beta`, without the tag it would become `latest`. Prepare the publish and report: the branch is clean and at the commit that CI tested, lint and tests pass, `dist` matches the source, `npm whoami`, and the output of `npm publish --dry-run` (with `--tag beta` for a beta). Afterwards verify with `npm view remark-table-of-contents dist-tags`: npm needs a few minutes until a new version shows up, check again before reporting a problem.
5. After a release, publish a release note on GitHub with its releases tool (`gh release create`, the tags have no `v` prefix). The stable release also moves the demo page to `main` (`demo.yml`, the `github-pages` environment), and changes the install commands on the page (`demo.js`) and the README link in it from `@beta` and the `beta` branch to the stable ones.
6. When the stable release is done, mark the ticket as resolved, with a reference to the PR.

In the PR description, refer to the ticket with `refs #N`, not `closes #N`: GitHub closes a ticket as soon as a PR with `closes #N` gets merged into `main`, which is before the release is done.

Before a release, compare the new build with the published version on real documents: the output has to be identical, except for the intended changes.
