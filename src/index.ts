import type { Plugin } from 'unified'
import type { BlockContent, Heading, List, Nodes, Paragraph, PhrasingContent, Root, RootContent } from 'mdast'
import type { MdxJsxFlowElement } from 'mdast-util-mdx-jsx'
// adds the fields that are for the conversion to html (hProperties) to the types of mdast
import type {} from 'mdast-util-to-hast'
import { htmlEscape } from 'escape-goat'
import { SKIP, visit } from 'unist-util-visit'
import Slugger from 'github-slugger'

export type IHtmlAttributes = Record<string, string | number | boolean | readonly string[] | null | undefined>

export interface IMdxTocOptions {
    minDepth: number
    maxDepth: number
    isListOrdered: boolean
}

export interface IRemarkTableOfContentsOptions {
    mdx?: boolean
    containerTagName?: string
    hasContainer?: boolean
    containerAttributes?: IHtmlAttributes
    hasNav?: boolean
    navAttributes?: IHtmlAttributes
    placeholder?: string
    minDepth?: number
    maxDepth?: number
    isListOrdered?: boolean
}

interface IInternalOptions extends IMdxTocOptions {
    mdx: boolean
    containerTagName: string
    hasContainer: boolean
    containerAttributes: IHtmlAttributes
    hasNav: boolean
    navAttributes: IHtmlAttributes
    placeholder: string
}

interface IHeadingResult {
    depth: number
    children: PhrasingContent[]
    id: string
}

interface IAttribute {
    name: string
    value: string
}

// the nodes that have a value which does not end up as
// text in the html: raw html and the code of MDX expressions
const nodesWithoutText = new Set(['html', 'mdxFlowExpression', 'mdxTextExpression'])

// The ids of the headings get created later, by rehype-slug, which uses the
// text of the html heading. To create the same id, this function returns
// the text that the html of a node is going to have: the alt text of an
// image is not text, the number of a footnote is.
const getText = (node: Nodes, footnotes: string[]): string => {

    if (node.type === 'footnoteReference') {
        return String(footnotes.indexOf(node.identifier) + 1)
    }

    if ('children' in node) {
        return node.children.map(child => getText(child, footnotes)).join('')
    }

    return 'value' in node && !nodesWithoutText.has(node.type) ? node.value : ''

}

// the id that another plugin already gave to a heading,
// rehype-slug keeps the id of a heading that has one
const getHeadingId = (heading: Heading): string | undefined => {

    const id = heading.data?.hProperties?.id

    return typeof id === 'string' && id !== '' ? id : undefined

}

const findHeadings = (tree: Root, options: IMdxTocOptions): IHeadingResult[] => {

    // footnotes are numbered in the order of their first reference
    const footnotes: string[] = []

    visit(tree, 'footnoteReference', (node) => {
        if (!footnotes.includes(node.identifier)) {
            footnotes.push(node.identifier)
        }
    })

    const headings: IHeadingResult[] = []
    const slugger = new Slugger()

    visit(tree, 'heading', (node) => {

        // every heading goes through the slugger, also the ones that are not
        // in the toc: when two headings have the same text the second one
        // gets a number, the count has to be the same as in rehype-slug
        const id = getHeadingId(node) ?? slugger.slug(getText(node, footnotes))

        if (node.depth >= options.minDepth && node.depth <= options.maxDepth) {
            headings.push({
                depth: node.depth,
                children: node.children,
                id: id,
            })
        }

    })

    return headings

}

// the content of a heading as content of a toc link: without positions,
// without footnote references and without links (the text of a link
// stays), because a link can not be inside of another link
const createLinkContent = (nodes: PhrasingContent[]): PhrasingContent[] => {

    return nodes.flatMap((node) => {

        if (node.type === 'footnoteReference') {
            return []
        }

        if (node.type === 'link' || node.type === 'linkReference') {
            return createLinkContent(node.children)
        }

        const copy = structuredClone(node)

        delete copy.position

        if ('children' in copy) {
            copy.children = createLinkContent(copy.children)
        }

        return [copy]

    })

}

// creates the list of a level: a heading of that level becomes an item,
// the headings that follow it and are of a lower level become a list
// inside of that item
const createList = (headings: IHeadingResult[], level: number, options: IMdxTocOptions): List => {

    const list: List = {
        type: 'list',
        ordered: options.isListOrdered,
        spread: false,
        children: [],
    }

    let lowerHeadings: IHeadingResult[] = []

    const addLowerHeadings = () => {

        if (lowerHeadings.length === 0) {
            return
        }

        let item = list.children.at(-1)

        // there is no heading of this level before the lower ones (a level
        // got skipped), an empty list item takes its place
        if (item === undefined) {
            item = {
                type: 'listItem',
                spread: false,
                children: [],
            }
            list.children.push(item)
        }

        item.children.push(createList(lowerHeadings, level + 1, options))
        lowerHeadings = []

    }

    for (const heading of headings) {

        if (heading.depth > level) {
            lowerHeadings.push(heading)
            continue
        }

        addLowerHeadings()

        list.children.push({
            type: 'listItem',
            spread: false,
            children: [{
                type: 'paragraph',
                children: [{
                    type: 'link',
                    title: null,
                    url: '#' + heading.id,
                    children: createLinkContent(heading.children),
                }],
            }],
        })

    }

    addLowerHeadings()

    return list

}

