import assert from 'node:assert/strict'
import test from 'node:test'
import { unified } from 'unified'
import { remarkTableOfContents } from 'remark-table-of-contents'
import { markdownToMarkdown, markdownToTree, mdxToMdx } from './helpers.js'

const withoutWrappers = { hasContainer: false, hasNav: false }

await test('replaces the placeholder and keeps the content around it', async () => {
    const actual = await markdownToMarkdown('before\n\n%toc%\n\nafter\n\n# a\n', withoutWrappers)

    assert.equal(actual, 'before\n\n* [a](#a)\n\nafter\n\n# a\n')
})

await test('the placeholder option changes the placeholder', async () => {
    const actual = await markdownToMarkdown('# a\n\n%toc%\n\n\\[\\[toc]]\n', { ...withoutWrappers, placeholder: '[[toc]]' })

    assert.equal(actual, '# a\n\n%toc%\n\n* [a](#a)\n')
})

await test('MDX: replaces a placeholder that is inside of a jsx element', async () => {
    const actual = await mdxToMdx('<article>\n\n# a\n\n%toc%\n\ntext\n\n</article>\n', withoutWrappers)

    assert.equal(actual, '<article>\n  # a\n\n  * [a](#a)\n\n  text\n</article>\n')
})

await test('MDX: replaces a placeholder that is inside of nested jsx elements', async () => {
    const actual = await mdxToMdx('<main>\n  <div>\n    %toc%\n  </div>\n</main>\n\n# a\n', withoutWrappers)

    assert.equal(actual, '<main>\n  <div>\n    * [a](#a)\n  </div>\n</main>\n\n# a\n')
})

await test('replaces a placeholder that is inside of a blockquote', async () => {
    const actual = await markdownToMarkdown('# a\n\n> %toc%\n', withoutWrappers)

    assert.equal(actual, '# a\n\n> * [a](#a)\n')
})

await test('replaces a placeholder that is inside of a list item', async () => {
    const actual = await markdownToMarkdown('# a\n\n1. contents:\n\n   %toc%\n', withoutWrappers)

    assert.equal(actual, '# a\n\n1. contents:\n\n   * [a](#a)\n')
})

await test('replaces a placeholder that is inside of a blockquote with html elements', async () => {
    const actual = await markdownToMarkdown('# a\n\n> %toc%\n', { hasContainer: false })

    assert.equal(actual, '# a\n\n> <nav>\n>\n> * [a](#a)\n>\n> </nav>\n')
})

await test('replaces every placeholder of a document', async () => {
    const actual = await markdownToMarkdown('%toc%\n\n# a\n\n## b\n\n%toc%\n\ntext\n\n> %toc%\n', withoutWrappers)

    assert.equal(actual, '* [a](#a)\n  * [b](#b)\n\n# a\n\n## b\n\n* [a](#a)\n  * [b](#b)\n\ntext\n\n> * [a](#a)\n>   * [b](#b)\n')
})

await test('each placeholder gets its own nodes', async () => {
    const tree = await markdownToTree('%toc%\n\n# a\n\n%toc%\n', withoutWrappers)
    const [first, , second] = tree.children

    assert.equal(first.type, 'list')
    assert.deepEqual(first, second)
    assert.notEqual(first, second)
    assert.notEqual(first.children[0], second.children[0])
})

await test('MDX: replaces a placeholder inside of a jsx element and one outside of it', async () => {
    const actual = await mdxToMdx('%toc%\n\n<article>\n\n# a\n\n%toc%\n\n</article>\n', withoutWrappers)

    assert.equal(actual, '* [a](#a)\n\n<article>\n  # a\n\n  * [a](#a)\n</article>\n')
})

await test('keeps a paragraph that has more content than the placeholder', async () => {
    const source = '# a\n\n%toc%**important**\n\n%toc% and text\n\ntext and %toc%\n\n*%toc%*\n'

    assert.equal(await markdownToMarkdown(source, withoutWrappers), source)
})

await test('keeps a placeholder that is code', async () => {
    const source = '# a\n\n`%toc%`\n\n```\n%toc%\n```\n'

    assert.equal(await markdownToMarkdown(source, withoutWrappers), source)
})

await test('does not replace a heading that has the text of the placeholder', async () => {
    const actual = await markdownToMarkdown('# %toc%\n\n%toc%\n', withoutWrappers)

    assert.equal(actual, '# %toc%\n\n* [%toc%](#toc)\n')
})

// other plugins can create paragraphs that have no content
await test('ignores a paragraph that is empty', async () => {
    const tree = {
        type: 'root',
        children: [
            { type: 'heading', depth: 1, children: [{ type: 'text', value: 'a' }] },
            { type: 'paragraph', children: [] },
            { type: 'paragraph', children: [{ type: 'text', value: '%toc%' }] },
        ],
    }

    const actual = await unified().use(remarkTableOfContents, { mdx: false, ...withoutWrappers }).run(tree)

    assert.deepEqual(actual.children.map(node => node.type), ['heading', 'paragraph', 'list'])
})
