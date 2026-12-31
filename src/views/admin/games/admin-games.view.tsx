'use client';

import { Plus } from '@phosphor-icons/react';
import { AdminFeedbackBanner, AdminPageHeader, AdminSurface } from '@/components/admin/admin.primitives';
import { GAME_BTN_PRIMARY_CLASS } from './admin-games.types';
import { GameDeletePanel } from './game-delete.panel';
import { GameFormPanel } from './game-form.panel';
import { GameTable } from './game-table';
import { useAdminGamesController } from './use-admin-games.controller';

export function AdminGamesView() {
    const controller = useAdminGamesController();

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title="Katalog Game"
                subtitle="Kelola daftar game cloud, penempatan section, media Steam CDN, dan custom slug URL."
                actions={
                    <button
                        type="button"
                        onClick={controller.panelMode === 'create' ? controller.closeFormPanel : controller.openCreatePanel}
                        className={GAME_BTN_PRIMARY_CLASS}
                    >
                        <Plus size={15} weight="bold" aria-hidden="true" />
                        <span>{controller.panelMode === 'create' ? 'Tutup Form' : 'Tambah Game'}</span>
                    </button>
                }
            />

            <AdminFeedbackBanner feedback={controller.feedback} onDismiss={() => controller.setFeedback(undefined)} />

            <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                <AdminSurface className="p-4">
                    <p className="font-mono-tech text-[11px] uppercase tracking-wider" style={{ color: 'var(--adm-muted)' }}>
                        Total Game
                    </p>
                    <p className="mt-2 font-display text-2xl font-semibold">{controller.summary.total}</p>
                </AdminSurface>
                <AdminSurface className="p-4">
                    <p className="font-mono-tech text-[11px] uppercase tracking-wider" style={{ color: 'var(--adm-muted)' }}>
                        Published
                    </p>
                    <p className="mt-2 font-display text-2xl font-semibold" style={{ color: 'var(--adm-success)' }}>
                        {controller.summary.published}
                    </p>
                </AdminSurface>
                <AdminSurface className="p-4">
                    <p className="font-mono-tech text-[11px] uppercase tracking-wider" style={{ color: 'var(--adm-muted)' }}>
                        Draft
                    </p>
                    <p className="mt-2 font-display text-2xl font-semibold" style={{ color: 'var(--adm-warning)' }}>
                        {controller.summary.draft}
                    </p>
                </AdminSurface>
                <AdminSurface className="p-4">
                    <p className="font-mono-tech text-[11px] uppercase tracking-wider" style={{ color: 'var(--adm-muted)' }}>
                        Hero / Featured
                    </p>
                    <p className="mt-2 font-display text-2xl font-semibold" style={{ color: 'var(--adm-accent)' }}>
                        {controller.summary.heroFeatured}
                    </p>
                </AdminSurface>
            </div>

            <GameFormPanel
                panelMode={controller.panelMode}
                editingGame={controller.editingGame}
                form={controller.form}
                setForm={controller.setForm}
                slugCheck={controller.slugCheck}
                isSlugChanging={controller.isSlugChanging}
                busy={controller.busy}
                onClose={controller.closeFormPanel}
                onTitleChange={controller.handleTitleChange}
                onSlugChange={controller.handleSlugChange}
                onToggleAutoSlug={controller.handleToggleAutoSlug}
                onAutoFillSteam={controller.handleAutoFillSteam}
                onToggleGenre={controller.toggleGenre}
                onToggleSection={controller.toggleSection}
                onSubmit={controller.handleSubmitForm}
            />

            <GameDeletePanel
                deletingGame={controller.deletingGame}
                confirmSlug={controller.deleteConfirmSlug}
                busy={controller.busy}
                onConfirmSlugChange={controller.setDeleteConfirmSlug}
                onClose={controller.closeDeletePanel}
                onSubmit={controller.handleDeleteGame}
            />

            <GameTable
                games={controller.paginatedGames}
                totalGames={controller.games.length}
                loading={controller.loading}
                busy={controller.busy}
                statusTab={controller.statusTab}
                sectionFilter={controller.sectionFilter}
                searchQuery={controller.searchQuery}
                safePage={controller.safePage}
                pageSize={controller.pageSize}
                copiedSlug={controller.copiedSlug}
                onStatusTabChange={controller.setStatusTab}
                onSectionFilterChange={controller.setSectionFilter}
                onSearchChange={controller.setSearchQuery}
                onPageChange={controller.setPage}
                onPageSizeChange={(nextSize) => {
                    controller.setPageSize(nextSize);
                    controller.setPage(1);
                }}
                onCopySlug={controller.handleCopySlug}
                onTogglePublish={controller.handleTogglePublish}
                onEdit={controller.openEditPanel}
                onDelete={controller.openDeletePanel}
            />
        </div>
    );
}
