// this file does not get executed, "npm run typecheck" verifies
// that the published types support all the ways to use the plugin
import { unified } from 'unified'
import { remark } from 'remark'
import remarkTableOfContentsDefault, {
    remarkTableOfContents,
    type IHtmlAttributes,
    type IMdxTocOptions,
    type IRemarkTableOfContentsOptions,
} from 'remark-table-of-contents'

const attributes: IHtmlAttributes = {
    id: 'my-toc',
    class: ['first', 'second'],
    tabindex: 0,
    hidden: true,
    inert: false,
    title: null,
    lang: undefined,
}

const options: IRemarkTableOfContentsOptions = {
    mdx: false,
    containerTagName: 'div',
    hasContainer: true,
    containerAttributes: attributes,
    hasNav: true,
    navAttributes: { 'aria-label': 'table of contents' },
    placeholder: '[[toc]]',
    minDepth: 2,
    maxDepth: 4,
    isListOrdered: true,
}

// the options of the list (an export of version 2 that is still there)
const tocOptions: IMdxTocOptions = { minDepth: 1, maxDepth: 6, isListOrdered: false }

unified().use(remarkTableOfContents)
unified().use(remarkTableOfContents, options)
unified().use(remarkTableOfContents, { ...tocOptions })
unified().use(remarkTableOfContents, {})
unified().use(remarkTableOfContentsDefault, { maxDepth: 2 })
unified().use([remarkTableOfContents])
unified().use([[remarkTableOfContents, { hasNav: false }]])
remark().use(remarkTableOfContents, { mdx: false })

// @ts-expect-error the options are checked: maxDepth is a number
unified().use(remarkTableOfContents, { maxDepth: '2' })
// @ts-expect-error the options are checked: unknown option
unified().use(remarkTableOfContents, { notAnOption: true })
