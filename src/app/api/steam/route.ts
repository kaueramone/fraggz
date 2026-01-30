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

export async function GET(request: NextRequest) {
    const steamId = request.nextUrl.searchParams.get('steamId')

    if (!steamId) {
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
        // Fetch owned games from Steam API
        const response = await fetch(
            `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${STEAM_API_KEY}&steamid=${steamId}&include_appinfo=true&include_played_free_games=true`,
            { next: { revalidate: 300 } } // Cache for 5 minutes
        )

        if (!response.ok) {
            throw new Error('Failed to fetch from Steam API')
        }

        const data: SteamOwnedGamesResponse = await response.json()

        if (!data.response || !data.response.games) {
            return NextResponse.json(
                { error: 'No games found or profile is private' },
                { status: 404 }
            )
        }

        // Transform and sort by playtime
        const games = data.response.games
            .map((game) => ({
                appId: game.appid.toString(),
                name: game.name,
                playtimeHours: Math.round(game.playtime_forever / 60),
                imgUrl: `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.appid}/header.jpg`,
            }))
            .sort((a, b) => b.playtimeHours - a.playtimeHours)
            .slice(0, 20) // Top 20 games

        return NextResponse.json({
            gameCount: data.response.game_count,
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
