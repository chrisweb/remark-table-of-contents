import assert from 'node:assert/strict'
import test from 'node:test'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkMdx from 'remark-mdx'
import remarkStringify from 'remark-stringify'
import * as api from 'remark-table-of-contents'
import defaultExport, { remarkTableOfContents } from 'remark-table-of-contents'
import { markdownToMarkdown, markdownToTree, mdxToTree } from './helpers.js'

const document = '# a\n\n## b\n\n%toc%\n'
const toc = '* [a](#a)\n  * [b](#b)\n'
const withoutWrappers = { mdx: false, hasContainer: false, hasNav: false }

await test('exposes the public api', () => {
    assert.deepEqual(Object.keys(api).sort(), ['default', 'remarkTableOfContents'])
})

// next.js with Turbopack loads a plugin by its name and uses the default export
await test('the default export is the plugin', () => {
    assert.equal(typeof remarkTableOfContents, 'function')
    assert.equal(defaultExport, remarkTableOfContents)
})

await test('works without options', async () => {
    const file = await unified()
        .use(remarkParse)
        .use(remarkMdx)
        .use(remarkTableOfContents)
        .use(remarkStringify)
        .process(document)

    // without options the output is for MDX: jsx elements
    assert.equal(String(file), '# a\n\n## b\n\n<aside>\n  <nav>\n    * [a](#a)\n      * [b](#b)\n  </nav>\n</aside>\n')
})

await test('works with processSync()', () => {
    const file = unified()
        .use(remarkParse)
        .use(remarkTableOfContents, withoutWrappers)
        .use(remarkStringify)
        .processSync(document)

    assert.equal(String(file), `# a\n\n## b\n\n${toc}`)
})

await test('an option that is undefined uses the default value', async () => {
    const actual = await markdownToMarkdown(document, {
        mdx: false,
        containerTagName: undefined,
        hasContainer: undefined,
        containerAttributes: undefined,
        hasNav: undefined,
        navAttributes: undefined,
        placeholder: undefined,
        minDepth: undefined,
        maxDepth: undefined,
        isListOrdered: undefined,
    })

    assert.equal(actual, `# a\n\n## b\n\n<aside>\n\n<nav>\n\n${toc}\n</nav>\n\n</aside>\n`)
})

await test('a processor starts the numbering of duplicate headings again for each document', async () => {
    const processor = unified()
        .use(remarkParse)
        .use(remarkTableOfContents, withoutWrappers)
        .use(remarkStringify)

    const first = await processor.process('# a\n\n# a\n\n%toc%\n')
    const second = await processor.process('# a\n\n%toc%\n')

    assert.equal(String(first), '# a\n\n# a\n\n* [a](#a)\n* [a](#a-1)\n')
    assert.equal(String(second), '# a\n\n* [a](#a)\n')
})

await test('two processors do not share their options', async () => {
    const ordered = unified()
        .use(remarkParse)
        .use(remarkTableOfContents, { ...withoutWrappers, isListOrdered: true })
        .use(remarkStringify)
    const unordered = unified()
        .use(remarkParse)
        .use(remarkTableOfContents, withoutWrappers)
        .use(remarkStringify)

    assert.equal(String(await ordered.process('# a\n\n%toc%\n')), '# a\n\n1. [a](#a)\n')
    assert.equal(String(await unordered.process('# a\n\n%toc%\n')), '# a\n\n* [a](#a)\n')
})

await test('does not change the options object', async () => {
    const options = { mdx: false, containerAttributes: { class: ['a', 'b'] }, navAttributes: {} }
    const copy = structuredClone(options)

    await markdownToMarkdown(document, options)

    assert.deepEqual(options, copy)
})

// tools that store or send a tree (caches, workers) serialize it
await test('the tree can be serialized by JSON.stringify()', async () => {
    const markdownTree = await markdownToTree('# a\n\n## b\n\n### c\n\n%toc%\n')
    const mdxTree = await mdxToTree('# a\n\n## b\n\n### c\n\n%toc%\n')

    assert.doesNotThrow(() => JSON.stringify(markdownTree))
    assert.doesNotThrow(() => JSON.stringify(mdxTree))
})

await test('the nodes of the toc have no position, the other nodes keep theirs', async () => {
    const tree = await markdownToTree('# a *b*\n\n%toc%\n', { hasContainer: false, hasNav: false })
    const [heading, list] = tree.children
    const positions = []
    const collect = (node) => {
        positions.push(node.position)
        for (const child of node.children ?? []) {
            collect(child)
        }
    }
    collect(list)

    assert.equal(heading.position.start.line, 1)
    assert.equal(heading.children[1].position.start.column, 5)
    // list, list item, paragraph, link, text, emphasis, text
    assert.deepEqual(positions, [undefined, undefined, undefined, undefined, undefined, undefined, undefined])
})
