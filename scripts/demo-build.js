// builds the demo page (examples/demo) into .demo-build: copies the files of
// the page and bundles its pipeline (remark, the plugin of this repository
// and the packages they need) into one file, for the browser
// the build of the plugin has to exist: npm run build
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = fileURLToPath(new URL('..', import.meta.url))
const source = path.join(root, 'examples', 'demo')
const destination = path.join(root, '.demo-build')

rmSync(destination, { recursive: true, force: true })
cpSync(source, destination, { recursive: true })

const result = await build({
    entryPoints: [path.join(source, 'remark.js')],
    outfile: path.join(destination, 'remark.js'),
    bundle: true,
    format: 'esm',
    minify: true,
    // the oldest browser the page has to work in is the safari of iOS 16
    target: 'safari16',
    legalComments: 'none',
    metafile: true,
    logLevel: 'warning',
})

// the licenses of the packages that are in the bundle: their code is part of
// the page, their license asks for the copyright notice to come with it
const packages = new Map()

for (const input of Object.keys(result.metafile.inputs)) {
    const parts = input.split('node_modules/')
    const name = parts.at(-1)?.split('/').slice(0, parts.at(-1).startsWith('@') ? 2 : 1).join('/')
    if (parts.length > 1 && name !== undefined && !packages.has(name)) {
        packages.set(name, path.join(root, parts.slice(0, -1).join('node_modules/'), 'node_modules', name))
    }
}

let licenses = 'The demo page runs these open source packages in your browser (they are\nin the file remark.js), thanks to their authors.\n\nThe plugin itself, remark-table-of-contents, has the MIT license:\nhttps://github.com/chrisweb/remark-table-of-contents/blob/main/LICENSE\n'

for (const [name, folder] of [...packages].sort(([a], [b]) => a.localeCompare(b))) {
    const manifest = JSON.parse(readFileSync(path.join(folder, 'package.json'), 'utf8'))
    const file = ['license', 'LICENSE', 'license.md', 'LICENSE.md', 'license.txt', 'LICENSE.txt'].map(candidate => path.join(folder, candidate)).find(candidate => existsSync(candidate))
    const text = file === undefined ? `License: ${String(manifest.license)}` : readFileSync(file, 'utf8').replaceAll('\r\n', '\n').trim()
    licenses += `\n${'-'.repeat(72)}\n${name} ${manifest.version} (${String(manifest.license)})\n${'-'.repeat(72)}\n\n${text}\n`
}

writeFileSync(path.join(destination, 'LICENSES.txt'), licenses)

const size = Math.round(result.metafile.outputs[Object.keys(result.metafile.outputs)[0]].bytes / 1024)
console.log(`demo page built in .demo-build (remark.js: ${String(size)} kB, ${String(packages.size)} packages)`)
