import assert from 'node:assert/strict'
import test from 'node:test'
import { markdownToHtml, markdownToMarkdown, mdxToHtml, mdxToMdx } from './helpers.js'

// the list of the toc only, without the container and the nav element
const toc = async (source, options) => {
    return markdownToMarkdown(source, { hasContainer: false, hasNav: false, ...options })
}

await test('creates a nested list out of the headings', async () => {
    const actual = await toc('# Hello World!\n\n## foo\n\n## bar\n\n### baz\n\n%toc%\n')

    assert.equal(actual, `# Hello World!

## foo

## bar

### baz

* [Hello World!](#hello-world)
  * [foo](#foo)
  * [bar](#bar)
    * [baz](#baz)
`)
})

await test('lists the headings that come after the placeholder too', async () => {
    const actual = await toc('%toc%\n\n# a\n\n## b\n')

    assert.equal(actual, '* [a](#a)\n  * [b](#b)\n\n# a\n\n## b\n')
})

await test('finds setext headings', async () => {
    const actual = await toc('a\n=\n\nb\n-\n\n%toc%\n')

    // remark-stringify writes all the headings with number signs
    assert.equal(actual, '# a\n\n## b\n\n* [a](#a)\n  * [b](#b)\n')
})

await test('finds headings inside of other elements', async () => {
    const actual = await toc('%toc%\n\n# a\n\n> ## b\n\n1. ### c\n')

    assert.equal(actual, '* [a](#a)\n  * [b](#b)\n    * [c](#c)\n\n# a\n\n> ## b\n\n1. ### c\n')
})

await test('goes back up to the level of a heading', async () => {
    const actual = await toc('%toc%\n\n# a\n\n## b\n\n### c\n\n#### d\n\n## e\n\n# f\n')

    assert.ok(actual.startsWith(`* [a](#a)
  * [b](#b)
    * [c](#c)
      * [d](#d)
  * [e](#e)
* [f](#f)
`))
})

await test('the lowest heading depth of the document is the first level of the list', async () => {
    const actual = await toc('%toc%\n\n### a\n\n#### b\n\n#### c\n\n##### d\n')

    assert.ok(actual.startsWith(`* [a](#a)
  * [b](#b)
  * [c](#c)
    * [d](#d)
`))
})

await test('adds an empty list item for each level that a heading skips', async () => {
    const actual = await toc('%toc%\n\n# a\n\n#### b\n\n## c\n')

    // "b" is three levels below "a": two empty items are in between
    assert.ok(actual.startsWith(`* [a](#a)
  * * * [b](#b)
  * [c](#c)
`))
})

await test('adds empty list items when the first heading is not the lowest one', async () => {
    const actual = await toc('%toc%\n\n### a\n\n## b\n\n##### c\n')

    assert.ok(actual.startsWith(`* * [a](#a)
* [b](#b)
  * * * [c](#c)
`))
})

await test('minDepth excludes the headings that are above it', async () => {
    const actual = await toc('%toc%\n\n# a\n\n## b\n\n### c\n\n## d\n', { minDepth: 2 })

    assert.ok(actual.startsWith(`* [b](#b)
  * [c](#c)
* [d](#d)
`))
})

await test('maxDepth excludes the headings that are below it', async () => {
    const actual = await toc('%toc%\n\n# a\n\n## b\n\n### c\n\n#### d\n\n## e\n', { maxDepth: 2 })

    assert.ok(actual.startsWith(`* [a](#a)
  * [b](#b)
  * [e](#e)
`))
})

await test('minDepth and maxDepth can be the same depth', async () => {
    const actual = await toc('%toc%\n\n# a\n\n## b\n\n### c\n\n## d\n', { minDepth: 2, maxDepth: 2 })

    assert.ok(actual.startsWith('* [b](#b)\n* [d](#d)\n'))
})

await test('isListOrdered creates ordered lists', async () => {
    const actual = await toc('%toc%\n\n# a\n\n## b\n\n## c\n\n# d\n', { isListOrdered: true })

    assert.ok(actual.startsWith(`1. [a](#a)
   1. [b](#b)
   2. [c](#c)
2. [d](#d)
`))
})

// a document without headings has no toc: nothing takes the
// place of the placeholder, its text must not stay on the page
await test('removes the placeholder when the document has no headings', async () => {
    const actual = await toc('some text\n\n%toc%\n\nmore text\n')

    assert.equal(actual, 'some text\n\nmore text\n')
})

await test('removes the placeholder when no heading is between minDepth and maxDepth', async () => {
    assert.equal(await toc('# a\n\n%toc%\n', { minDepth: 2 }), '# a\n')
    assert.equal(await toc('### a\n\n%toc%\n', { maxDepth: 2 }), '### a\n')
})

await test('removes every placeholder when the document has no headings', async () => {
    const actual = await toc('%toc%\n\n%toc%\n\nsome text\n\n* a list\n\n  %toc%\n')

    assert.equal(actual, 'some text\n\n* a list\n')
})

await test('does not create a container or a nav element when the document has no headings', async () => {
    const source = 'some text\n\n%toc%\n'

    assert.equal(await markdownToMarkdown(source), 'some text\n')
    assert.equal(await markdownToHtml(source), '<p>some text</p>')
    assert.equal(await mdxToMdx('<article>\n\nsome text\n\n%toc%\n\n</article>\n'), '<article>\n  some text\n</article>\n')
    assert.equal(await mdxToHtml(source), '<p>some text</p>')
})

await test('keeps the document as it is when it has no placeholder', async () => {
    const source = '# a\n\n## b\n\nsome text\n'

    assert.equal(await toc(source), source)
})

await test('keeps the formatting of a heading in its link', async () => {
    const actual = await toc('# a *b* **c** `d` ~~e~~\n\n%toc%\n')

    assert.equal(actual, '# a *b* **c** `d` ~~e~~\n\n* [a *b* **c** `d` ~~e~~](#a-b-c-d-e)\n')
})

// a link inside of a link is not valid
await test('removes the links of a heading but keeps their text', async () => {
    const actual = await toc('# see [the *docs*](https://example.com) and [more][ref]\n\n%toc%\n\n[ref]: https://example.com\n')

    assert.equal(actual, '# see [the *docs*](https://example.com) and [more][ref]\n\n* [see the *docs* and more](#see-the-docs-and-more)\n\n[ref]: https://example.com\n')
})

await test('removes the footnote references of a heading', async () => {
    const actual = await toc('# a[^1]\n\n%toc%\n\n[^1]: note\n')

    assert.equal(actual, '# a[^1]\n\n* [a](#a1)\n\n[^1]: note\n')
})
