import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { GAMES_CATALOG } from '../src/data/games.data';

function loadEnvFile(filename: string): void {
    const filePath = resolve(process.cwd(), filename);
    if (!existsSync(filePath)) {
        return;
    }
    const content = readFileSync(filePath, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) {
            continue;
        }
        const eqIndex = line.indexOf('=');
        if (eqIndex <= 0) {
            continue;
        }
        const key = line.slice(0, eqIndex).trim();
        if (process.env[key] !== undefined) {
            continue;
        }
        let value = line.slice(eqIndex + 1).trim();
        if (
            (value.startsWith('"') && value.endsWith('"'))
            || (value.startsWith('\'') && value.endsWith('\''))
        ) {
            value = value.slice(1, -1);
        }
        process.env[key] = value;
    }
}

loadEnvFile('.env.local');
loadEnvFile('.env');

const prisma = new PrismaClient();

const DEFAULT_PLANS = [
    {
        id: 'daily',
        name: 'Daily Pass',
        priceIdr: 30000,
        durationDays: 1,
        isActive: true,
    },
    {
        id: 'weekly',
        name: 'Weekly Pass',
        priceIdr: 150000,
        durationDays: 7,
        isActive: true,
    },
    {
        id: 'monthly',
        name: 'Monthly Pass',
        priceIdr: 250000,
        durationDays: 30,
        isActive: true,
    },
];

async function main(): Promise<void> {
    for (const plan of DEFAULT_PLANS) {
        await prisma.plan.upsert({
            where: { id: plan.id },
            update: {},
            create: plan,
        });
    }
    console.log(`Seeded ${DEFAULT_PLANS.length} SkyPlay plans (idempotent).`);

    const catalogSlugs = GAMES_CATALOG.map((game) => game.slug);
    const [removedGames, removedFavorites, removedRecent] = await Promise.all([
        prisma.game.deleteMany({
            where: {
                slug: {
                    notIn: catalogSlugs,
                },
            },
        }),
        prisma.userFavorite.deleteMany({
            where: {
                gameSlug: {
                    notIn: catalogSlugs,
                },
            },
        }),
        prisma.userRecentGame.deleteMany({
            where: {
                gameSlug: {
                    notIn: catalogSlugs,
                },
            },
        }),
    ]);
    if (removedGames.count > 0 || removedFavorites.count > 0 || removedRecent.count > 0) {
        console.log(
            `Removed obsolete records: games=${removedGames.count}, favorites=${removedFavorites.count}, recent=${removedRecent.count}.`,
        );
    }

    const BATCH_SIZE = 50;
    for (let offset = 0; offset < GAMES_CATALOG.length; offset += BATCH_SIZE) {
        const batch = GAMES_CATALOG.slice(offset, offset + BATCH_SIZE);
        await prisma.$transaction(
            batch.map((game, batchIndex) => {
                const sortOrder = offset + batchIndex + 1;
                const payload = {
                    steamAppId: game.steamAppId > 0 ? game.steamAppId : null,
                    title: game.title,
                    genres: game.genres,
                    releaseYear: game.releaseYear,
                    developer: game.developer,
                    tier: game.tier,
                    summary: game.summary,
                    heroImage: game.heroImage,
                    headerImage: game.headerImage,
                    coverImage: game.coverImage,
                    gameplayImage: game.gameplayImage,
                    trailerUrl: game.trailerUrl ?? null,
                    sections: game.sections,
                    isPublished: true,
                    sortOrder,
                };
                return prisma.game.upsert({
                    where: { slug: game.slug },
                    update: payload,
                    create: {
                        slug: game.slug,
                        ...payload,
                    },
                });
            }),
        );
    }
    console.log(`Seeded ${GAMES_CATALOG.length} SkyPlay games (replaced catalog).`);

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    if (adminEmail) {
        const updated = await prisma.user.updateMany({
            where: { email: adminEmail },
            data: { role: 'ADMIN' },
        });
        if (updated.count > 0) {
            console.log(`Promoted ${adminEmail} to ADMIN.`);
        } else {
            console.log(`ADMIN_EMAIL (${adminEmail}) belum terdaftar. Login dulu lalu jalankan npm run db:seed lagi.`);
        }
    }
}

main()
    .catch((error: unknown) => {
        console.error('Failed to seed database:', error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
