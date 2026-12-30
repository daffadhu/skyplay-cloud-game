import { Suspense } from 'react';
import { GamesPage } from '@/views/games.page';

export default function Page() {
    return (
        <Suspense fallback={<div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10" />}>
            <GamesPage />
        </Suspense>
    );
}
