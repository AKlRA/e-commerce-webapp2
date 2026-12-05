// Bundles the Three.js vessel engine into a single theme asset, and with --zip
// packages theme/ into release/mitti-kiln-theme.zip for Online Store > Themes > Upload.
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, existsSync } from 'node:fs'

await build({
  entryPoints: ['src/kiln3d.js'],
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2020',
  outfile: 'theme/assets/kiln3d.js',
  legalComments: 'none',
  banner: { js: '/* Mitti Kiln 3D. Includes three.js (MIT License, Copyright 2010-2025 three.js authors). */' },
})
console.log('built theme/assets/kiln3d.js')

if (process.argv.includes('--zip')) {
  mkdirSync('release', { recursive: true })
  const out = 'release/mitti-kiln-theme.zip'
  if (existsSync(out)) rmSync(out)
  execFileSync('zip', ['-r', '-X', '-q', '../' + out, '.', '-x', '.*'], { cwd: 'theme', stdio: 'inherit' })
  console.log('packaged ' + out)
}
