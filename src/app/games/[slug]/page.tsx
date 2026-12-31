import { notFound, permanentRedirect } from 'next/navigation';
import { getGameBySlugOrRedirect } from '@/lib/games';
import { GameDetailPage } from '@/views/game.detail.page';

export const dynamic = 'force-dynamic';

interface PageProps {
    params: Promise<{ slug: string }>;
}

export default async function Page({ params }: PageProps) {
    const { slug } = await params;
    const lookup = await getGameBySlugOrRedirect(slug);

    if (lookup.status === 'redirect') {
        permanentRedirect(`/games/${lookup.targetSlug}`);
    }

    if (lookup.status === 'not_found') {
        notFound();
    }

    return <GameDetailPage game={lookup.game} relatedGames={lookup.relatedGames} />;
}
