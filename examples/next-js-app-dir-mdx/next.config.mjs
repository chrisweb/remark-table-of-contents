import createMDX from '@next/mdx'
import path from 'node:path'

// Turbopack (the default bundler of next.js) needs options that are
// serializable: a plugin is a string, its name or its path, and next.js
// loads the default export of that module
// in your own project use the name of the package:
// ['remark-table-of-contents', { /* options */ }]
// this example uses the path to the build that is in this repository
const remarkTableOfContents = path.join(import.meta.dirname, '..', '..', 'dist', 'index.js')

const withMDX = createMDX({
    extension: /\.mdx?$/,
    options: {
        remarkPlugins: [
            [remarkTableOfContents, {
                containerAttributes: {
                    id: 'myCustomId',
                    class: ['myFirstCssClass', 'mySecondCssClass'],
                },
                navAttributes: {
                    'aria-label': 'table of contents',
                },
            }],
        ],
        rehypePlugins: [
            // adds the ids to the headings, the
            // links of the toc need them
            'rehype-slug',
        ],
    },
})

/** @type {import('next').NextConfig} */
const nextConfig = {
    pageExtensions: ['ts', 'tsx', 'js', 'jsx', 'md', 'mdx'],
    outputFileTracingRoot: import.meta.dirname,
    // next dev creates an AGENTS.md file (rules and upgrade instructions for
    // AI agents) in the root of a project, an example does not need it
    agentRules: false,
    experimental: {
        agentUpgrade: false,
    },
}

export default withMDX(nextConfig)
