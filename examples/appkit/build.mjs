import { build } from 'esbuild'
import { parse, compileScript } from '@vue/compiler-sfc'
import { cp, readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const here = dirname(fileURLToPath(import.meta.url))
// The example bundles the packages from source, so it shows the repository as it is.
const source = (path) => resolve(here, '../../packages', path)
await build({
  entryPoints: [resolve(here, 'src/main.ts')],
  outfile: resolve(here, 'dist/main.mjs'),
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  sourcemap: true,
  define: {
    'process.env.NODE_ENV': '"production"',
    __VUE_OPTIONS_API__: 'true',
    __VUE_PROD_DEVTOOLS__: 'false',
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
  },
  alias: {
    '#mavis': source('desktop/src/index.ts'),
    '@getcortexlabs/mavis-core/experimental': source('core/src/experimental.ts'),
    '@getcortexlabs/mavis-core/vue': source('core/src/vue/index.ts'),
    '@getcortexlabs/mavis-core': source('core/src/index.ts'),
  },
  plugins: [
    {
      name: 'shared-vue-screens',
      setup(build) {
        build.onLoad({ filter: /\.vue$/ }, async ({ path }) => {
          const source = await readFile(path, 'utf8')
          const { descriptor, errors } = parse(source, { filename: path })
          if (errors.length) throw errors[0]
          const id = createHash('sha256').update(path).digest('hex').slice(0, 8)
          const script = compileScript(descriptor, { id, inlineTemplate: true })
          return { contents: script.content, loader: 'ts', resolveDir: dirname(path) }
        })
      },
    },
  ],
})
await cp(source('desktop/fonts'), resolve(here, 'dist/fonts'), { recursive: true })
console.log('Built Directory from the existing shared Vue screens and store.')
