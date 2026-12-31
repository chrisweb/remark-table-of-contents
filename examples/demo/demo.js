// the demo page: plain browser code, no framework
// "npm run demo-build" puts the bundled pipeline (./remark.js) next to it
import { createTableOfContents } from './remark.js'

// the default values of the options of the plugin: "Your code"
// leaves out the options that have their default value
const DEFAULTS = {
    mdx: true,
    containerTagName: 'aside',
    hasContainer: true,
    hasNav: true,
    placeholder: '%toc%',
    minDepth: 1,
    maxDepth: 6,
    isListOrdered: false,
}

const FIRST_DOCUMENT = `# Pancakes

%toc%

## Ingredients

### For the batter

Flour, milk, eggs and a pinch of salt.

### For the topping

## Steps

### Mix the batter

### Bake

## Variations
`

const README = 'https://github.com/chrisweb/remark-table-of-contents/tree/beta#usage'

const find = id => document.getElementById(id)
const settings = find('settings')
const editor = find('document')
const frame = find('page')
const status = find('status')

// reads the options of the plugin from the form
function readOptions() {
    const fields = settings.elements
    const containerAttributes = {}
    const navAttributes = {}
    const classes = fields.containerClass.value.split(/\s+/).filter(name => name !== '')

    if (fields.containerId.value.trim() !== '') {
        containerAttributes.id = fields.containerId.value.trim()
    }
    if (classes.length > 0) {
        containerAttributes.class = classes
    }
    if (fields.navLabel.value.trim() !== '') {
        navAttributes['aria-label'] = fields.navLabel.value.trim()
    }

    return {
        mdx: fields.mdx.value === 'true',
        containerTagName: fields.containerTagName.value,
        hasContainer: fields.hasContainer.checked,
        containerAttributes,
        hasNav: fields.hasNav.checked,
        navAttributes,
        // a placeholder without text can not be found in a document
        placeholder: fields.placeholder.value.trim() || DEFAULTS.placeholder,
        minDepth: Number(fields.minDepth.value),
        maxDepth: Number(fields.maxDepth.value),
        isListOrdered: fields.isListOrdered.checked,
    }
}

function showStatus(text, isProblem) {
    status.textContent = text
    status.classList.toggle('problem', isProblem)
}

function count(number, word) {
    return `${String(number)} ${word}${number === 1 ? '' : 's'}`
}

// tells what the plugin did with the document, and what
// to do when it could not create a table of contents
function statusOf(result, options) {
    if (result.placeholders === 0) {
        return [`Your document has no placeholder: add a line with ${options.placeholder} where the table of contents should be.`, true]
    }
    if (result.headings === 0) {
        return ['Your document has no headings yet. A page without headings has no table of contents: the placeholder got removed.', false]
    }
    if (result.inToc === 0) {
        return [`None of the ${count(result.headings, 'heading')} is between level ${String(options.minDepth)} and level ${String(options.maxDepth)}: the placeholder got removed.`, false]
    }

    const headings = result.inToc === result.headings ?
        `${count(result.headings, 'heading')}, all in the table of contents.` :
        `${count(result.headings, 'heading')}, ${String(result.inToc)} in the table of contents.`
    const placeholders = result.placeholders > 1 ?
        ` Your document has ${String(result.placeholders)} placeholders, each one got a table of contents.` :
        ''

    return [headings + placeholders, false]
}

// the css of the page inside of the frame, with the colors of the theme
function pageStyles() {
    const root = getComputedStyle(document.documentElement)
    const color = name => root.getPropertyValue(name).trim()

    return `
        :root { color-scheme: ${document.documentElement.dataset.theme}; }
        body { margin: 0; padding: 0.5rem 1.5rem 3rem; color: ${color('--text')}; font: 1rem/1.5 "Avenir Next", Avenir, "Segoe UI Variable Text", "Segoe UI", "Noto Sans", sans-serif; overflow-wrap: break-word; }
        h1, h2, h3, h4, h5, h6 { margin: 1.4em 0 0.4em; line-height: 1.2; letter-spacing: -0.01em; }
        body > :first-child { margin-top: 0.75rem; }
        h1 { font-size: 1.75rem; } h2 { font-size: 1.35rem; } h3 { font-size: 1.1rem; } h4, h5, h6 { font-size: 1rem; }
        a { color: inherit; text-underline-offset: 0.2em; }
        a:focus-visible { outline: 3px solid ${color('--action')}; outline-offset: 3px; }
        ul, ol { padding-left: 1.5rem; }
        li { margin: 0.2rem 0; }
        code { font-family: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace; }
        blockquote { margin-inline: 0; padding-left: 1rem; border-left: 3px solid ${color('--line')}; color: ${color('--quiet')}; }
        /* the list that the plugin created */
        [data-toc] { margin: 1rem 0; padding: 1rem 1.25rem 1rem 2.5rem; border-left: 4px solid ${color('--mark')}; border-radius: 0.4rem; background: ${color('--sky')}; }
        /* a component of an MDX document: this page does not have it */
        [data-component] { margin: 1rem 0; padding: 0.75rem 1rem; border: 1px dashed ${color('--line')}; border-radius: 0.4rem; }
        [data-component]::before { content: "<" attr(data-component) ">"; color: ${color('--quiet')}; font: 0.875rem ui-monospace, "Cascadia Code", Menlo, Consolas, monospace; }
    `
}

