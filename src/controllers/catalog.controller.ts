import { NextResponse } from 'next/server';
import { getPublishedGames } from '@/lib/games';
import { getActivePlans } from '@/lib/plans';

export const CatalogController = {
    async listGames(): Promise<NextResponse> {
        const { games, cached } = await getPublishedGames();
        return NextResponse.json(
            { games, cached },
            {
                headers: {
                    'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
                },
            },
        );
    },

    async listPlans(): Promise<NextResponse> {
        const { plans, cached } = await getActivePlans();
        return NextResponse.json({ plans, cached });
    },
};
