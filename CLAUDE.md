# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A published npm package (ESM only): a remark plugin that builds a table of contents from a document's headings and inserts it where a placeholder paragraph (default `%toc%`) appears. The whole plugin is `src/index.ts`, with one named export, `remarkTableOfContents`, plus its option types. All options and their defaults are documented in `README.md`; keep that list in sync when changing `IRemarkTableOfContentsOptions`.

## Commands

```shell
npm run lint       # eslint, warnings fail it (the examples are ignored)
npm run typecheck  # type check only, without touching dist/
npm run build      # esbuild to dist/index.js, then tsc for dist/index.d.ts
npm run types      # only regenerate the .d.ts
```

There is no test suite. Verify changes by building and running an example:

```shell
# markdown mode (mdx: false), prints the resulting markdown to the terminal
cd examples/simple-remark-example && npm i && npm run start

# MDX mode, Next.js app router on http://localhost:3000
cd examples/next-js-app-dir-mdx && npm i && npm run dev
```

- `dist/` is committed and both examples import `../../dist/index.js`, so source changes have no effect in the examples until you run `npm run build`. Commit the rebuilt `dist/` together with the source change.
- Each example has its own `package.json` and lock file, and the root eslint config ignores `examples/`. The Next.js example has its own `npm run lint`, it does not use `eslint-config-next` because that blocks ESLint 10.
- The Next.js example must run on webpack (`--webpack` in its scripts) with `mdxRs: false`, because the plugin is passed to `@next/mdx` as a JavaScript function. Turbopack (the Next.js default) only accepts plugins referenced by name, which needs a default export the plugin does not have.

### Updating dependencies

Never use `npm audit fix`, `overrides` or lock-file-only changes. Bump the versions in `package.json` and run `npm install`. If an advisory remains in an indirect package, report which dependency pulls it in. An update always includes both examples.

Dev dependencies and the examples use exact versions. The runtime `dependencies` keep `^` ranges, so that users of the plugin can share those packages with their other remark plugins.

TypeScript stays on 6.0.x until `typescript-eslint` supports version 7 (its peer dependency is `typescript <6.1.0`).

## How the plugin works

The transformer runs these steps on the mdast tree:

1. `findHeadings` collects markdown `heading` nodes between `minDepth` and `maxDepth` and creates their ids with `github-slugger`. The plugin never adds ids to the headings themselves: it relies on `rehype-slug` (which uses the same slugger) producing matching ids later. JSX headings such as `<h2>` in MDX are not found.
2. `mdxToc` shifts depths so the shallowest heading becomes depth 1, then builds nested mdast lists, adding empty list items when a heading skips levels. `all` / `one` (copied from `mdast-util-toc`) clone the heading content and strip links and footnote references, so there are no nested links.
3. `findPlaceholderParent` locates the placeholder. It is only supported directly under the root or directly inside an MDX JSX element (`mdxJsxFlowElement`), not in blockquotes, lists and so on.
4. The placeholder paragraph is replaced by the list, optionally wrapped in a `<nav>` and a container element (default `<aside>`).

If there are no matching headings, no placeholder, or the container tag name is invalid, the tree is silently left unchanged.

The wrapping step has two separate code paths that need to stay equivalent:

- `mdx: true` (default) creates nested `mdxJsxFlowElement` nodes, and renames the `class` attribute to `className`.
- `mdx: false` pushes flat sibling `html` nodes: opening tags, the list, then closing tags.

Attributes for both paths go through `sanitizeAttributes` first.

## Code style

ESLint enforces single quotes, no semicolons, and an `I` prefix for interface names (`IHtmlAttributes`). The code uses 4 space indentation.

## Contributing conventions

From `CONTRIBUTING.md`: run lint, then build, before committing. If a commit relates to a GitHub issue, start its message with `#ISSUE_NUMBER`.
