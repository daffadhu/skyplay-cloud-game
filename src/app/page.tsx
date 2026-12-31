import { getPublishedGames } from '@/lib/games';
import { getActivePlans } from '@/lib/plans';
import { HomePage } from '@/views/home.page';

export const dynamic = 'force-dynamic';

export default async function Page() {
    const [plans, gamesResult] = await Promise.all([
        getActivePlans()
            .then((result) => result.plans)
            .catch(() => undefined),
        getPublishedGames().catch(() => undefined),
    ]);

    return <HomePage activePlans={plans} games={gamesResult?.games} />;
}