// attributes that are false, null or undefined get removed
const createAttributes = (attributes: IHtmlAttributes): IAttribute[] => {

    return Object.entries(attributes).flatMap(([name, value]) => {

        if (value === false || value === null || value === undefined) {
            return []
        }

        return [{
            name: name,
            value: typeof value === 'object' ? value.join(' ') : String(value),
        }]

    })

}

const createJsxElement = (name: string, attributes: IHtmlAttributes, child: BlockContent): MdxJsxFlowElement => {

    // the values do not get escaped, the tool that renders
    // the jsx (for example react) does it
    return {
        type: 'mdxJsxFlowElement',
        name: name,
        children: [child],
        attributes: createAttributes(attributes).map((attribute) => {
            return {
                type: 'mdxJsxAttribute',
                name: attribute.name === 'class' ? 'className' : attribute.name,
                value: attribute.value,
            }
        }),
    }

}

const createHtmlTag = (name: string, attributes: IHtmlAttributes): string => {

    const htmlAttributes = createAttributes(attributes).map((attribute) => {
        return ` ${htmlEscape(attribute.name)}="${htmlEscape(attribute.value)}"`
    })

    return `<${name}${htmlAttributes.join('')}>`

}

// puts the list into the nav element and the container
const createToc = (list: List, options: IInternalOptions): BlockContent[] => {

    if (options.mdx) {

        let toc: BlockContent = list

        if (options.hasNav) {
            toc = createJsxElement('nav', options.navAttributes, toc)
        }

        if (options.hasContainer) {
            toc = createJsxElement(options.containerTagName, options.containerAttributes, toc)
        }

        return [toc]

    }

    // markdown has no elements: the opening tag, the
    // list and the closing tag follow each other
    const toc: BlockContent[] = [list]

    if (options.hasNav) {
        toc.unshift({ type: 'html', value: createHtmlTag('nav', options.navAttributes) })
        toc.push({ type: 'html', value: '</nav>' })
    }

    if (options.hasContainer) {
        toc.unshift({ type: 'html', value: createHtmlTag(options.containerTagName, options.containerAttributes) })
        toc.push({ type: 'html', value: `</${options.containerTagName}>` })
    }

    return toc

}

// a placeholder is a paragraph that has no other content than the placeholder
const isPlaceholder = (paragraph: Paragraph, placeholder: string): boolean => {

    const [content, ...otherContent] = paragraph.children

    return content?.type === 'text' && content.value === placeholder && otherContent.length === 0

}

const remarkTableOfContents: Plugin<[(IRemarkTableOfContentsOptions | null)?], Root> = (options) => {

    // an option that is not set (or undefined) uses the default value
    const internalOptions: IInternalOptions = {
        mdx: options?.mdx ?? true,
        containerTagName: options?.containerTagName ?? 'aside',
        hasContainer: options?.hasContainer ?? true,
        containerAttributes: options?.containerAttributes ?? {},
        hasNav: options?.hasNav ?? true,
        navAttributes: options?.navAttributes ?? {},
        placeholder: options?.placeholder ?? '%toc%',
        minDepth: options?.minDepth ?? 1,
        maxDepth: options?.maxDepth ?? 6,
        isListOrdered: options?.isListOrdered ?? false,
    }

    return (tree) => {

        const headings = findHeadings(tree, internalOptions)

        visit(tree, 'paragraph', (node, index, parent) => {

            if (index === undefined || parent === undefined || !isPlaceholder(node, internalOptions.placeholder)) {
                return
            }

            // a document that has no headings (between minDepth and maxDepth)
            // has no toc: the placeholder gets removed, nothing replaces it
            let toc: BlockContent[] = []

            if (headings.length > 0) {
                // the lowest heading depth of the document is the first level of
                // the toc, every placeholder gets its own list
                const firstLevel = Math.min(...headings.map(heading => heading.depth))

                toc = createToc(createList(headings, firstLevel, internalOptions), internalOptions)
            }

            const siblings: RootContent[] = parent.children

            siblings.splice(index, 1, ...toc)

            // continue after the toc
            return [SKIP, index + toc.length]

        })

    }

}

export { remarkTableOfContents }

export default remarkTableOfContents
