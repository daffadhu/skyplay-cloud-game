import { getActivePlans } from '@/lib/plans';
import { SupportPage } from '@/views/support.page';

export const dynamic = 'force-dynamic';

export default async function Page() {
    const plans = await getActivePlans()
        .then((result) => result.plans)
        .catch(() => undefined);

    return <SupportPage activePlans={plans} />;
}
