import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkMdx from 'remark-mdx'
import remarkStringify from 'remark-stringify'
import remarkRehype from 'remark-rehype'
import rehypeRaw from 'rehype-raw'
import rehypeSlug from 'rehype-slug'
import rehypeStringify from 'rehype-stringify'
import { createProcessor, evaluate } from '@mdx-js/mdx'
import * as runtime from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { remarkTableOfContents } from 'remark-table-of-contents'

// markdown in, markdown out (the "mdx" option is off)
export const markdownToMarkdown = async (source, options) => {
    const file = await unified()
        .use(remarkParse)
        .use(remarkGfm)
        .use(remarkTableOfContents, { mdx: false, ...options })
        .use(remarkStringify)
        .process(source)
    return String(file)
}

// markdown in, html out: the setup of a site that uses
// remark-rehype, rehype-raw and rehype-slug
export const markdownToHtml = async (source, options) => {
    const file = await unified()
        .use(remarkParse)
        .use(remarkGfm)
        .use(remarkTableOfContents, { mdx: false, ...options })
        .use(remarkRehype, { allowDangerousHtml: true })
        .use(rehypeRaw)
        .use(rehypeSlug)
        .use(rehypeStringify)
        .process(source)
    return String(file)
}

// MDX in, MDX out
export const mdxToMdx = async (source, options) => {
    const file = await unified()
        .use(remarkParse)
        .use(remarkMdx)
        .use(remarkGfm)
        .use(remarkTableOfContents, options)
        .use(remarkStringify)
        .process(source)
    return String(file)
}

// MDX in, html out: compiled by @mdx-js/mdx (with rehype-slug)
// and rendered by react, like a next.js page does
export const mdxToHtml = async (source, options) => {
    const { default: Content } = await evaluate(source, {
        ...runtime,
        remarkPlugins: [remarkGfm, [remarkTableOfContents, options]],
        rehypePlugins: [rehypeSlug],
    })
    return renderToStaticMarkup(Content({}))
}

// the mdast tree after the plugin did run
export const markdownToTree = async (source, options) => {
    const processor = unified()
        .use(remarkParse)
        .use(remarkGfm)
        .use(remarkTableOfContents, { mdx: false, ...options })
    return processor.run(processor.parse(source))
}

export const mdxToTree = async (source, options) => {
    const processor = unified()
        .use(remarkParse)
        .use(remarkMdx)
        .use(remarkGfm)
        .use(remarkTableOfContents, options)
    return processor.run(processor.parse(source))
}

const visitTree = (node, visitor) => {
    visitor(node)
    for (const child of node.children ?? []) {
        visitTree(child, visitor)
    }
}

// reads the ids that rehype-slug gave to the headings (in the order
// of the document) and the links of the toc, the container of the
// toc has the id "toc" to find it in the html tree
const collectLinksAndIds = (result) => {
    return () => (tree) => {
        visitTree(tree, (node) => {
            if (node.type === 'element' && /^h[1-6]$/.test(node.tagName)) {
                result.ids.push(node.properties.id)
            }
            const isToc = node.type === 'element' ?
                node.properties.id === 'toc' :
                node.type === 'mdxJsxFlowElement' && node.attributes.some(attribute => attribute.value === 'toc')
            if (isToc) {
                visitTree(node, (child) => {
                    if (child.tagName === 'a') {
                        result.links.push(child.properties.href)
                    }
                })
            }
        })
    }
}

// "remarkPlugins" are plugins that run before the toc plugin
export const markdownLinksAndIds = async (source, options, remarkPlugins = []) => {
    const result = { ids: [], links: [] }
    const processor = unified()
        .use(remarkParse)
        .use(remarkGfm)
        .use(remarkPlugins)
        .use(remarkTableOfContents, { mdx: false, containerAttributes: { id: 'toc' }, ...options })
        .use(remarkRehype, { allowDangerousHtml: true })
        .use(rehypeRaw)
        .use(rehypeSlug)
        .use(collectLinksAndIds(result))
    await processor.run(processor.parse(source))
    return result
}

export const mdxLinksAndIds = async (source, options, remarkPlugins = []) => {
    const result = { ids: [], links: [] }
    const processor = createProcessor({
        remarkPlugins: [remarkGfm, ...remarkPlugins, [remarkTableOfContents, { containerAttributes: { id: 'toc' }, ...options }]],
        rehypePlugins: [rehypeSlug, collectLinksAndIds(result)],
    })
    await processor.run(processor.parse(source))
    return result
}
