import { Suspense } from 'react';
import { getPublishedGames } from '@/lib/games';
import { GamesPage } from '@/views/games.page';

export const dynamic = 'force-dynamic';

export default async function Page() {
    const { games } = await getPublishedGames();

    return (
        <Suspense fallback={<div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10" />}>
            <GamesPage initialGames={games} />
        </Suspense>
    );
}
