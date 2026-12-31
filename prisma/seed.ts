import { PrismaClient } from '@prisma/client';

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
            update: {
                name: plan.name,
                priceIdr: plan.priceIdr,
                durationDays: plan.durationDays,
                isActive: plan.isActive,
            },
            create: plan,
        });
    }
    console.log(`Seeded ${DEFAULT_PLANS.length} SkyPlay plans.`);
}

main()
    .catch((error: unknown) => {
        console.error('Failed to seed database:', error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
