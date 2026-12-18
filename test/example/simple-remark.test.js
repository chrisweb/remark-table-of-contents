import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import test from 'node:test'
import { promisify } from 'node:util'

const exampleFolder = new URL('../../examples/simple-remark-example/', import.meta.url)

await test('the remark example prints its document with the toc', async () => {
    const { stdout } = await promisify(execFile)(process.execPath, ['index.js'], { cwd: exampleFolder })

    assert.equal(stdout, `<article>

# Hello World!

## foo

## bar

### baz

<aside>

<nav>

* [Hello World!](#hello-world)
  * [foo](#foo)
  * [bar](#bar)
    * [baz](#baz)

</nav>

</aside>

</article>

`)
})
