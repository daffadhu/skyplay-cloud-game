import { NextResponse } from 'next/server';
import { getPublishedGames } from '@/lib/games';

export async function GET(): Promise<NextResponse> {
    const { games, cached } = await getPublishedGames();
    return NextResponse.json(
        { games, cached },
        {
            headers: {
                'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
            },
        },
    );
}
