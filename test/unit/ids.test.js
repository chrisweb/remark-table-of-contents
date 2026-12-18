import assert from 'node:assert/strict'
import test from 'node:test'
import { markdownLinksAndIds, mdxLinksAndIds } from './helpers.js'

// The plugin creates the links of the toc, rehype-slug adds the ids to the
// headings afterwards. These tests run both and compare: "ids" are the ids
// that rehype-slug gave to all the headings of the document, "links" are
// the links of the toc.

// a plugin like the ones that add support for custom heading ids
const customHeadingId = () => (tree) => {
    for (const node of tree.children) {
        if (node.type === 'heading' && node.depth === 2) {
            node.data = { hProperties: { id: 'my-custom-id' } }
        }
    }
}

const cases = [
    {
        name: 'punctuation, upper case and unicode characters',
        source: '# Hello, World!\n\n## Ünïcödé and 日本語\n\n## C++ & C#? (yes)\n\n%toc%\n',
        ids: ['hello-world', 'ünïcödé-and-日本語', 'c--c-yes'],
        links: ['#hello-world', '#%C3%BCn%C3%AFc%C3%B6d%C3%A9-and-%E6%97%A5%E6%9C%AC%E8%AA%9E', '#c--c-yes'],
    },
    {
        name: 'headings with the same text get a number',
        source: '# a\n\n## a\n\n## a\n\n%toc%\n',
        ids: ['a', 'a-1', 'a-2'],
        links: ['#a', '#a-1', '#a-2'],
    },
    {
        name: 'a heading that minDepth excludes still counts for the numbers',
        source: '# foo\n\n## foo\n\n%toc%\n',
        options: { minDepth: 2 },
        ids: ['foo', 'foo-1'],
        links: ['#foo-1'],
    },
    {
        name: 'a heading that maxDepth excludes still counts for the numbers',
        source: '### foo\n\n## foo\n\n#### foo\n\n## foo\n\n%toc%\n',
        options: { maxDepth: 2 },
        ids: ['foo', 'foo-1', 'foo-2', 'foo-3'],
        links: ['#foo-1', '#foo-3'],
    },
    {
        name: 'emphasis, strong, inline code and strikethrough',
        source: '# a *b* **c** `d()` ~~e~~\n\n%toc%\n',
        ids: ['a-b-c-d-e'],
        links: ['#a-b-c-d-e'],
    },
    {
        name: 'links',
        source: '# see [the docs](https://example.com), [more][ref] and https://example.com\n\n%toc%\n\n[ref]: https://example.com\n',
        ids: ['see-the-docs-more-and-httpsexamplecom'],
        links: ['#see-the-docs-more-and-httpsexamplecom'],
    },
    {
        name: 'character references',
        source: '# AT&amp;T &copy; 2026\n\n%toc%\n',
        ids: ['att--2026'],
        links: ['#att--2026'],
    },
    {
        name: 'the alt text of an image is not part of the id',
        source: '# Logo ![my alt](image.png)\n\n## ![only an image](image.png)\n\n%toc%\n',
        ids: ['logo-', ''],
        links: ['#logo-', '#'],
    },
    {
        name: 'the number of a footnote is part of the id',
        source: 'text[^a]\n\n# One[^b]\n\n## Two[^a]\n\n## Three[^c] and[^b]\n\n%toc%\n\n[^a]: a\n\n[^b]: b\n\n[^c]: c\n',
        ids: ['one2', 'two1', 'three3-and2', 'footnote-label'],
        links: ['#one2', '#two1', '#three3-and2'],
    },
    {
        name: 'a setext heading with line breaks',
        source: 'a\nb\\\nc\n===\n\n%toc%\n',
        ids: ['abc'],
        links: ['#abc'],
    },
    {
        name: 'a heading that already has an id keeps it',
        source: '# a\n\n## b\n\n## my custom id\n\n%toc%\n',
        remarkPlugins: [customHeadingId],
        ids: ['a', 'my-custom-id', 'my-custom-id'],
        links: ['#a', '#my-custom-id', '#my-custom-id'],
    },
    {
        name: 'inline html is not part of the id',
        only: 'markdown',
        source: '# Hello <b>world</b> <!-- comment -->\n\n%toc%\n',
        ids: ['hello-world-'],
        links: ['#hello-world-'],
    },
    {
        name: 'the text of a jsx element is part of the id',
        only: 'mdx',
        source: '# Hello <b>world</b> <Badge text="new" />\n\n%toc%\n',
        ids: ['hello-world-'],
        links: ['#hello-world-'],
    },
    {
        name: 'the source code of an expression is not part of the id',
        only: 'mdx',
        source: '# Hello {1 + 1} {/* comment */}\n\n%toc%\n',
        ids: ['hello--'],
        links: ['#hello--'],
    },
]

for (const { name, only, source, options, remarkPlugins, ids, links } of cases) {
    if (only !== 'mdx') {
        await test(`markdown: ${name}`, async () => {
            const actual = await markdownLinksAndIds(source, options, remarkPlugins)

            assert.deepEqual(actual, { ids, links })
        })
    }
    if (only !== 'markdown') {
        await test(`MDX: ${name}`, async () => {
            const actual = await mdxLinksAndIds(source, options, remarkPlugins)

            assert.deepEqual(actual, { ids, links })
        })
    }
}