function showPage(html) {
    const page = frame.contentDocument

    page.getElementById('styles').textContent = pageStyles()
    page.body.innerHTML = html
}

// "Your code" and the document get shown as text, never as html

function quote(text) {
    return `'${text.replaceAll('\\', '\\\\').replaceAll('\'', '\\\'')}'`
}

// the options that do not have their default value, as lines of code
function optionLines(options) {
    const lines = []
    const attributes = (name, values) => {
        const entries = Object.entries(values).map(([key, value]) => {
            const property = /^[a-z]+$/i.test(key) ? key : quote(key)
            return `    ${property}: ${Array.isArray(value) ? `[${value.map(quote).join(', ')}]` : quote(value)},`
        })
        if (entries.length > 0) {
            lines.push(`${name}: {`, ...entries, '},')
        }
    }

    if (options.mdx !== DEFAULTS.mdx) {
        lines.push('mdx: false,')
    }
    if (options.placeholder !== DEFAULTS.placeholder) {
        lines.push(`placeholder: ${quote(options.placeholder)},`)
    }
    if (options.minDepth !== DEFAULTS.minDepth) {
        lines.push(`minDepth: ${String(options.minDepth)},`)
    }
    if (options.maxDepth !== DEFAULTS.maxDepth) {
        lines.push(`maxDepth: ${String(options.maxDepth)},`)
    }
    if (options.isListOrdered !== DEFAULTS.isListOrdered) {
        lines.push('isListOrdered: true,')
    }
    if (!options.hasContainer) {
        lines.push('hasContainer: false,')
    } else {
        if (options.containerTagName !== DEFAULTS.containerTagName) {
            lines.push(`containerTagName: ${quote(options.containerTagName)},`)
        }
        attributes('containerAttributes', options.containerAttributes)
    }
    if (!options.hasNav) {
        lines.push('hasNav: false,')
    } else {
        attributes('navAttributes', options.navAttributes)
    }

    return lines
}

function indent(lines, spaces) {
    return lines.map(line => ' '.repeat(spaces) + line).join('\n')
}

// MDX: the configuration of a next.js project, markdown: a script that uses remark
function codeOf(options) {
    const lines = optionLines(options)

    if (options.mdx) {
        const plugin = lines.length === 0 ?
            '        remarkPlugins: [\'remark-table-of-contents\'],' :
            `        remarkPlugins: [\n            ['remark-table-of-contents', {\n${indent(lines, 16)}\n            }],\n        ],`

        return `// next.config.mjs
import createMDX from '@next/mdx'

const withMDX = createMDX({
    options: {
${plugin}
        // adds the ids to the headings, the links
        // of the table of contents need them
        rehypePlugins: ['rehype-slug'],
    },
})

/** @type {import('next').NextConfig} */
const nextConfig = {
    pageExtensions: ['ts', 'tsx', 'md', 'mdx'],
}

export default withMDX(nextConfig)
`
    }

    return `import { remark } from 'remark'
import remarkTableOfContents from 'remark-table-of-contents'

const file = await remark()
    .use(remarkTableOfContents, {
${indent(lines, 8)}
    })
    .process(markdown)

console.log(String(file))
`
}

function text(value) {
    return document.createTextNode(value)
}

function element(name, content, href) {
    const node = document.createElement(name)
    node.textContent = content
    if (href !== undefined) {
        node.href = href
    }
    return node
}

