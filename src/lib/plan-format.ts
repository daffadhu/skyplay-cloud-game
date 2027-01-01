import { PRICING_PLANS, type PricingPlan } from '@/data/games.data';

export interface ActivePlanRecord {
    id: string;
    name: string;
    priceIdr: number;
    durationDays: number;
    isActive: boolean;
}

const DEFAULT_SHARD_IMAGES = [
    '/games-media/pc/og-gta3.jpg',
    '/games-media/pc/og-san-andreas-art.jpg',
    '/games-media/pc/og-vice-city.jpg',
    '/games-media/pc/og-gta4-art.jpg',
    '/games-media/pc/og-minecraft.jpg',
    '/games-media/pc/og-pes-2011-art.jpg',
];

export function formatPlanPriceIdr(amount: number): string {
    return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
}

export function formatCompactPriceBadge(plan: ActivePlanRecord): string {
    const unit = plan.durationDays === 1
        ? 'DAY'
        : plan.durationDays === 7
            ? 'WEEK'
            : plan.durationDays === 30
                ? 'MONTH'
                : `${plan.durationDays}D`;

    if (plan.priceIdr >= 1000 && plan.priceIdr % 1000 === 0) {
        return `RP ${plan.priceIdr / 1000}K/${unit}`;
    }
    return `${formatPlanPriceIdr(plan.priceIdr).toUpperCase()}/${unit}`;
}

export function getPeriodLabel(durationDays: number): string {
    if (durationDays === 1) {
        return 'per day';
    }
    if (durationDays === 7) {
        return 'per week';
    }
    if (durationDays === 30) {
        return 'per month';
    }
    return `per ${durationDays} days`;
}

export function getDurationText(durationDays: number): string {
    return durationDays === 1 ? '1 day' : `${durationDays} days`;
}

export function mapDbPlanToPricingPlan(plan: ActivePlanRecord): PricingPlan {
    const template = PRICING_PLANS.find((item) => item.id === plan.id);
    const formattedPrice = formatPlanPriceIdr(plan.priceIdr);
    const durationText = getDurationText(plan.durationDays);
    const periodLabel = getPeriodLabel(plan.durationDays);

    if (template) {
        return {
            ...template,
            id: plan.id,
            name: plan.name,
            priceIdr: plan.priceIdr,
            formattedPrice,
            durationText,
            periodLabel,
        };
    }

    return {
        id: plan.id,
        name: plan.name,
        periodLabel,
        durationText,
        priceIdr: plan.priceIdr,
        formattedPrice,
        description: `${durationText} of full Premium cloud gaming access across all supported devices.`,
        recommended: false,
        shardImages: DEFAULT_SHARD_IMAGES,
        features: [
            'Full access to the Premium AAA game catalog',
            'Cloud gaming with zero local installation',
            'No massive downloads or manual patches',
            'High-quality streaming scaled to server capacity',
            'Play across Desktop, Laptop, Mobile, and Smart TV',
            'Synced favorites and play history on your account',
        ],
    };
}
