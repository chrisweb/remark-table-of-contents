// The demo page runs the real plugin in the browser: this module is its
// pipeline. "npm run demo-build" bundles it (with remark, the plugin of
// this repository and the packages they need) into one file.
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkMdx from 'remark-mdx'
import remarkStringify from 'remark-stringify'
import remarkRehype from 'remark-rehype'
import rehypeSlug from 'rehype-slug'
import rehypeStringify from 'rehype-stringify'
import remarkTableOfContents from '../../dist/index.js'

// the preview shows the html of a page: a jsx element of an MDX document
// becomes an html element, a component (it has no html of its own here)
// a box with its name
function jsxToHtml(state, node) {
    const children = state.all(node)

    // a fragment has no element
    if (node.name === null) {
        return children
    }

    const isComponent = !/^[a-z][a-z0-9-]*$/.test(node.name)
    const properties = isComponent ? { dataComponent: node.name } : {}

    for (const attribute of node.attributes) {
        // attributes with an expression as value can not be displayed
        if (attribute.type !== 'mdxJsxAttribute' || typeof attribute.value === 'object') {
            continue
        }
        if (attribute.name === 'className') {
            properties.className = String(attribute.value).split(' ')
        } else {
            properties[attribute.name] = attribute.value ?? true
        }
    }

    return {
        type: 'element',
        tagName: isComponent ? 'div' : node.name,
        properties,
        children,
    }
}

// expressions and imports are code, the preview does not run code
function nothing() {
    return undefined
}

const handlers = {
    mdxJsxFlowElement: jsxToHtml,
    mdxJsxTextElement: jsxToHtml,
    mdxFlowExpression: nothing,
    mdxTextExpression: nothing,
    mdxjsEsm: nothing,
}

function countHeadings(node, options, count) {
    if (node.type === 'heading') {
        count.headings++
        if (node.depth >= options.minDepth && node.depth <= options.maxDepth) {
            count.inToc++
        }
    }
    if (node.type === 'paragraph' && node.children.length === 1 && node.children[0].type === 'text' && node.children[0].value === options.placeholder) {
        count.placeholders++
    }
    for (const child of node.children ?? []) {
        countHeadings(child, options, count)
    }
    return count
}

function collect(node, nodes) {
    nodes.add(node)
    for (const child of node.children ?? []) {
        collect(child, nodes)
    }
    return nodes
}

// marks the lists that the plugin created (the nodes that were not in the
// document before), the page shows the visitor what the plugin added
function markTableOfContents(node, before, isInsideOfToc) {
    const isNew = !before.has(node)
    if (isNew && !isInsideOfToc && node.type === 'list') {
        node.data = { hProperties: { dataToc: '' } }
    }
    for (const child of node.children ?? []) {
        markTableOfContents(child, before, isInsideOfToc || (isNew && node.type === 'list'))
    }
}

/**
 * Runs the plugin on a document.
 *
 * @param {string} source the markdown or MDX document
 * @param {object} options the options of the plugin, all of them
 * @returns {{ output: string, html: string, headings: number, inToc: number, placeholders: number }}
 *     output: the document the plugin created (markdown or MDX), html: the
 *     html of the page, headings: how many headings the document has, inToc:
 *     how many of them are in the table of contents, placeholders: how many
 *     placeholders the document has
 * @throws when the document is MDX that can not be parsed
 */
export function createTableOfContents(source, options) {
    const markdown = unified().use(remarkParse)

    if (options.mdx) {
        markdown.use(remarkMdx)
    }

    markdown.use(remarkGfm).use(remarkStringify)

    const document = markdown.parse(source)
    const count = countHeadings(document, options, { headings: 0, inToc: 0, placeholders: 0 })
    const before = collect(document, new WeakSet())
    const tree = unified().use(remarkTableOfContents, options).runSync(document)
    const output = markdown.stringify(tree)

    markTableOfContents(tree, before, false)

    // like a site does it: remark-rehype converts to html, rehype-slug
    // adds the ids to the headings (the plugin only creates the links)
    const htmlTree = unified()
        .use(remarkRehype, { allowDangerousHtml: true, handlers })
        .use(rehypeSlug)
        .runSync(tree)
    const html = unified()
        .use(rehypeStringify, { allowDangerousHtml: true })
        .stringify(htmlTree)

    return { output, html, ...count }
}
