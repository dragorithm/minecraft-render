/**
 * @namespace
 */
const skinRequest = {}

/**
 * Resolve a Minecraft player name to a downloadable skin URL.
 *
 * @param {string} username Minecraft player name.
 * @returns {Promise<string>} Skin URL.
 */
skinRequest.getPlayerSkin = async username => {
    const path = `/minecraft/profile/lookup/name/${encodeURIComponent(username)}`
    let response = await fetch(`/api/minecraft${path}`).catch(() => null)

    if (!response || !(response.headers.get('content-type') ?? '').includes('application/json')) {
        response = await fetch(`https://api.minecraftservices.com${path}`)
    }

    if (!response.ok) throw new Error('Player not found')

    const { id } = await response.json()
    return `https://crafatar.com/skins/${id}`
}

/**
 * Fetch a skin image, falling back to mc-heads when crafatar fails.
 *
 * @param {string} url Skin image URL.
 * @returns {Promise<Blob>} Skin image blob.
 */
skinRequest.fetchSkin = async url => {
    let response = await fetch(url).catch(() => null)

    if (!response || !response.ok) {
        const parsed = new URL(url)
        if (parsed.hostname === 'crafatar.com' && parsed.pathname.startsWith('/skins/')) {
            const id = parsed.pathname.slice('/skins/'.length)
            const providers = [
                `/api/mc-heads/skin/${id}`,
                `/api/minotar/skin/${id}`,
                `https://mc-heads.net/skin/${id}`,
                `https://minotar.net/skin/${id}`,
            ]

            for (const provider of providers) {
                const candidate = await fetch(provider).catch(() => null)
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
