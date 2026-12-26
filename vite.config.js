import { defineConfig } from 'vite'

const LICENSE_HEADER = '// @license magnet:?xt=urn:btih:8e4f440f4c65981c5bf93c76d35135ba5064d8b7&dn=apache-2.0.txt Apache-2.0'
const LICENSE_FOOTER = '// @license-end'

/**
 * Wrap every emitted JavaScript chunk in the Apache-2.0 license magnet marker.
 *
 * @returns {import('vite').Plugin}
 */
const licenseMagnetPlugin = () => ({
    name: 'license-magnet',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
        for (const chunk of Object.values(bundle)) {
            if (chunk.type !== 'chunk' || !chunk.fileName.endsWith('.js')) continue

            const code = chunk.code.endsWith('\n') ? chunk.code : `${chunk.code}\n`
            chunk.code = `${LICENSE_HEADER}\n${code}${LICENSE_FOOTER}`
        }
    },
})

export default defineConfig({
    plugins: [licenseMagnetPlugin()],
})
