import { GAMES_CATALOG } from '@/data/games.data';
import { GameDetailPage } from '@/views/game.detail.page';

export function generateStaticParams() {
    return GAMES_CATALOG.map((game) => ({
        slug: game.slug,
    }));
}

export default function Page() {
    return <GameDetailPage />;
}
