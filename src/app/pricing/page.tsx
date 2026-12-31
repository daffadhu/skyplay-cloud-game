import { getActivePlans } from '@/lib/plans';
import { PricingPage } from '@/views/pricing.page';

export const dynamic = 'force-dynamic';

export default async function Page() {
    const plans = await getActivePlans()
        .then((result) => result.plans)
        .catch(() => undefined);

    return <PricingPage initialPlans={plans} />;
}
