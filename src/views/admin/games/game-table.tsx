'use client';

import Link from 'next/link';
import {
    ArrowSquareOut,
    Check,
    Copy,
    Eye,
    EyeSlash,
    MagnifyingGlass,
    PencilSimple,
    Trash,
} from '@phosphor-icons/react';
import {
    AdminFilterTabs,
    AdminPagination,
    AdminSurface,
    AdminTableSkeleton,
} from '@/components/admin/admin.primitives';
import { StatusBadge } from '@/components/admin/status.badge';
import { GAME_SECTIONS, isFreeGameTier, type GameSection } from '@/lib/game-slug';
import {
    SECTION_LABELS,
    STATUS_TABS,
    type AdminGameRecord,
    type StatusTab,
} from './admin-games.types';

interface GameTableProps {
    games: AdminGameRecord[];
    totalGames: number;
    loading: boolean;
    busy: boolean;
    statusTab: StatusTab;
    sectionFilter: 'all' | GameSection;
    searchQuery: string;
    safePage: number;
    pageSize: number;
    copiedSlug?: string;
    onStatusTabChange: (tab: StatusTab) => void;
    onSectionFilterChange: (value: 'all' | GameSection) => void;
    onSearchChange: (value: string) => void;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
    onCopySlug: (slug: string) => void;
    onTogglePublish: (game: AdminGameRecord) => Promise<void>;
    onEdit: (game: AdminGameRecord) => void;
    onDelete: (game: AdminGameRecord) => void;
}

