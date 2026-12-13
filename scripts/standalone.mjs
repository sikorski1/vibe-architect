import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'

// Use the same entry point as the website. Inlining also lets file:// pages
// load the WebGL textures without cross-origin requests to neighboring files.
const { output } = await build({
  logLevel: 'warn',
  build: {
    write: false,
    assetsInlineLimit: 10_000_000,
    rolldownOptions: { output: { codeSplitting: false } },
    reportCompressedSize: false,
  },
})

const script = output.find(asset => asset.type === 'chunk')
const styles = output.find(asset => asset.fileName.endsWith('.css'))
const page = output.find(asset => asset.fileName === 'index.html')
if (!script || !styles || !page || output.length !== 3) throw Error('Expected one script, stylesheet and page')

const icon = await readFile('public/favicon.svg', 'base64')
const html = page.source
  .replace('/favicon.svg', 'data:image/svg+xml;base64,' + icon)
  .replace(/<script [^>]+><\/script>/, () => '<script type="module">' + script.code.replace(/<\/script/gi, '<\\/script') + '</script>')
  .replace(/<link rel="stylesheet" [^>]+>/, () => '<style>' + styles.source + '</style>')

await mkdir('dist', { recursive: true })
await writeFile('dist/Apartment.html', html)
console.log('Open dist/Apartment.html directly in a browser.')
