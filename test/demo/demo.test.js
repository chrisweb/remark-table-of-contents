// the demo page in a real browser: npm run test-demo (builds .demo-build first)
// not part of npm test: it needs the browser of Playwright
// (npx playwright install chromium)
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import sirv from 'sirv'

const DEMO_DIRECTORY = fileURLToPath(new URL('../../.demo-build/', import.meta.url))

// the links of the table of contents of the document the page starts with
const FIRST_LINKS = ['#pancakes', '#ingredients', '#for-the-batter', '#for-the-topping', '#steps', '#mix-the-batter', '#bake', '#variations']

describe('demo page', () => {

    let server
    let origin
    let browser

    before(async () => {
        server = createServer(sirv(DEMO_DIRECTORY))
        await new Promise((resolve) => {
            server.listen(0, '127.0.0.1', resolve)
        })
        origin = `http://127.0.0.1:${String(server.address().port)}`
        browser = await chromium.launch()
    })

    // the server gets stopped even when a test (or the browser) fails
    after(async () => {
        try {
            await browser?.close()
        } finally {
            server.closeAllConnections()
            await new Promise((resolve) => {
                server.close(resolve)
            })
        }
    })

    // opens the demo page, problems: the errors of the page and of the console,
    // the requests that failed and the requests to another server
    const openDemo = async (contextOptions = {}) => {
        const context = await browser.newContext(contextOptions)
        const page = await context.newPage()
        const problems = []
        page.on('pageerror', (error) => {
            problems.push(`page error: ${error.message}`)
        })
        page.on('console', (message) => {
            if (message.type() === 'error') {
                problems.push(`console error: ${message.text()}`)
            }
        })
        page.on('request', (request) => {
            if (!/^(data|about):/.test(request.url()) && !request.url().startsWith(origin)) {
                problems.push(`request to another server: ${request.url()}`)
            }
        })
        page.on('response', (response) => {
            if (response.status() >= 400) {
                problems.push(`${String(response.status())}: ${response.url()}`)
            }
        })
        await page.goto(origin, { waitUntil: 'networkidle' })
        return { page, problems, context }
    }

    // the page of the document: it is inside of a frame
    const pageOf = page => page.frameLocator('#page')
    const linksOf = page => pageOf(page).locator('[data-toc] a').evaluateAll(links => links.map(link => link.getAttribute('href')))
    const statusOf = page => page.locator('#status').textContent()
    const codeOf = page => page.locator('#code').textContent()
    const write = (page, text) => page.locator('#document').fill(text)

    // moves a slider with the keyboard, like somebody who uses the page
    const slide = async (page, name, key, times) => {
        await page.locator(`[name="${name}"]`).focus()
        for (let press = 0; press < times; press++) {
            await page.keyboard.press(key)
        }
    }

    test('shows a document with its table of contents', async () => {
        const { page, problems, context } = await openDemo()

        assert.deepEqual(await linksOf(page), FIRST_LINKS)
        assert.equal(await statusOf(page), '8 headings, all in the table of contents.')
        // the list is inside of the nav element and the container
        assert.equal(await pageOf(page).locator('aside > nav > ul[data-toc]').count(), 1)
        // rehype-slug gave the headings the ids of the links
        assert.equal(await pageOf(page).locator('h3#mix-the-batter').textContent(), 'Mix the batter')
        assert.deepEqual(problems, [])

        await context.close()
    })

    test('the code of a page without changed settings has no options', async () => {
        const { page, context } = await openDemo()
        const code = await codeOf(page)

        assert.ok(code.startsWith('// next.config.mjs\nimport createMDX from \'@next/mdx\'\n'))
        assert.ok(code.includes('        remarkPlugins: [\'remark-table-of-contents\'],\n'))
        assert.ok(code.includes('        rehypePlugins: [\'rehype-slug\'],\n'))
        assert.equal(await page.locator('#code-hint').textContent(), 'For next.js with @next/mdx. Install the plugins with npm i remark-table-of-contents@beta rehype-slug.')

        await context.close()
    })

    test('updates the table of contents while somebody types', async () => {
        const { page, problems, context } = await openDemo()

        await write(page, '# One\n\n%toc%\n\n## Two\n\n## Two\n')

        // two headings with the same text: the second one gets a number
        assert.deepEqual(await linksOf(page), ['#one', '#two', '#two-1'])
        assert.equal(await pageOf(page).locator('h2#two-1').count(), 1)
        assert.equal(await statusOf(page), '3 headings, all in the table of contents.')
        assert.deepEqual(problems, [])

        await context.close()
    })

    test('"Document" shows the document that the plugin created', async () => {
        const { page, context } = await openDemo()

        await write(page, '# One\n\n%toc%\n\n## Two\n')
        await page.click('#show-output')

        assert.equal(await page.locator('#output').textContent(), '# One\n\n<aside>\n  <nav>\n    * [One](#one)\n      * [Two](#two)\n  </nav>\n</aside>\n\n## Two\n')
        assert.equal(await page.locator('#page').isVisible(), false)
        assert.equal(await page.locator('#show-output').getAttribute('aria-pressed'), 'true')

        await page.click('#show-page')

        assert.equal(await page.locator('#page').isVisible(), true)
        assert.equal(await page.locator('#output-box').isVisible(), false)

        await context.close()
    })

    test('a click on a link of the table of contents moves the page to its heading', async () => {
        const { page, problems, context } = await openDemo()
        const scrollTop = () => page.evaluate(() => document.getElementById('page').contentDocument.scrollingElement.scrollTop)

        assert.equal(await scrollTop(), 0)

        await pageOf(page).locator('[data-toc] a[href="#steps"]').click()

        assert.ok(await scrollTop() > 0)
        // the frame still shows the document, it did not go somewhere else
        assert.deepEqual(await linksOf(page), FIRST_LINKS)
        assert.equal(page.url(), `${origin}/`)
        assert.deepEqual(problems, [])

        await context.close()
    })

    test('a link of the document does not leave the page', async () => {
        const { page, problems, context } = await openDemo()

        await write(page, '# One\n\n%toc%\n\n[somewhere else](https://example.com/)\n')
        await pageOf(page).locator('a[href="https://example.com/"]').click()

        assert.deepEqual(await linksOf(page), ['#one'])
        assert.deepEqual(problems, [])

        await context.close()
    })

    test('html of the document does not run scripts', async () => {
        const { page, problems, context } = await openDemo()

        await page.selectOption('[name="mdx"]', '')
        // the image can not load: a browser that runs scripts would call the handler
        await write(page, '# One\n\n%toc%\n\n<img alt="broken" src="data:image/png;base64,AAAA" onerror="parent.document.title = \'a script did run\'">\n')
        await pageOf(page).locator('img[alt="broken"]').waitFor({ state: 'attached' })
        await page.waitForTimeout(250)

        assert.equal(await page.title(), 'remark-table-of-contents: try it')
        assert.deepEqual(await linksOf(page), ['#one'])
        // the browser reports that it did not run the handler
        assert.ok(problems.length > 0)
        assert.deepEqual(problems.filter(problem => !problem.includes('Blocked script execution')), [])

        await context.close()
    })

    test('the heading levels: the status, the page and the code follow the sliders', async () => {
        const { page, context } = await openDemo()

        await slide(page, 'maxDepth', 'ArrowLeft', 4)

        assert.deepEqual(await linksOf(page), ['#pancakes', '#ingredients', '#steps', '#variations'])
        assert.equal(await statusOf(page), '8 headings, 4 in the table of contents.')
        assert.ok((await codeOf(page)).includes('            [\'remark-table-of-contents\', {\n                maxDepth: 2,\n            }],\n'))

        await slide(page, 'minDepth', 'ArrowRight', 1)

        assert.deepEqual(await linksOf(page), ['#ingredients', '#steps', '#variations'])
        assert.ok((await codeOf(page)).includes('                minDepth: 2,\n                maxDepth: 2,\n'))

        // from level 3 to level 2: no heading can match
        await slide(page, 'minDepth', 'ArrowRight', 1)

        assert.deepEqual(await linksOf(page), [])
        assert.equal(await statusOf(page), 'None of the 8 headings is between level 3 and level 2: the placeholder got removed.')
        assert.equal(await pageOf(page).locator('body').evaluate(body => body.textContent.includes('%toc%')), false)

        await context.close()
    })

    test('the elements around the list follow the settings', async () => {
        const { page, problems, context } = await openDemo()

        await page.check('[name="isListOrdered"]')
        await page.selectOption('[name="containerTagName"]', 'div')
        await page.fill('[name="containerId"]', 'my-toc')
        await page.fill('[name="containerClass"]', '  first   second ')
        await page.fill('[name="navLabel"]', 'Chapters of Chris\' recipe')

        assert.equal(await pageOf(page).locator('div#my-toc.first.second > nav[aria-label="Chapters of Chris\' recipe"] > ol[data-toc]').count(), 1)
        assert.ok((await codeOf(page)).includes(`            ['remark-table-of-contents', {
                isListOrdered: true,
                containerTagName: 'div',
                containerAttributes: {
                    id: 'my-toc',
                    class: ['first', 'second'],
                },
                navAttributes: {
                    'aria-label': 'Chapters of Chris\\' recipe',
                },
            }],
`))

        await page.uncheck('[name="hasContainer"]')
        await page.uncheck('[name="hasNav"]')

        // the list is alone, the settings of the elements are turned off
        assert.equal(await pageOf(page).locator('body > ol[data-toc]').count(), 1)
        assert.equal(await pageOf(page).locator('nav, #my-toc').count(), 0)
        assert.equal(await page.locator('[name="containerId"]').isDisabled(), true)
        assert.equal(await page.locator('[name="navLabel"]').isDisabled(), true)
        assert.ok((await codeOf(page)).includes('                isListOrdered: true,\n                hasContainer: false,\n                hasNav: false,\n            }],\n'))
        assert.deepEqual(problems, [])

        await context.close()
    })

    test('markdown: the code is a remark script, the document has html elements', async () => {
        const { page, problems, context } = await openDemo()

        await page.selectOption('[name="mdx"]', '')
        await write(page, '# One\n\n%toc%\n')
        await page.click('#show-output')

        assert.equal(await codeOf(page), `import { remark } from 'remark'
import remarkTableOfContents from 'remark-table-of-contents'

const file = await remark()
    .use(remarkTableOfContents, {
        mdx: false,
    })
    .process(markdown)

console.log(String(file))
`)
        assert.equal(await page.locator('#output').textContent(), '# One\n\n<aside>\n\n<nav>\n\n* [One](#one)\n\n</nav>\n\n</aside>\n')
        assert.ok((await page.locator('#code-hint').textContent()).startsWith('For a script that uses remark. Install them with npm i remark-table-of-contents@beta remark.'))
        assert.equal(await pageOf(page).locator('aside > nav > ul[data-toc] a[href="#one"]').count(), 1)
        assert.deepEqual(problems, [])

        await context.close()
    })

    test('a document without the placeholder: the status tells what to add', async () => {
        const { page, context } = await openDemo()

        await page.fill('[name="placeholder"]', '[[toc]]')

        assert.equal(await statusOf(page), 'Your document has no placeholder: add a line with [[toc]] where the table of contents should be.')
        assert.equal(await page.locator('#status').evaluate(status => status.classList.contains('problem')), true)
        assert.deepEqual(await linksOf(page), [])
        assert.ok((await codeOf(page)).includes('                placeholder: \'[[toc]]\',\n'))

        await write(page, '# One\n\n\\[\\[toc]]\n\n%toc%\n\n\\[\\[toc]]\n')

        assert.equal(await statusOf(page), '1 heading, all in the table of contents. Your document has 2 placeholders, each one got a table of contents.')
        assert.equal(await page.locator('#status').evaluate(status => status.classList.contains('problem')), false)
        assert.deepEqual(await linksOf(page), ['#one', '#one'])

        await context.close()
    })

    test('a document without headings: the placeholder gets removed', async () => {
        const { page, problems, context } = await openDemo()

        await write(page, 'Some text.\n\n%toc%\n')

        assert.equal(await statusOf(page), 'Your document has no headings yet. A page without headings has no table of contents: the placeholder got removed.')
        assert.equal(await pageOf(page).locator('body').evaluate(body => body.textContent.trim()), 'Some text.')
        assert.deepEqual(problems, [])

        await context.close()
    })

    test('MDX with an error: the status tells where it is, the page stays as it was', async () => {
        const { page, problems, context } = await openDemo()

        await write(page, '# One\n\n%toc%\n\n<div>\n')

        const status = await statusOf(page)
        assert.ok(status.startsWith('MDX can not read your document: '), status)
        assert.ok(status.endsWith('Fix it to see the page again, or set your documents to markdown.'), status)
        assert.ok(status.includes('(line 5)'), status)
        assert.equal(await page.locator('#status').evaluate(element => element.classList.contains('problem')), true)
        assert.deepEqual(await linksOf(page), FIRST_LINKS)

        // markdown accepts the same document
        await page.selectOption('[name="mdx"]', '')

        assert.equal(await statusOf(page), '1 heading, all in the table of contents.')
        assert.deepEqual(await linksOf(page), ['#one'])
        assert.deepEqual(problems, [])

        await context.close()
    })

    test('MDX: a component of the document is a box with its name, a jsx element is html', async () => {
        const { page, problems, context } = await openDemo()

        await write(page, '<article className="recipe">\n\n# One\n\n%toc%\n\n<Rating stars={5} />\n\n</article>\n')

        assert.equal(await pageOf(page).locator('article.recipe > aside > nav > ul[data-toc] a[href="#one"]').count(), 1)
        assert.equal(await pageOf(page).locator('article.recipe > div[data-component="Rating"]').count(), 1)
        assert.deepEqual(problems, [])

        await context.close()
    })

    test('"Start again" brings the first document back', async () => {
        const { page, context } = await openDemo()

        await write(page, '# One\n\n%toc%\n')
        await page.click('#reset')

        assert.ok((await page.locator('#document').inputValue()).startsWith('# Pancakes\n\n%toc%\n'))
        assert.deepEqual(await linksOf(page), FIRST_LINKS)

        await context.close()
    })

    test('"Copy code" copies the code', async () => {
        const { page, context } = await openDemo({ permissions: ['clipboard-read', 'clipboard-write'] })

        await page.check('[name="isListOrdered"]')
        await page.click('#copy')
        await page.locator('#copy', { hasText: 'Copied' }).waitFor()

        // the clipboard of windows has its own line endings
        const copied = await page.evaluate(() => window.navigator.clipboard.readText())

        assert.equal(copied.replaceAll('\r\n', '\n'), await codeOf(page))
        assert.ok(copied.includes('isListOrdered: true,'))

        await context.close()
    })

    test('the theme follows the system and the setting', async () => {
        const { page, context } = await openDemo({ colorScheme: 'dark' })
        const theme = () => page.evaluate(() => document.documentElement.dataset.theme)
        const pageColors = () => page.evaluate(() => document.getElementById('page').contentDocument.getElementById('styles').textContent.match(/color-scheme: (\w+)/)[1])

        assert.equal(await theme(), 'dark')
        assert.equal(await pageColors(), 'dark')

        await page.selectOption('[name="theme"]', 'light')

        assert.equal(await theme(), 'light')
        assert.equal(await pageColors(), 'light')

        // like the system again: dark, until the system changes
        await page.selectOption('[name="theme"]', '')

        assert.equal(await theme(), 'dark')

        await page.emulateMedia({ colorScheme: 'light' })
        await page.waitForFunction(() => document.documentElement.dataset.theme === 'light')

        assert.equal(await pageColors(), 'light')

        await context.close()
    })

    test('fits on a phone: nothing is wider than the screen', async () => {
        const { page, problems, context } = await openDemo({ viewport: { width: 390, height: 844 } })

        assert.equal(await page.evaluate(() => document.scrollingElement.scrollWidth <= window.innerWidth), true)
        assert.deepEqual(await linksOf(page), FIRST_LINKS)
        assert.deepEqual(problems, [])

        await context.close()
    })

    test('the licenses of the packages that the page runs are part of it', async () => {
        const response = await fetch(`${origin}/LICENSES.txt`)
        const licenses = await response.text()

        assert.equal(response.status, 200)
        for (const name of ['unified', 'remark-parse', 'remark-mdx', 'rehype-slug', 'github-slugger', 'escape-goat']) {
            assert.match(licenses, new RegExp(`^${name} \\d+\\.\\d+\\.\\d+ \\(`, 'm'))
        }
        assert.match(licenses, /Permission is hereby granted, free of charge/)
    })

})
