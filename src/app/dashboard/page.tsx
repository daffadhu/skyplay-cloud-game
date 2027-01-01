import { redirect } from 'next/navigation';
import { getPublishedGames } from '@/lib/games';
import { getServerSessionUser } from '@/lib/session';
import { DashboardPage } from '@/views/dashboard.page';

export const dynamic = 'force-dynamic';

export default async function Page() {
    const sessionUser = await getServerSessionUser();
    if (!sessionUser) {
        redirect('/login?redirect=/dashboard');
    }

    const { games } = await getPublishedGames();
    return <DashboardPage games={games} />;
}
