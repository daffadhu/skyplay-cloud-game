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

    for (let index = 0; index < GAMES_CATALOG.length; index += 1) {
        const game = GAMES_CATALOG[index];
        await prisma.game.upsert({
            where: { slug: game.slug },
            update: {},
            create: {
                slug: game.slug,
                steamAppId: game.steamAppId,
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
                trailerUrl: game.trailerUrl,
                sections: game.sections,
                isPublished: true,
                sortOrder: index + 1,
            },
        });
    }
    console.log(`Seeded ${GAMES_CATALOG.length} SkyPlay games (idempotent).`);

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
