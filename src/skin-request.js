const SKIN_PROVIDERS = [
    { hostname: 'minotar.net', url: id => `https://minotar.net/skin/${id}` },
    { hostname: 'crafthead.net', url: id => `https://crafthead.net/skin/${id}` },
]

/**
 * @namespace
 */
const skinRequest = {}

/**
 * Resolve a Minecraft player name to a downloadable skin URL.
 *
 * PlayerDB is used because the official lookup endpoint sends no CORS headers.
 *
 * @param {string} username Minecraft player name.
 * @returns {Promise<string>} Skin URL.
 */
skinRequest.getPlayerSkin = async username => {
    const response = await fetch(`https://playerdb.co/api/player/minecraft/${encodeURIComponent(username)}`).catch(() => null)

    if (!response) throw new Error('Player lookup failed')

    const result = await response.json().catch(() => null)
    if (!result?.success) throw new Error('Player not found')

    return SKIN_PROVIDERS[0].url(result.data.player.raw_id)
}

/**
 * Fetch a skin image, falling back to the other provider for minotar or crafthead URLs.
 *
 * @param {string} url Skin image URL.
 * @returns {Promise<Blob>} Skin image blob.
 */
skinRequest.fetchSkin = async url => {
    let response = await fetch(url).catch(() => null)

    if (!response || !response.ok) {
        const parsed = new URL(url)
        const failed = SKIN_PROVIDERS.find(provider => provider.hostname === parsed.hostname)
        if (failed && parsed.pathname.startsWith('/skin/')) {
            const id = parsed.pathname.slice('/skin/'.length)
            for (const provider of SKIN_PROVIDERS) {
                if (provider === failed) continue
                const candidate = await fetch(provider.url(id)).catch(() => null)
                if (candidate?.ok) {
                    response = candidate
                    break
                }
            }
        }
    }

    if (!response) throw new Error('Skin request failed')
    if (!response.ok) throw new Error(`Skin request failed: ${response.status}`)
    return response.blob()
}

export default skinRequest
