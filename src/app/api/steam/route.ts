import { NextRequest, NextResponse } from 'next/server'

const STEAM_API_KEY = process.env.STEAM_API_KEY

interface SteamGame {
    appid: number
    name: string
    playtime_forever: number
    img_icon_url: string
}

interface SteamOwnedGamesResponse {
    response: {
        game_count: number
        games: SteamGame[]
    }
}

interface ResolveVanityResponse {
    response: {
        success: number
        steamid?: string
        message?: string
    }
}

// Resolve vanity URL to Steam ID 64
async function resolveVanityUrl(vanityUrl: string): Promise<string | null> {
    try {
        const response = await fetch(
            `https://api.steampowered.com/ISteamUser/ResolveVanityURL/v1/?key=${STEAM_API_KEY}&vanityurl=${vanityUrl}`
        )
        const data: ResolveVanityResponse = await response.json()

        if (data.response.success === 1 && data.response.steamid) {
            return data.response.steamid
        }
        return null
    } catch {
        return null
    }
}

// Check if input is a 64-bit Steam ID
function isSteamId64(input: string): boolean {
    return /^\d{17}$/.test(input)
}

// Extract vanity URL from full Steam profile URL or return as-is
function extractSteamInput(input: string): string {
    // Remove trailing slashes
    input = input.replace(/\/+$/, '')

    // Handle full URL: steamcommunity.com/id/username
    const vanityMatch = input.match(/steamcommunity\.com\/id\/([^\/]+)/i)
    if (vanityMatch) {
        return vanityMatch[1]
    }

    // Handle full URL: steamcommunity.com/profiles/76561198xxxxxxxxx
    const profileMatch = input.match(/steamcommunity\.com\/profiles\/(\d{17})/i)
    if (profileMatch) {
        return profileMatch[1]
    }

    // Return as-is (could be vanity name or steam id)
    return input
}

export async function GET(request: NextRequest) {
    const steamInput = request.nextUrl.searchParams.get('steamId')

    if (!steamInput) {
        return NextResponse.json(
            { error: 'Steam ID is required' },
            { status: 400 }
        )
    }

    if (!STEAM_API_KEY) {
        return NextResponse.json(
            { error: 'Steam API key not configured' },
            { status: 500 }
        )
    }

    try {
        // Extract and normalize input
        const cleanInput = extractSteamInput(steamInput.trim())

        let steamId64: string

        // Check if it's already a Steam ID 64
        if (isSteamId64(cleanInput)) {
            steamId64 = cleanInput
        } else {
            // Try to resolve vanity URL
            const resolved = await resolveVanityUrl(cleanInput)
            if (!resolved) {
                return NextResponse.json(
                    { error: `Could not find Steam profile for "${cleanInput}". Make sure the username is correct.` },
                    { status: 404 }
                )
            }
            steamId64 = resolved
        }

        // Fetch owned games from Steam API
        const response = await fetch(
            `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${STEAM_API_KEY}&steamid=${steamId64}&include_appinfo=true&include_played_free_games=true`,
            { next: { revalidate: 300 } }
        )

        if (!response.ok) {
            throw new Error('Failed to fetch from Steam API')
        }

        const data: SteamOwnedGamesResponse = await response.json()

        if (!data.response || !data.response.games) {
            return NextResponse.json(
                { error: 'No games found. Make sure your Steam profile and game details are PUBLIC.' },
                { status: 404 }
            )
        }

        // Calculate total playtime from ALL games
        const totalPlaytimeHours = data.response.games.reduce(
            (sum, game) => sum + Math.round(game.playtime_forever / 60), 0
        )

        // Transform and sort by playtime - only return top 20
        const games = data.response.games
            .map((game) => ({
                appId: game.appid.toString(),
                name: game.name,
                playtimeHours: Math.round(game.playtime_forever / 60),
                imgUrl: `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.appid}/header.jpg`,
            }))
            .sort((a, b) => b.playtimeHours - a.playtimeHours)
            .slice(0, 20)

        return NextResponse.json({
            steamId: steamId64,
            gameCount: data.response.game_count,
            totalPlaytimeHours,
            games,
        })
    } catch (error) {
        console.error('Steam API error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch Steam data. Make sure the Steam ID is correct and profile is public.' },
            { status: 500 }
        )
    }
}
