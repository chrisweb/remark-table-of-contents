[![npm version](https://img.shields.io/npm/v/remark-table-of-contents.svg?style=flat)](https://www.npmjs.com/package/remark-table-of-contents)
[![npm beta version](https://img.shields.io/npm/v/remark-table-of-contents/beta?style=flat)](https://www.npmjs.com/package/remark-table-of-contents)
[![GitHub license](https://img.shields.io/github/license/chrisweb/remark-table-of-contents?style=flat)](https://github.com/chrisweb/remark-table-of-contents/blob/main/LICENSE)

# remark-table-of-contents

> [!IMPORTANT]  
> Are you upgrading from v2? Then have a look at the [migrating from v2 to v3](#migrating-from-v2-to-v3) chapter

A [remark](https://github.com/remarkjs/remark) plugin that creates a **table of contents** (toc) from the headings of a markdown or MDX document. You put a placeholder (`%toc%`) where the table of contents should be, and the plugin replaces it with a list of links to your headings.

- **Markdown and MDX**: it works with remark and with MDX, for example in a next.js project (with Turbopack or with webpack).
- **Zero configuration**: every [option](#options) has a default. You only set what you want to change: which heading levels are in the list, the elements around the list and their attributes, an ordered or an unordered list.
- **Links that work**: the links of the table of contents are the same as the IDs that [rehype-slug](https://github.com/rehypejs/rehype-slug) gives to your headings, also when two headings have the same text, or when a heading has an image or a footnote.
- **Tested**: unit tests with a coverage of 100%, and the next.js example and the demo page get tested in a real browser. TypeScript types are included.

**Try it:** the [demo page](https://chrisweb.github.io/remark-table-of-contents/) runs the plugin in your browser. Type a document, change the options and copy the code for your project.

## Install

```shell
npm i remark-table-of-contents --save-exact
```

Version 3 is currently a beta version, to install it use:

```shell
npm i remark-table-of-contents@beta --save-exact
```

The plugin creates the links of the table of contents, it does not add IDs to your headings. I recommend that you also install these two plugins:

- [rehype-slug](https://www.npmjs.com/package/rehype-slug) adds an ID to every heading that has none, the links of the table of contents need them (more about it in [IDs of the headings](#ids-of-the-headings))
- [rehype-autolink-headings](https://www.npmjs.com/package/rehype-autolink-headings) adds a link to every heading, so that people can click on a heading and share the address of a chapter

## Usage

Add the plugin to your remark (or MDX) plugins, and put the placeholder `%toc%` in your document, where you want the table of contents to be:

```js
import { remark } from 'remark'
import { remarkTableOfContents } from 'remark-table-of-contents'

const markdown = `# Hello World!

## foo

%toc%
`

const file = await remark()
    .use(remarkTableOfContents, { mdx: false })
    .process(markdown)

console.log(String(file))
```

which prints:

```md
# Hello World!

## foo

<aside>

<nav>

* [Hello World!](#hello-world)
  * [foo](#foo)

</nav>

</aside>
```

- By default the plugin creates elements for **MDX**. If your content is markdown, then set the `mdx` [option](#options) to `false`, like the code above does.
- The plugin has a named export (`remarkTableOfContents`) and a default export, and it exports the types of its options (`IRemarkTableOfContentsOptions`).
- The [examples](#examples) have a full remark setup and a next.js (MDX) setup.

> [!NOTE]  
> Markdown only: the `<aside>` and the `<nav>` elements are html inside of markdown. If you convert your markdown to html with [remark-rehype](https://www.npmjs.com/package/remark-rehype), then set its `allowDangerousHtml` option to `true` and add [rehype-raw](https://www.npmjs.com/package/rehype-raw), else remark-rehype removes both elements and only the list is in your html. Another solution is to turn both elements off with the `hasContainer` and `hasNav` options.

## Next.js and MDX

This setup is for the next.js **App Router** with [@next/mdx](https://www.npmjs.com/package/@next/mdx) (see the [next.js MDX guide](https://nextjs.org/docs/app/guides/mdx)). All the code is in [examples/next-js-app-dir-mdx](./examples/next-js-app-dir-mdx/README.md).

[Install](#install) **remark-table-of-contents** and rehype-slug, then add both plugins to the MDX configuration in your `next.config.mjs`:

```js
import createMDX from '@next/mdx'

const withMDX = createMDX({
    extension: /\.mdx?$/,
    options: {
        remarkPlugins: [
            ['remark-table-of-contents', {
                containerAttributes: {
                    id: 'myCustomId',
                    class: ['myFirstCssClass', 'mySecondCssClass'],
                },
                navAttributes: {
                    'aria-label': 'table of contents',
                },
            }],
        ],
        rehypePlugins: [
            'rehype-slug',
        ],
    },
})

/** @type {import('next').NextConfig} */
const nextConfig = {
    pageExtensions: ['ts', 'tsx', 'js', 'jsx', 'md', 'mdx'],
}

export default withMDX(nextConfig)
```

> [!NOTE]  
> Turbopack is the default bundler of next.js (since version 16). It needs a configuration that is serializable, this is why the plugins are strings (the names of the packages) and not imports. Next.js then loads the default export of each package, which remark-table-of-contents has since version 3. I wrote a tutorial about [MDX plugins and Turbopack](https://chris.lu/web_development/tutorials/next-js-16-turbopack-mdx-plugins) that has more details.

The options of this example add an ID and two classes to the container (the `<aside>` element) and a label to the `<nav>` element. You can use them for your own css, for example to put the table of contents on the right side of the page:

```css
#myCustomId {
    position: absolute;
    top: 20px;
    right: 20px;
}
```

or to remove the bullets of the list:

```css
#myCustomId ul {
    list-style: none;
}
```

Then create an MDX document, for example `app/articles/page.mdx`, with some headings and the placeholder:

```md
<article>

# Hello World!

## foo

## bar

### baz

%toc%

</article>
```

The html of the page will then look like this (the IDs of the headings got added by rehype-slug):

```html
<article>
    <h1 id="hello-world">Hello World!</h1>
    <h2 id="foo">foo</h2>
    <h2 id="bar">bar</h2>
    <h3 id="baz">baz</h3>
    <aside id="myCustomId" class="myFirstCssClass mySecondCssClass">
        <nav aria-label="table of contents">
            <ul>
                <li>
                    <a href="#hello-world">Hello World!</a>
                    <ul>
                        <li><a href="#foo">foo</a></li>
                        <li>
                            <a href="#bar">bar</a>
                            <ul>
                                <li><a href="#baz">baz</a></li>
                            </ul>
                        </li>
                    </ul>
                </li>
            </ul>
        </nav>
    </aside>
</article>
```

If you use webpack (`next dev --webpack` and `next build --webpack`), you can also import the plugin and add the function to the configuration:

```js
import createMDX from '@next/mdx'
import { remarkTableOfContents } from 'remark-table-of-contents'

const withMDX = createMDX({
    extension: /\.mdx?$/,
    options: {
        remarkPlugins: [[remarkTableOfContents, { maxDepth: 3 }]],
    },
})
```

## Options

All the options are optional.

| Option | Type | Default | What it does |
| --- | --- | --- | --- |
| `mdx` | `boolean` | `true` | Leave it on if your content is MDX, set it to `false` if it is markdown |
| `placeholder` | `string` | `'%toc%'` | The text in your document that gets replaced by the table of contents |
| `minDepth` | `number` | `1` | The first heading level of the list: `2` leaves out the `<h1>` headings |
| `maxDepth` | `number` | `6` | The last heading level of the list: `4` leaves out the `<h5>` and `<h6>` headings |
| `isListOrdered` | `boolean` | `false` | An ordered list (`<ol>`) instead of an unordered list (`<ul>`) |
| `hasContainer` | `boolean` | `true` | Puts the list into a container element, set it to `false` to have no container |
| `containerTagName` | `string` | `'aside'` | The element of the container: a `div`, a `section`, ... With MDX it can also be the name of one of your components |
| `containerAttributes` | `object` | `{}` | The attributes of the container, see [attributes](#attributes) |
| `hasNav` | `boolean` | `true` | Puts the list into a `<nav>` element, set it to `false` to have no nav element |
| `navAttributes` | `object` | `{}` | The attributes of the `<nav>` element, see [attributes](#attributes) |

### Attributes

`containerAttributes` and `navAttributes` are objects. The keys are the names of the attributes, the values are their values:

```js
{
    id: 'my-toc',
    class: ['first', 'second'],
    'aria-label': 'table of contents',
    'data-level': 2,
}
```

A value can be a string, a number, an array of strings (for example a list of classes) or `true`. An attribute that is `false`, `null` or `undefined` does not get added.

With MDX the attributes become JSX attributes. The plugin renames `class` to `className`, for other attributes use the name that your JSX runtime expects (React wants `tabIndex`, not `tabindex`).

### The placeholder

- The placeholder has to be alone in its paragraph, with an empty line before and after it.
- It can be anywhere in your document, also inside of an html element (or a JSX element), a blockquote or a list item.
- If a document has several placeholders, then each one gets replaced by a table of contents.
- If a document has no headings (or no headings between `minDepth` and `maxDepth`), then the placeholder gets removed: there is nothing to display.
- To display the placeholder as text, write it as inline code (`` `%toc%` ``).

### The levels of the list

The lowest heading level of your document is the first level of the list. If your document starts with an `<h3>` and has no `<h1>` and `<h2>`, then the `<h3>` headings are the first level. If a heading skips a level (an `<h4>` that comes right after an `<h2>`), then the list has an empty item for the level that is missing.

## IDs of the headings

This plugin creates the links of the table of contents, but it does not add IDs to the headings. This is what [rehype-slug](https://www.npmjs.com/package/rehype-slug) does, at a later moment, when the markdown got converted to html. Both use [github-slugger](https://www.npmjs.com/package/github-slugger), and the plugin makes sure that its links are the same as the IDs of rehype-slug:

- If several headings have the same text, then rehype-slug adds a number to the ID of the second one (`#foo`, `#foo-1`). The plugin counts all the headings of the document, also the ones that are not in the table of contents because of the `minDepth` and `maxDepth` options.
- The ID only contains the text of a heading. The alt text of an image, html tags and the code of MDX expressions are not part of it, the number of a footnote is.
- If another plugin sets an ID for a heading (in `data.hProperties.id`, plugins that add support for custom heading IDs do this) and it runs before this plugin, then the link uses that ID.

> [!NOTE]  
> Headings that are written as html or JSX (`<h2>title</h2>`) are not in the table of contents, only markdown headings are. Adding them is an idea for a future version ([#19](https://github.com/chrisweb/remark-table-of-contents/issues/19)).

## Examples

- The [demo page](https://chrisweb.github.io/remark-table-of-contents/), to try the plugin in your browser. Its source is in [examples/demo](examples/demo).
- The [remark example](./examples/simple-remark-example/README.md): a script that uses remark to add a table of contents to a markdown document (with the `mdx` option set to `false`) and prints the result.
- The [next.js example](./examples/next-js-app-dir-mdx/README.md): a next.js project with the App Router, @next/mdx, Turbopack and rehype-slug, the setup of the [Next.js and MDX](#nextjs-and-mdx) chapter.
- My blog uses the plugin, for example for the pages of the [web development](https://chris.lu/web_development) section.
- My [Next.js static first MDX starterkit](https://chris.lu/web_development/tutorials/next-js-static-first-mdx-starterkit) tutorial has a page about the [table of contents plugin](https://chris.lu/web_development/tutorials/next-js-static-first-mdx-starterkit/table-of-contents-plugin). Its chapter [Highlight the toc link to the current heading](https://chris.lu/web_development/tutorials/next-js-static-first-mdx-starterkit/table-of-contents-plugin#highlight-the-toc-link-to-the-current-heading) shows how to highlight the link of the heading that is currently visible, with a React hook and a React component.

## Migrating from v2 to v3

Version 3 has no new options and no options got removed. For most projects the update needs no changes, but here is what is different. Each change has a ticket that explains the context, how to reproduce it and what it means for your project:

- **Default export**: the plugin now has a default export (the named export `remarkTableOfContents` is still there), so that tools which load plugins by their name can use it, like next.js with Turbopack. If you have a wrapper file that only exists to re-export the plugin as default, then you can remove it (see [Next.js and MDX](#nextjs-and-mdx)). ([#15](https://github.com/chrisweb/remark-table-of-contents/issues/15))
- **Links that were broken now work**: the IDs of the links are the same as the ones of rehype-slug (see [IDs of the headings](#ids-of-the-headings)). In version 2 the link of a heading was wrong if a heading with the same text got excluded by `minDepth` or `maxDepth`, if the heading had an image, inline html, an MDX expression or a footnote, or if the heading already had an ID. ([#11](https://github.com/chrisweb/remark-table-of-contents/issues/11))
- **Placeholders**: a placeholder inside of a blockquote or a list item now gets replaced (version 2 ignored it), and if a document has several placeholders then all of them get replaced (version 2 only replaced one). To display the placeholder as text, write it as inline code (`` `%toc%` ``). ([#12](https://github.com/chrisweb/remark-table-of-contents/issues/12))
- A paragraph only is a placeholder if it has no other content. Version 2 also replaced a paragraph like `%toc%**some text**`, and its text got lost. ([#12](https://github.com/chrisweb/remark-table-of-contents/issues/12))
- If a document has no headings (or no headings between `minDepth` and `maxDepth`), then the placeholder gets removed. In version 2 the text `%toc%` stayed on the page. ([#12](https://github.com/chrisweb/remark-table-of-contents/issues/12))
- **Attributes**: numbers now work (`'data-level': 2`, in version 2 the value was empty). With MDX the values do not get escaped a second time anymore (`'aria-label': 'Q&A'` was displayed as `Q&amp;A`). The types allow `null` and `undefined`. ([#13](https://github.com/chrisweb/remark-table-of-contents/issues/13))
- An option that is `undefined` now uses its default value (in version 2 it could disable the table of contents). ([#14](https://github.com/chrisweb/remark-table-of-contents/issues/14))
- `processSync()` now works, the plugin is not async anymore. ([#14](https://github.com/chrisweb/remark-table-of-contents/issues/14))
- **TypeScript**: `use(remarkTableOfContents, options)` now checks the types of the options. With the types of version 2 it was an error to pass options. ([#14](https://github.com/chrisweb/remark-table-of-contents/issues/14))
- The tree that the plugin creates has no circular references anymore (the lists of the table of contents had a `parent` property), which means that `JSON.stringify()` works. ([#14](https://github.com/chrisweb/remark-table-of-contents/issues/14))
- The package has an `exports` field: only `remark-table-of-contents` itself can be imported, not files inside of the package ([#15](https://github.com/chrisweb/remark-table-of-contents/issues/15)). And it has fewer dependencies, 5 instead of 10.

## Development

```shell
npm i                     # install the dependencies
npm run lint              # ESLint
npm run build             # build the plugin into dist/
npm test                  # build, type check and unit tests (the coverage has to be 100%)
```

The examples and the demo page have tests too, the next.js example and the demo page get tested in a real browser:

```shell
npm run example-install   # once: install the dependencies of the examples
npx playwright install chromium   # once: the browser of Playwright
npm run test-example      # the remark example and the next.js example
npm run test-demo         # the demo page
```

## Changelog

See the [releases page on GitHub](https://github.com/chrisweb/remark-table-of-contents/releases).

## Bugs and feedback

If you find a bug, please open an issue on the [issues page](https://github.com/chrisweb/remark-table-of-contents/issues). Describe what you encountered as well as you can, and if possible add the markdown or MDX content and the code that you used. I or a contributor will look into it asap.

If you have an idea to improve this project, please use the ["NEW Feature Request"](https://github.com/chrisweb/remark-table-of-contents/issues/new/choose) issue template. For any other feedback there are the [discussions](https://github.com/chrisweb/remark-table-of-contents/discussions) of this repository.

The ideas for future versions are tickets too, they have the label [enhancement](https://github.com/chrisweb/remark-table-of-contents/issues?q=is%3Aissue+is%3Aopen+label%3Aenhancement). Comments and votes (👍) on them are welcome.

## Contributing

PRs are welcome 😉

To get started, please check out the [CONTRIBUTING.md](CONTRIBUTING.md) guide of this project.

## Note to self: publish package on npmjs.com

Login to npmjs.com (`npm whoami` tells you if you are already logged in):

`npm login`

!!! Before using the next commands, ensure the version of the package in the package.json has been updated.

Do a dry run first. It publishes nothing, it prints the name, the version, the tag and the files of the package:

`npm publish --dry-run`

Publish a new version on npmjs:

`npm publish`

A beta version (for example 3.0.0-beta.0) has to be published with the beta tag, without the tag it would become the version that `npm i remark-table-of-contents` installs:

`npm publish --dry-run --tag beta`

`npm publish --tag beta`

Then verify the tags, `latest` has to be the stable version (npm needs a few minutes until it shows a new version):

`npm view remark-table-of-contents dist-tags`

## License

This project is licensed under the MIT License, see the [LICENSE](LICENSE) file for details.