export function GameTable({
    games,
    totalGames,
    loading,
    busy,
    statusTab,
    sectionFilter,
    searchQuery,
    safePage,
    pageSize,
    copiedSlug,
    onStatusTabChange,
    onSectionFilterChange,
    onSearchChange,
    onPageChange,
    onPageSizeChange,
    onCopySlug,
    onTogglePublish,
    onEdit,
    onDelete,
}: GameTableProps) {
    return (
        <AdminSurface>
            <div
                className="flex flex-wrap items-center justify-between gap-3 border-b p-4"
                style={{ borderColor: 'var(--adm-border)' }}
            >
                <div className="flex flex-wrap items-center gap-3">
                    <AdminFilterTabs
                        tabs={STATUS_TABS}
                        value={statusTab}
                        onChange={onStatusTabChange}
                        layoutGroupId="admin-games-status-tabs"
                    />

                    <select
                        aria-label="Filter berdasarkan section"
                        value={sectionFilter}
                        onChange={(event) => onSectionFilterChange(event.target.value as 'all' | GameSection)}
                        className="adm-input h-9 rounded-lg px-3 text-xs"
                    >
                        <option value="all">Semua Section</option>
                        {GAME_SECTIONS.map((section) => (
                            <option key={section} value={section}>
                                Section: {SECTION_LABELS[section]}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="relative w-full sm:w-72">
                    <MagnifyingGlass
                        size={15}
                        weight="bold"
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
                        style={{ color: 'var(--adm-muted)' }}
                    />
                    <input
                        type="search"
                        value={searchQuery}
                        onChange={(event) => onSearchChange(event.target.value)}
                        placeholder="Cari judul, slug, developer..."
                        className="adm-input h-9 w-full rounded-lg pr-3 pl-9 text-xs"
                    />
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                    <thead>
                        <tr
                            className="border-b font-mono-tech text-[11px] uppercase tracking-wider"
                            style={{
                                borderColor: 'var(--adm-border)',
                                backgroundColor: 'var(--adm-bg-panel)',
                                color: 'var(--adm-muted)',
                            }}
                        >
                            <th className="px-4 py-3">Game</th>
                            <th className="px-4 py-3">Slug URL</th>
                            <th className="px-4 py-3">Genre & Section</th>
                            <th className="px-4 py-3">Urutan</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: 'var(--adm-border)' }}>
                        {loading ? (
                            <AdminTableSkeleton columns={6} rows={6} />
                        ) : games.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-4 py-12 text-center" style={{ color: 'var(--adm-muted)' }}>
                                    Belum ada game yang cocok dengan filter saat ini.
                                </td>
                            </tr>
                        ) : (
                            games.map((game) => (
                                <tr key={game.id} className="adm-row">
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            <img
                                                src={game.coverImage}
                                                alt={game.title}
                                                className="h-12 w-8 shrink-0 rounded border object-cover"
                                                style={{ borderColor: 'var(--adm-border)' }}
                                            />
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <p className="truncate font-semibold">{game.title}</p>
                                                    <span
                                                        className="shrink-0 rounded px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold uppercase"
                                                        style={
                                                            isFreeGameTier(game.tier)
                                                                ? {
                                                                      backgroundColor: 'var(--adm-success-bg)',
                                                                      color: 'var(--adm-success)',
                                                                  }
                                                                : {
                                                                      backgroundColor: 'var(--adm-accent-soft, rgba(56, 189, 248, 0.14))',
                                                                      color: 'var(--adm-accent)',
                                                                  }
                                                        }
                                                    >
                                                        {isFreeGameTier(game.tier) ? 'Free' : 'Premium'}
                                                    </span>
                                                </div>
                                                <p className="mt-0.5 truncate text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                                    {game.developer} · {game.releaseYear}
                                                    {game.steamAppId ? ` · Steam #${game.steamAppId}` : ''}
                                                </p>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-1.5">
                                            <code
                                                className="rounded px-1.5 py-0.5 font-mono-tech text-[11px]"
                                                style={{
                                                    backgroundColor: 'var(--adm-bg-panel)',
                                                    color: 'var(--adm-accent)',
                                                }}
                                            >
                                                /games/{game.slug}
                                            </code>
                                            <button
                                                type="button"
                                                onClick={() => onCopySlug(game.slug)}
                                                title="Salin URL publik"
                                                aria-label={`Salin URL ${game.title}`}
                                                className="inline-flex h-6 w-6 items-center justify-center rounded transition-opacity hover:opacity-75"
                                                style={{ color: 'var(--adm-muted)' }}
                                            >
                                                {copiedSlug === game.slug ? (
                                                    <Check size={13} weight="bold" style={{ color: 'var(--adm-success)' }} />
                                                ) : (
                                                    <Copy size={13} />
                                                )}
                                            </button>
                                            {game.isPublished && (
                                                <Link
                                                    href={`/games/${game.slug}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    title="Buka halaman publik"
                                                    aria-label={`Buka halaman publik ${game.title}`}
                                                    className="inline-flex h-6 w-6 items-center justify-center rounded transition-opacity hover:opacity-75"
                                                    style={{ color: 'var(--adm-muted)' }}
                                                >
                                                    <ArrowSquareOut size={13} />
                                                </Link>
                                            )}
                                        </div>
                                        {game.previousSlugs.length > 0 && (
                                            <p className="mt-1 font-mono-tech text-[10px]" style={{ color: 'var(--adm-muted)' }}>
                                                +{game.previousSlugs.length} redirect slug lama
                                            </p>
                                        )}
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="flex flex-wrap gap-1">
                                            {game.genres.slice(0, 3).map((genre) => (
                                                <span
                                                    key={genre}
                                                    className="rounded border px-1.5 py-0.5 font-mono-tech text-[10px]"
                                                    style={{
                                                        borderColor: 'var(--adm-border)',
                                                        backgroundColor: 'var(--adm-bg-panel)',
                                                    }}
                                                >
                                                    {genre}
                                                </span>
                                            ))}
                                        </div>
                                        {game.sections.length > 0 && (
                                            <div className="mt-1 flex flex-wrap gap-1">
                                                {game.sections.map((section) => (
                                                    <span
                                                        key={section}
                                                        className="rounded px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold uppercase"
                                                        style={{
                                                            backgroundColor: 'var(--adm-accent-soft, rgba(56, 189, 248, 0.14))',
                                                            color: 'var(--adm-accent)',
                                                        }}
                                                    >
                                                        {section}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </td>

                                    <td className="px-4 py-3 font-mono-tech">
                                        <div>#{game.sortOrder}</div>
                                        <div className="mt-0.5 text-[10px]" style={{ color: 'var(--adm-muted)' }}>
                                            {game.counts.favorites} fav · {game.counts.recentViews} view
                                        </div>
                                    </td>

                                    <td className="px-4 py-3">
                                        <StatusBadge status={game.isPublished ? 'ACTIVE' : 'INACTIVE'} />
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-1.5">
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() => void onTogglePublish(game)}
                                                title={game.isPublished ? 'Jadikan Draft' : 'Tayangkan (Publish)'}
                                                className="adm-btn-secondary inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium"
                                            >
                                                {game.isPublished ? (
                                                    <EyeSlash size={13} weight="bold" aria-hidden="true" />
                                                ) : (
                                                    <Eye size={13} weight="bold" aria-hidden="true" />
                                                )}
                                                <span className="hidden xl:inline">
                                                    {game.isPublished ? 'Draft' : 'Publish'}
                                                </span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onEdit(game)}
                                                className="adm-btn-secondary inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium"
                                            >
                                                <PencilSimple size={13} weight="bold" aria-hidden="true" />
                                                <span>Edit</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onDelete(game)}
                                                title="Hapus game"
                                                aria-label={`Hapus ${game.title}`}
                                                className="adm-btn-danger inline-flex h-8 items-center justify-center rounded-lg px-2.5 text-[11px]"
                                            >
                                                <Trash size={13} weight="bold" aria-hidden="true" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {!loading && totalGames > 0 && (
                <AdminPagination
                    page={safePage}
                    pageSize={pageSize}
                    totalItems={totalGames}
                    onPageChange={onPageChange}
                    onPageSizeChange={onPageSizeChange}
                />
            )}
        </AdminSurface>
    );
}
