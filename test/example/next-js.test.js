import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { chromium } from 'playwright'
import { startExample } from './helpers.js'

// tests the next.js example in a real browser: next.js (Turbopack) loads
// the plugin by its path, rehype-slug adds the ids to the headings
// the tests run twice, with the production server (next start) and with
// the development server (next dev)

const testExample = (command) => {

    let example
    let browser
    let page
    // what went wrong in the page: errors and failed requests
    let problems

    before(async () => {
        example = await startExample(command)
        browser = await chromium.launch()
        page = await browser.newPage()
        page.on('pageerror', (error) => {
            problems.push(`page error: ${error.message}`)
        })
        page.on('console', (message) => {
            if (message.type() === 'error') {
                problems.push(`console error: ${message.text()}`)
            }
        })
        page.on('response', (response) => {
            if (response.status() >= 400) {
                problems.push(`${String(response.status())}: ${response.url()}`)
            }
        })
    })

    // the server gets stopped even when a test (or the browser) fails
    after(async () => {
        try {
            await browser?.close()
        } finally {
            await example?.stop()
        }
    })

    // reads the toc of the page: the text of each link, where the
    // link goes to, how many lists are around it (its level) and
    // which element of the page has the id of the link
    const readToc = () => {
        return page.evaluate(() => {
            const links = [...document.querySelectorAll('#myCustomId > nav > ul a')]
            return links.map((link) => {
                const target = document.getElementById(link.getAttribute('href').slice(1))
                let level = 0
                for (let element = link.parentElement; element.tagName !== 'NAV'; element = element.parentElement) {
                    if (element.tagName === 'UL') {
                        level++
                    }
                }
                return {
                    text: link.textContent,
                    href: link.getAttribute('href'),
                    level,
                    target: target === null ? null : `${target.tagName}: ${target.textContent}`,
                }
            })
        })
    }

    const open = async (path) => {
        problems = []
        await page.goto(example.url + path, { waitUntil: 'networkidle' })
    }

    test('the toc of the homepage links to the headings', async () => {
        await open('/')

        assert.deepEqual(await readToc(), [
            { text: 'Hello World!', href: '#hello-world', level: 1, target: 'H1: Hello World!' },
            { text: 'foo', href: '#foo', level: 2, target: 'H2: foo' },
            { text: 'bar', href: '#bar', level: 2, target: 'H2: bar' },
            { text: 'baz', href: '#baz', level: 3, target: 'H3: baz' },
            { text: 'jump up to depth 6', href: '#jump-up-to-depth-6', level: 6, target: 'H6: jump up to depth 6' },
            { text: 'jump down to depth 2', href: '#jump-down-to-depth-2', level: 2, target: 'H2: jump down to depth 2' },
        ])
        assert.deepEqual(problems, [])
    })

    test('the container and the nav element have the attributes of the options', async () => {
        await open('/')

        const container = page.locator('article > aside')
        assert.equal(await container.getAttribute('id'), 'myCustomId')
        assert.equal(await container.getAttribute('class'), 'myFirstCssClass mySecondCssClass')
        assert.equal(await container.locator('> nav').getAttribute('aria-label'), 'table of contents')
        assert.deepEqual(problems, [])
    })

    test('a click on a link of the toc goes to the heading', async () => {
        await open('/')

        await page.click('#myCustomId a[href="#jump-down-to-depth-2"]')

        assert.equal(new URL(page.url()).hash, '#jump-down-to-depth-2')
        assert.equal(await page.locator(':target').textContent(), 'jump down to depth 2')
        assert.deepEqual(problems, [])
    })

    test('the toc of a page that starts with a heading of depth 3', async () => {
        await open('/example-min-depth-not-1')

        assert.deepEqual(await readToc(), [
            { text: 'Hello World!', href: '#hello-world', level: 1, target: 'H3: Hello World!' },
            { text: 'foo', href: '#foo', level: 2, target: 'H4: foo' },
            { text: 'bar', href: '#bar', level: 2, target: 'H4: bar' },
            { text: 'baz', href: '#baz', level: 3, target: 'H5: baz' },
        ])
        assert.deepEqual(problems, [])
    })

}

describe('next.js example (next start)', () => {
    testExample('start')
})

describe('next.js example (next dev)', () => {
    testExample('dev')
})
