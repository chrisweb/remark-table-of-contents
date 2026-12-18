import assert from 'node:assert/strict'
import test from 'node:test'
import { markdownToHtml, markdownToMarkdown, mdxToHtml, mdxToMdx } from './helpers.js'

// the elements around the list: the container and the nav element

const document = '# a\n\n%toc%\n'

// the html of the toc, without the whitespace between the elements:
// MDX and markdown create the same elements but not the same whitespace
const tocHtml = (html) => {
    const withoutWhitespace = html.replace(/>\s+</g, '><')
    return withoutWhitespace.slice(withoutWhitespace.indexOf('</h1>') + 5)
}

const attributes = {
    'id': 'my-toc',
    'class': ['first', 'second'],
    'data-count': 5,
    'data-zero': 0,
    'data-float': 1.5,
    'hidden': true,
    'inert': false,
    'title': null,
    'lang': undefined,
}

await test('markdown: the list is inside of a nav element inside of an aside element', async () => {
    assert.equal(await markdownToMarkdown(document), '# a\n\n<aside>\n\n<nav>\n\n* [a](#a)\n\n</nav>\n\n</aside>\n')
    assert.equal(tocHtml(await markdownToHtml(document)), '<aside><nav><ul><li><a href="#a">a</a></li></ul></nav></aside>')
})

await test('MDX: the list is inside of a nav element inside of an aside element', async () => {
    assert.equal(await mdxToMdx(document), '# a\n\n<aside>\n  <nav>\n    * [a](#a)\n  </nav>\n</aside>\n')
    assert.equal(tocHtml(await mdxToHtml(document)), '<aside><nav><ul><li><a href="#a">a</a></li></ul></nav></aside>')
})

await test('markdown: hasContainer and hasNav remove the elements', async () => {
    assert.equal(await markdownToMarkdown(document, { hasContainer: false }), '# a\n\n<nav>\n\n* [a](#a)\n\n</nav>\n')
    assert.equal(await markdownToMarkdown(document, { hasNav: false }), '# a\n\n<aside>\n\n* [a](#a)\n\n</aside>\n')
    assert.equal(await markdownToMarkdown(document, { hasContainer: false, hasNav: false }), '# a\n\n* [a](#a)\n')
})

await test('MDX: hasContainer and hasNav remove the elements', async () => {
    assert.equal(await mdxToMdx(document, { hasContainer: false }), '# a\n\n<nav>\n  * [a](#a)\n</nav>\n')
    assert.equal(await mdxToMdx(document, { hasNav: false }), '# a\n\n<aside>\n  * [a](#a)\n</aside>\n')
    assert.equal(await mdxToMdx(document, { hasContainer: false, hasNav: false }), '# a\n\n* [a](#a)\n')
})

await test('containerTagName changes the element of the container', async () => {
    const options = { containerTagName: 'section' }

    assert.equal(await markdownToMarkdown(document, options), '# a\n\n<section>\n\n<nav>\n\n* [a](#a)\n\n</nav>\n\n</section>\n')
    assert.equal(await mdxToMdx(document, options), '# a\n\n<section>\n  <nav>\n    * [a](#a)\n  </nav>\n</section>\n')
})

await test('MDX: containerTagName can be the name of a component', async () => {
    const actual = await mdxToMdx(document, { containerTagName: 'MyToc', hasNav: false })

    assert.equal(actual, '# a\n\n<MyToc>\n  * [a](#a)\n</MyToc>\n')
})

await test('markdown: adds the attributes to the container', async () => {
    const actual = await markdownToMarkdown(document, { containerAttributes: attributes, hasNav: false })

    // a boolean attribute that is true gets the value "true", attributes
    // that are false, null or undefined get removed
    assert.equal(actual, '# a\n\n<aside id="my-toc" class="first second" data-count="5" data-zero="0" data-float="1.5" hidden="true">\n\n* [a](#a)\n\n</aside>\n')
})

await test('markdown: adds the attributes to the nav element', async () => {
    const actual = await markdownToMarkdown(document, { navAttributes: attributes, hasContainer: false })

    assert.equal(actual, '# a\n\n<nav id="my-toc" class="first second" data-count="5" data-zero="0" data-float="1.5" hidden="true">\n\n* [a](#a)\n\n</nav>\n')
})

await test('MDX: adds the attributes to the container, class becomes className', async () => {
    const actual = await mdxToMdx(document, { containerAttributes: attributes, hasNav: false })

    assert.equal(actual, '# a\n\n<aside id="my-toc" className="first second" data-count="5" data-zero="0" data-float="1.5" hidden="true">\n  * [a](#a)\n</aside>\n')
})

await test('MDX: adds the attributes to the nav element, class becomes className', async () => {
    const actual = await mdxToMdx(document, { navAttributes: attributes, hasContainer: false })

    assert.equal(actual, '# a\n\n<nav id="my-toc" className="first second" data-count="5" data-zero="0" data-float="1.5" hidden="true">\n  * [a](#a)\n</nav>\n')
})

await test('markdown and MDX create the same html', async () => {
    const options = {
        containerTagName: 'div',
        containerAttributes: { id: 'my-toc', class: ['first', 'second'], tabindex: 0 },
        navAttributes: { 'aria-label': 'table of contents' },
        isListOrdered: true,
    }
    const expected = '<div id="my-toc" class="first second" tabindex="0"><nav aria-label="table of contents"><ol><li><a href="#a">a</a></li></ol></nav></div>'

    assert.equal(tocHtml(await markdownToHtml(document, options)), expected)
    assert.equal(tocHtml(await mdxToHtml(document, options)), expected)
})

// the characters that would break the html: escaped once, also in arrays
await test('markdown: escapes the names and the values of the attributes', async () => {
    const actual = await markdownToMarkdown(document, {
        hasNav: false,
        containerAttributes: {
            'title': 'Q&A "quoted" <b>',
            'class': ['a"b', 'c<d'],
            'data-"x"': 'y',
        },
    })

    assert.equal(actual, '# a\n\n<aside title="Q&amp;A &quot;quoted&quot; &lt;b&gt;" class="a&quot;b c&lt;d" data-&quot;x&quot;="y">\n\n* [a](#a)\n\n</aside>\n')
})

await test('markdown: the page shows the values of the attributes as they are in the options', async () => {
    const actual = await markdownToHtml(document, {
        containerAttributes: { title: 'Q&A "quoted" <b>' },
        navAttributes: { 'aria-label': 'Q&A' },
    })

    assert.equal(tocHtml(actual), '<aside title="Q&#x26;A &#x22;quoted&#x22; <b>"><nav aria-label="Q&#x26;A"><ul><li><a href="#a">a</a></li></ul></nav></aside>')
})

// react escapes the values, the plugin must not escape them a second time
await test('MDX: the page shows the values of the attributes as they are in the options', async () => {
    const actual = await mdxToHtml(document, {
        containerAttributes: { title: 'Q&A "quoted" <b>' },
        navAttributes: { 'aria-label': 'Q&A' },
    })

    assert.equal(tocHtml(actual), '<aside title="Q&amp;A &quot;quoted&quot; &lt;b&gt;"><nav aria-label="Q&amp;A"><ul><li><a href="#a">a</a></li></ul></nav></aside>')
})
