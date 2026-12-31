import { NextResponse } from 'next/server';
import { getActivePlans } from '@/lib/plans';

export async function GET(): Promise<NextResponse> {
    const { plans, cached } = await getActivePlans();
    return NextResponse.json({ plans, cached });
}
