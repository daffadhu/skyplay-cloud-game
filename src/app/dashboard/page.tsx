import { getPublishedGames } from '@/lib/games';
import { DashboardPage } from '@/views/dashboard.page';

export const dynamic = 'force-dynamic';

export default async function Page() {
    const { games } = await getPublishedGames();
    return <DashboardPage games={games} />;
}