function writeCode(options) {
    find('code').textContent = codeOf(options)
    find('code-hint').replaceChildren(...(options.mdx ?
        [
            text('For next.js with @next/mdx. Install the plugins with '),
            element('code', 'npm i remark-table-of-contents@beta rehype-slug'),
            text('.'),
        ] :
        [
            text('For a script that uses remark. Install them with '),
            element('code', 'npm i remark-table-of-contents@beta remark'),
            text('. When you convert the result to html, read the '),
            element('a', 'note about markdown in the README', README),
            text('.'),
        ]))
}

// runs the plugin on the document and shows the result
function render() {
    const options = readOptions()
    let result

    writeCode(options)

    try {
        result = createTableOfContents(editor.value, options)
    } catch (error) {
        // only MDX has errors (markdown accepts everything): the page
        // stays as it was, the status tells what to fix
        // the message of MDX ends with a position like (5:1-5:6), the
        // status tells the line in words
        const reason = String(error.reason ?? error.message)
        const position = /\s*\((\d+):\d+(?:-\d+:\d+)?\)/.exec(reason)
        const line = position === null ? error.line : position[1]
        const where = line === undefined || line === null ? '' : ` (line ${String(line)})`

        showStatus(`MDX can not read your document: ${position === null ? reason : reason.replace(position[0], '')}${where}. Fix it to see the page again, or set your documents to markdown.`, true)
        return
    }

    showPage(result.html)
    find('output').textContent = result.output
    showStatus(...statusOf(result, options))
}

const systemTheme = matchMedia('(prefers-color-scheme: dark)')

function applyTheme() {
    document.documentElement.dataset.theme = settings.elements.theme.value || (systemTheme.matches ? 'dark' : 'light')
}

function showRangeValues() {
    for (const range of settings.querySelectorAll('input[type="range"]')) {
        range.parentElement.querySelector('output').textContent = range.value
    }
}

// the settings of an element only matter when the element is turned on
function toggleDependentSettings() {
    const fields = settings.elements
    const toggle = (names, isOn) => {
        for (const name of names) {
            fields[name].disabled = !isOn
            fields[name].closest('label').classList.toggle('off', !isOn)
        }
    }

    toggle(['containerTagName', 'containerId', 'containerClass'], fields.hasContainer.checked)
    toggle(['navLabel'], fields.hasNav.checked)
}

function applySettings() {
    applyTheme()
    showRangeValues()
    toggleDependentSettings()
    render()
}

function showView(view) {
    const isPage = view === 'page'

    frame.hidden = !isPage
    find('output-box').hidden = isPage
    find('show-page').setAttribute('aria-pressed', String(isPage))
    find('show-output').setAttribute('aria-pressed', String(!isPage))
}

// a link of the table of contents moves the page inside of the frame to its
// heading, the other links of the document do nothing: the frame is a preview
function followLink(event) {
    const link = event.target.closest?.('a')

    if (link === null || link === undefined) {
        return
    }

    event.preventDefault()

    const href = link.getAttribute('href') ?? ''
    const heading = href.startsWith('#') ? frame.contentDocument.getElementById(decodeURIComponent(href.slice(1))) : null

    if (heading !== null) {
        frame.contentDocument.scrollingElement.scrollTop = heading.offsetTop - 8
    }
}

settings.addEventListener('input', applySettings)
settings.addEventListener('change', applySettings)
settings.addEventListener('submit', (event) => {
    event.preventDefault()
})
systemTheme.addEventListener('change', applySettings)

editor.addEventListener('input', render)

find('reset').addEventListener('click', () => {
    editor.value = FIRST_DOCUMENT
    render()
})

find('show-page').addEventListener('click', () => {
    showView('page')
})

find('show-output').addEventListener('click', () => {
    showView('output')
})

find('copy').addEventListener('click', async () => {
    const button = find('copy')

    try {
        await navigator.clipboard.writeText(find('code').textContent)
        button.textContent = 'Copied'
    } catch {
        // no access to the clipboard: select the code, the visitor copies it
        getSelection().selectAllChildren(find('code'))
        button.textContent = 'Selected, copy it now'
    }

    setTimeout(() => {
        button.textContent = 'Copy code'
    }, 2000)
})

// the frame is sandboxed: the document somebody types can contain html, but
// no script of it ever runs. The first render waits for the frame's document
frame.addEventListener('load', () => {
    frame.contentDocument.addEventListener('click', followLink)
    applySettings()
}, { once: true })

editor.value = FIRST_DOCUMENT
frame.srcdoc = '<!doctype html><html lang="en"><head><meta charset="utf-8"><style id="styles"></style></head><body></body></html>'
