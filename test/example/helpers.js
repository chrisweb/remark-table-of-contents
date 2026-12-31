import { execFileSync, spawn } from 'node:child_process'
import { createConnection, createServer } from 'node:net'
import { fileURLToPath } from 'node:url'

const exampleFolder = fileURLToPath(new URL('../../examples/next-js-app-dir-mdx/', import.meta.url))

// asks the system for a port that is free
const findFreePort = () => {
    return new Promise((resolve, reject) => {
        const server = createServer()
        server.once('error', reject)
        server.listen(0, '127.0.0.1', () => {
            const { port } = server.address()
            server.close(() => {
                resolve(port)
            })
        })
    })
}

const isListening = (port) => {
    return new Promise((resolve) => {
        const socket = createConnection({ port, host: '127.0.0.1' })
        socket.once('connect', () => {
            socket.destroy()
            resolve(true)
        })
        socket.once('error', () => {
            resolve(false)
        })
    })
}

const waitFor = async (condition, description) => {
    for (let attempt = 0; attempt < 300; attempt++) {
        if (await condition()) {
            return
        }
        await new Promise((resolve) => {
            setTimeout(resolve, 100)
        })
    }
    throw new Error(`timeout: ${description}`)
}

// stops a server and the processes it started: next dev runs the
// server in a child process, which would survive its parent
const stopProcessTree = (server) => {
    if (process.platform === 'win32') {
        execFileSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' })
    } else {
        // the server got started as the leader of its own
        // process group, a negative id stops the whole group
        process.kill(-server.pid)
    }
}

// starts a server of the next.js example and returns its url and a
// function to stop it, the command is "start" (the production server, the
// example has to be built: "npm run example-build") or "dev"
export const startExample = async (command) => {
    const port = await findFreePort()
    let output = ''
    let hasExited = false

    // next.js gets started with node (not with npx or npm): the server
    // is that process, which can then be stopped on every system
    const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', command, '--port', String(port), '--hostname', '127.0.0.1'], {
        cwd: exampleFolder,
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: process.platform !== 'win32',
    })
    server.stdout.on('data', (data) => {
        output += String(data)
    })
    server.stderr.on('data', (data) => {
        output += String(data)
    })
    server.once('exit', () => {
        hasExited = true
    })

    const stop = async () => {
        if (!hasExited) {
            stopProcessTree(server)
        }
        await waitFor(() => hasExited, 'the server of the example did not stop')
        await waitFor(async () => !(await isListening(port)), `port ${String(port)} is still in use`)
    }

    try {
        await waitFor(async () => {
            if (hasExited) {
                throw new Error(`the server of the example did not start:\n${output}`)
            }
            return isListening(port)
        }, `the server of the example does not listen:\n${output}`)
    } catch (error) {
        await stop()
        throw error
    }

    return { url: `http://127.0.0.1:${String(port)}`, stop }
}
