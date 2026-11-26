// Turns the `vite build --mode artifact` output into a single page for claude.ai hosting:
// strips the document skeleton (the host adds its own) and inlines the CSS and JS bundles.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = 'dist-artifact'
const html = readFileSync(join(dir, 'index.html'), 'utf8')
const read = (p) => readFileSync(join(dir, p.replace(/^\.\//, '')), 'utf8')

const css = [...html.matchAll(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)].map((m) => read(m[1])).join('\n')
const js = [...html.matchAll(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g)].map((m) => read(m[1])).join('\n')
const title = html.match(/<title>(.*?)<\/title>/)?.[1] ?? 'Mitti'

const page = `<title>${title}</title>
<meta name="description" content="Handmade ceramics store template.">
<style>
${css}
</style>
<div id="root"></div>
<script type="module">
${js.replace(/<\/script/gi, '<\\/script')}
</script>
`
writeFileSync(join(dir, 'mitti.html'), page)
console.log(`Wrote ${join(dir, 'mitti.html')} (${(page.length / 1024).toFixed(0)} KB)`)
