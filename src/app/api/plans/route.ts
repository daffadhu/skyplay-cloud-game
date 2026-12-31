import type { NextResponse } from 'next/server';
import { CatalogController } from '@/controllers/catalog.controller';

export function GET(): Promise<NextResponse> {
    return CatalogController.listPlans();
}
