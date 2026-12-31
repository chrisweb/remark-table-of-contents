[![npm version](https://img.shields.io/npm/v/remark-table-of-contents.svg?style=flat)](https://www.npmjs.com/package/remark-table-of-contents)
[![GitHub license](https://img.shields.io/github/license/chrisweb/remark-table-of-contents?style=flat)](https://github.com/chrisweb/remark-table-of-contents/blob/main/LICENSE)

# remark-table-of-contents

> [!IMPORTANT]  
> Are you upgrading from v2? Then have a look at the [migrating from v2 to v3](#migrating-from-v2-to-v3) chapter

remark plugin that generates a **table of contents** (toc) based on the headings in your document, the toc then gets inserted in your markdown or mdx documents via a placeholder

**Try it:** the [demo page](https://chrisweb.github.io/remark-table-of-contents/) runs the plugin in your browser, type a document, change the options and copy the code for your project

> [!NOTE]  
> works with pure markdown as well as MDX, it gets tested with remark and with next.js 16 (see the [examples](#examples) for demos)

this is a zero configuration package as all [options](#options) have defaults, but you can use them if you wish to modify default behavior, like for example by default the table of contents (toc) headings list is surrounded by an `<aside></aside>` html element and inside of it there is a `<nav></nav>` html element which you can disable via the options if that's what you prefer, you can also use the options to rename the container and you can use them to add attributes to the container and the nav element, check out the [options section](#options) below for a full list of available options

> [!NOTE]  
> if you use this plugin, it is highly recommended that you also use [rehype-slug](https://www.npmjs.com/package/rehype-slug) to add unique IDs to all headings which don't already have one (it uses [github-slugger](https://www.npmjs.com/package/github-slugger) under the hood) and also [rehype-autolink-headings](https://www.npmjs.com/package/rehype-autolink-headings) which is another rehype plugin that will automatically add links to your headings back to themselves (to create the feature you often see on blogs or in documentations, that allows you to click on a heading which turns the browser URL into a URL containing the heading ID and then you can copy the URL from the browser to share with someone)

the links of the table of contents use the same IDs as the ones rehype-slug creates, the chapter [IDs of the headings](#ids-of-the-headings) has more details

## installation

```shell
npm i remark-table-of-contents --save-exact
```

version 3 is currently a beta version, to install it use:

```shell
npm i remark-table-of-contents@beta --save-exact
```

## usage

add the plugin to your remark (or MDX) plugins and put the placeholder `%toc%` in your document, where you want the table of contents to be:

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

* by default the plugin creates elements for **MDX**, if your content is markdown then set the `mdx` [option](#options) to `false` (like the code above does)
* the plugin has a named export (`remarkTableOfContents`) and a default export, and it exports the types of its options (`IRemarkTableOfContentsOptions`)
* the [examples](#examples) have a full remark setup and a next.js (MDX) setup

> [!NOTE]  
> markdown only: the `<aside>` and the `<nav>` elements are html inside of markdown, if you convert your markdown to html with [remark-rehype](https://www.npmjs.com/package/remark-rehype), then set its `allowDangerousHtml` option to `true` and add [rehype-raw](https://www.npmjs.com/package/rehype-raw), else remark-rehype removes both elements and only the list is in your html (another solution is to disable both elements with the `hasContainer` and `hasNav` options)

## demo

On the **[demo page](https://chrisweb.github.io/remark-table-of-contents/)** you can try the plugin in your browser: you type a markdown or MDX document and see the page with its table of contents, every option of the plugin has a setting, and the code for the settings you chose is ready to copy (its source is in [examples/demo](examples/demo))

You can now see a live demo of this plugin on my blog, especially in my web_development [chris.lu/web_development](https://chris.lu/web_development) section

I also published a [Next.js static first MDX starterkit](https://chris.lu/web_development/tutorials/next-js-static-first-mdx-starterkit) tutorial on my blog, the [table of contents (TOC) plugin](https://chris.lu/web_development/tutorials/next-js-static-first-mdx-starterkit/table-of-contents-plugin) page is about how to use **remark-table-of-contents** with **next.js**

In the chapter [Highlight the toc link to the current heading](https://chris.lu/web_development/tutorials/next-js-static-first-mdx-starterkit/table-of-contents-plugin#highlight-the-toc-link-to-the-current-heading) I have an example of how to highlight the table of contents link that corresponds to the heading that is currently visible, by creating a React hook and a React component

## examples

### remark example

This is a pure **markdown** example, in the example we use remark to parse a markdown document and add remark-table-of-contents as plugin, then we print out the result

> [!TIP]  
> when using the remark-table-of-contents plugin and your content is **markdown** (so when it is NOT MDX), you need to set the option **mdx** to **false** which is what this example does, for a full list of options check out the [options section](#options) below

check out the [readme of the remark example](./examples/simple-remark-example/README.md) for more details about this example, all the source code is located in `examples/simple-remark-example/`

### example using next.js with @next/mdx

> [!NOTE]  
> you will find a README with more details as well as all the source code I mention below, in the [examples/next-js-app-dir-mdx/](./examples/next-js-app-dir-mdx/README.md) directory

This [next.js MDX](https://nextjs.org/docs/app/guides/mdx) example uses the next.js **App Router** with [@next/mdx](https://www.npmjs.com/package/@next/mdx)

To use this plugin with @next/mdx you first need to [install](#installation) the **remark-table-of-contents** plugin, and I recommend that you also install [rehype-slug](https://www.npmjs.com/package/rehype-slug), it adds the IDs to the headings that the links of the table of contents need

Then edit your `next.config.mjs` file and add the plugins to the MDX configuration:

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
> Turbopack is the default bundler of next.js (since version 16), it needs a configuration that is serializable, this is why the plugins are strings (the names of the packages) and not imports, next.js then loads the default export of each package (remark-table-of-contents has a default export since version 3), I wrote a tutorial about [MDX plugins and Turbopack](https://chris.lu/web_development/tutorials/next-js-16-turbopack-mdx-plugins) that has more details

> [!NOTE]  
> I have customized the (aside) container element by adding some attributes, for a full list of options check out the [options section](#options) below

As you can see we added an ID as well as classes to the **aside** container, you can then use those to apply your own custom css rules to table of contents, for example you might want to position it on the right and make it "sticky" so it won't move even when the user scrolls down, then you could add some css like this:

```css
#myCustomId {
    position: absolute;
    top: 20px;
    right: 20px;
}
```

or maybe you want to remove the default list styling, using custom css like so:

```css
#myCustomId ul {
    list-style: none;
}
```

then create an mdx document, for example `app/articles/page.mdx` and add some content with headings and the **table of contents placeholder** (put the placeholder in the document, where you want the toc to be displayed, can be anywhere you want):

```md
<article>

# Hello World!

## foo

## bar

### baz

%toc%

</article>
```

> [!NOTE]  
> you can put the toc wherever you want (also inside of an html element, a blockquote or a list item) and you can change the placeholder via the plugin options if you prefer some other string instead of the default one, the placeholder has to be alone in its paragraph (with an empty line before and after it), if a document has several placeholders then each one gets replaced by a toc, and if a document has no headings then the placeholder gets removed (there is no toc to display)

the html of the page will then look like this (the IDs of the headings got added by rehype-slug):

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

If you use webpack (`next dev --webpack` and `next build --webpack`) you can also import the plugin and add the function to the configuration:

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

## options

`options` (optional)

all options have default values which for most use cases should be enough, meaning there is zero configuration to do, unless you want to customize something

* `mdx` (`boolean`, default: true) if you use mdx-js leave it to true, if you use markdown set it to false
* `containerTagName` (`string`, default: 'aside') choose an element for the container that is around the toc, can be any html element you want, a `div`, a `section` ... (if you use MDX it can also be the name of one of your components)
* `hasContainer` (`boolean`, default: true) by default the toc is in a container (by default it is an `<aside>` element, see the `containerTagName` option), set to false to not use a container
* `containerAttributes` (`object`, default {}) an object, where the keys are the attribute names and the values are the attribute values, allows you for example to add an `id` html attribute or a `class` attribute where the value is an array of class names, a value can be a string, a number, an array of strings or `true`, an attribute that is `false`, `null` or `undefined` does not get added
* `hasNav` (`boolean`, default: true) by default the toc is inside a `<nav>` element, set to false to not use the nav element
* `navAttributes` (`object`, default {}) an object, where the keys are the attribute names and the values are the attribute values, same as the `containerAttributes` but for the `<nav>` element
* `placeholder` (`string`, default '%toc%') the placeholder that you insert into your markdown / MDX and that will get replaced by the toc
* `minDepth` (`number`, default 1) the minimum depth to include in the table of contents, set it for example to 2, if you want to exclude the heading with a depth of 1 (`<h1>`)
* `maxDepth` (`number`, default 6) the maximum depth to include in the table of contents, set it for example to 4, then all headings that have a depth of 5 or 6 will get excluded from the table of contents list
* `isListOrdered` (`boolean`, default false) use an ordered list `<ol>` or an unordered list `<ul>`

> [!NOTE]  
> the lowest heading depth of your document is the first level of the list (if your document starts with a `<h3>` and has no `<h1>` and `<h2>`, then the `<h3>` headings are the first level), and if a heading skips a level (a `<h4>` that comes right after a `<h2>`) then the list has an empty item for the level that is missing

## IDs of the headings

this plugin creates the links of the table of contents, but it does not add IDs to the headings, this is what [rehype-slug](https://www.npmjs.com/package/rehype-slug) does (at a later moment, when the markdown got converted to html), both use [github-slugger](https://www.npmjs.com/package/github-slugger) and the plugin makes sure that its links are the same as the IDs of rehype-slug:

* if several headings have the same text, then rehype-slug adds a number to the ID of the second one (`#foo`, `#foo-1`), the plugin counts all the headings of the document, also the ones that are not in the toc because of the `minDepth` and `maxDepth` options
* the ID only contains the text of a heading: the alt text of an image, html tags and the code of MDX expressions are not part of it, the number of a footnote is
* if another plugin sets an ID for a heading (in `data.hProperties.id`, plugins that add support for custom heading IDs do this) and it runs before this plugin, then the link uses that ID

> [!NOTE]  
> headings that are written as html or jsx (`<h2>title</h2>`) are not in the table of contents, only markdown headings are

## migrating from v2 to v3

version 3 has no new options and no options got removed, for most projects the update needs no changes, but here is what is different:

* **default export**: the plugin now has a default export (the named export `remarkTableOfContents` is still there), which means that tools which load plugins by their name can use it, like next.js with Turbopack, if you have a wrapper file that only exists to re-export the plugin as default, then you can remove it (see the [next.js example](#example-using-nextjs-with-nextmdx))
* **links that were broken now work**: the IDs of the links are the same as the ones of rehype-slug (see [IDs of the headings](#ids-of-the-headings)), in version 2 the link of a heading was wrong if a heading with the same text got excluded by `minDepth` or `maxDepth`, if the heading had an image, inline html, an MDX expression or a footnote, or if the heading already had an ID
* **placeholders**: a placeholder inside of a blockquote or a list item now gets replaced (version 2 ignored it), and if a document has several placeholders then all of them get replaced (version 2 only replaced one), if you want to display the placeholder as text, write it as inline code (`` `%toc%` ``)
* a paragraph only is a placeholder if it has no other content, version 2 also replaced a paragraph like `%toc%**some text**` (and its text got lost)
* if a document has no headings (or no headings between `minDepth` and `maxDepth`) then the placeholder gets removed, in version 2 the text `%toc%` stayed on the page
* **attributes**: numbers now work (`tabindex: 0`, in version 2 the value was empty), with MDX the values do not get escaped a second time anymore (`'aria-label': 'Q&A'` was displayed as `Q&amp;A`), the types allow `null` and `undefined`
* an option that is `undefined` now uses its default value (in version 2 it could disable the toc)
* `processSync()` now works (the plugin is not async anymore)
* **TypeScript**: `use(remarkTableOfContents, options)` now checks the types of the options (with the types of version 2 it was an error to pass options)
* the tree that the plugin creates has no circular references anymore (the lists of the toc had a `parent` property), which means that `JSON.stringify()` works
* the package has an `exports` field, only `remark-table-of-contents` itself can be imported (not files inside of the package), and it has fewer dependencies (5 instead of 10)

## TODOs

* also search for h1-h6 (jsx) if the mode is mdx
* would it be possible to autodetect if content is pure markdown or MDX instead of having an option the user needs to set manually if it is not mdx
* should we add an option to disable the internal use of github slugger for users that don't want it

## changelog

see the [releases page on github](https://github.com/chrisweb/remark-table-of-contents/releases)

## bugs

if you find a bug, please open an issue in the [remark-table-of-contents issues page on github](https://github.com/chrisweb/remark-table-of-contents/issues), try to describe the bug you encountered as best as you can and if possible add some examples of the markdown / mdx content or code that you used when you found the bug, I or a contributor will try to look into it asap

## feedback

If you have an idea to improve this project please use the ["NEW Feature Request"](https://github.com/chrisweb/remark-table-of-contents/issues/new/choose) issue template or if you have any feedback about this package you may want to use the [discussions tool of this repository](https://github.com/chrisweb/remark-table-of-contents/discussions)

## contributing

PRs are welcome 😉

To get started, please check out the [CONTRIBUTING.md](CONTRIBUTING.md) guide of this project

## note to self: publish package on npmjs.com

login to npmjs.com (`npm whoami` tells you if you are already logged in)

`npm login`

!!! before using the next commands ensure the version of your package in the package.json has been updated

do a dry run first, it publishes nothing, it prints the name, the version, the tag and the files of the package

`npm publish --dry-run`

publish a new version on npmjs

`npm publish`

a beta version (for example 3.0.0-beta.0) has to be published with the beta tag, without the tag it would become the version that `npm i remark-table-of-contents` installs

`npm publish --dry-run --tag beta`

`npm publish --tag beta`

then verify the tags, `latest` has to be the stable version (npm needs a few minutes until it shows a new version)

`npm view remark-table-of-contents dist-tags`

## license

this project is licensed under the MIT License, see the [LICENSE](LICENSE) file for details
