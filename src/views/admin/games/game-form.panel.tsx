'use client';

import type { Dispatch, FormEvent, SetStateAction } from 'react';
import {
    Eye,
    EyeSlash,
    GameController,
    LinkSimple,
    LockSimple,
    LockSimpleOpen,
    Warning,
} from '@phosphor-icons/react';
import { AdminExpandPanel } from '@/components/admin/admin.primitives';
import {
    GAME_GENRES,
    GAME_SECTIONS,
    GAME_TIERS,
    normalizeGameTier,
    type GameSection,
} from '@/lib/game-slug';
import type { GameGenre } from '@/data/games.data';
import {
    GAME_BTN_PRIMARY_CLASS,
    GAME_BTN_SECONDARY_CLASS,
    GAME_FIELD_LABEL_CLASS,
    GAME_INPUT_CLASS,
    GAME_MONO_INPUT_CLASS,
    GAME_TEXTAREA_CLASS,
    SECTION_LABELS,
    type AdminGameRecord,
    type GameFormState,
    type SlugCheckState,
} from './admin-games.types';
import { GameFormMediaSection } from './game-form-media.section';

interface GameFormPanelProps {
    panelMode: 'closed' | 'create' | 'edit';
    editingGame?: AdminGameRecord;
    form: GameFormState;
    setForm: Dispatch<SetStateAction<GameFormState>>;
    slugCheck: SlugCheckState;
    isSlugChanging: boolean;
    busy: boolean;
    onClose: () => void;
    onTitleChange: (value: string) => void;
    onSlugChange: (value: string) => void;
    onToggleAutoSlug: () => void;
    onAutoFillSteam: () => void;
    onToggleGenre: (genre: GameGenre) => void;
    onToggleSection: (section: GameSection) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}

export function GameFormPanel({
    panelMode,
    editingGame,
    form,
    setForm,
    slugCheck,
    isSlugChanging,
    busy,
    onClose,
    onTitleChange,
    onSlugChange,
    onToggleAutoSlug,
    onAutoFillSteam,
    onToggleGenre,
    onToggleSection,
    onSubmit,
}: GameFormPanelProps) {
    return (
        <AdminExpandPanel open={panelMode !== 'closed'} onClose={onClose} tone={isSlugChanging ? 'warning' : 'accent'}>
            <form onSubmit={(event) => void onSubmit(event)} className="space-y-6">
                <div
                    className="flex flex-wrap items-center justify-between gap-3 border-b pb-4"
                    style={{ borderColor: 'var(--adm-border)' }}
                >
                    <div className="flex items-center gap-2.5">
                        <span
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border"
                            style={{
                                borderColor: 'var(--adm-border)',
                                backgroundColor: 'var(--adm-bg-panel)',
                                color: 'var(--adm-accent)',
                            }}
                        >
                            <GameController size={17} weight="bold" aria-hidden="true" />
                        </span>
                        <div>
                            <h2 className="font-display text-base leading-tight">
                                {panelMode === 'edit' ? `Edit Game: ${editingGame?.title}` : 'Tambah Game Baru'}
                            </h2>
                            <p className="mt-0.5 text-xs" style={{ color: 'var(--adm-muted)' }}>
                                Perubahan langsung tersinkron ke katalog publik dan membersihkan cache Redis.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="adm-btn-secondary inline-flex h-9 items-center rounded-lg px-3.5 text-xs font-medium"
                    >
                        Tutup
                    </button>
                </div>

                <div className="grid grid-cols-1 gap-x-4 gap-y-5 lg:grid-cols-12">
                    <div className="lg:col-span-6">
                        <label htmlFor="game-title" className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                            Judul Game *
                        </label>
                        <input
                            id="game-title"
                            type="text"
                            required
                            value={form.title}
                            onChange={(event) => onTitleChange(event.target.value)}
                            placeholder="Contoh: Grand Theft Auto V"
                            className={GAME_INPUT_CLASS}
                        />
                    </div>

                    <div className="lg:col-span-6">
                        <div className="flex items-center justify-between gap-2">
                            <label htmlFor="game-slug" className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                Custom Slug URL *
                            </label>
                            <button
                                type="button"
                                onClick={onToggleAutoSlug}
                                className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-tech text-[11px] font-semibold transition-colors hover:opacity-85"
                                style={{
                                    borderColor: 'var(--adm-border)',
                                    backgroundColor: 'var(--adm-bg-panel)',
                                    color: 'var(--adm-accent)',
                                }}
                            >
                                {form.autoSlug ? (
                                    <>
                                        <LockSimple size={11} weight="bold" aria-hidden="true" />
                                        <span>Auto dari judul</span>
                                    </>
                                ) : (
                                    <>
                                        <LockSimpleOpen size={11} weight="bold" aria-hidden="true" />
                                        <span>Mode custom</span>
                                    </>
                                )}
                            </button>
                        </div>
                        <div className="adm-input mt-1.5 flex h-10 w-full items-center overflow-hidden rounded-lg p-0">
                            <span
                                className="flex h-full shrink-0 items-center border-r px-3 font-mono-tech text-xs select-none"
                                style={{
                                    borderColor: 'var(--adm-border)',
                                    backgroundColor: 'var(--adm-bg-panel)',
                                    color: 'var(--adm-muted)',
                                }}
                            >
                                /games/
                            </span>
                            <input
                                id="game-slug"
                                type="text"
                                required
                                value={form.slug}
                                onChange={(event) => onSlugChange(event.target.value)}
                                placeholder="gta-5"
                                className="h-full w-full bg-transparent px-3 font-mono-tech text-xs outline-none"
                                style={{ color: 'var(--adm-text)' }}
                            />
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[11px]">
                            <span style={{ color: 'var(--adm-muted)' }}>
                                URL: <strong style={{ color: 'var(--adm-text)' }}>/games/{form.slug || '...'}</strong>
                            </span>
                            {slugCheck.checking ? (
                                <span style={{ color: 'var(--adm-muted)' }}>Mengecek slug...</span>
                            ) : slugCheck.available === true ? (
                                <span style={{ color: 'var(--adm-success)' }}>{slugCheck.reason ?? 'Slug tersedia'}</span>
                            ) : slugCheck.available === false ? (
                                <span style={{ color: 'var(--adm-danger)' }}>{slugCheck.reason ?? 'Slug tidak tersedia'}</span>
                            ) : undefined}
                        </div>
                    </div>

                    {isSlugChanging && (
                        <div
                            className="flex items-start gap-2.5 rounded-lg border px-4 py-3 text-xs leading-relaxed lg:col-span-12"
                            style={{
                                backgroundColor: 'var(--adm-warning-bg)',
                                borderColor: 'var(--adm-warning-border)',
                                color: 'var(--adm-warning)',
                            }}
                        >
                            <Warning size={16} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
                            <div>
                                <strong>Perubahan Slug Terdeteksi:</strong> URL lama{' '}
                                <code className="font-mono-tech">/games/{editingGame?.slug}</code> akan otomatis dialihkan
                                (308 Permanent Redirect) ke <code className="font-mono-tech">/games/{form.slug}</code>, dan
                                seluruh data favorit serta riwayat user akan disinkronkan dalam 1 transaksi.
                            </div>
                        </div>
                    )}

                    {panelMode === 'edit' && editingGame && editingGame.previousSlugs.length > 0 && (
                        <div className="lg:col-span-12">
                            <p className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                                Riwayat Slug Redirect Aktif (308)
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                                {editingGame.previousSlugs.map((prevSlug) => (
                                    <span
                                        key={prevSlug}
                                        className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono-tech text-[11px]"
                                        style={{
                                            borderColor: 'var(--adm-border)',
                                            backgroundColor: 'var(--adm-bg-panel)',
                                            color: 'var(--adm-muted)',
                                        }}
                                    >
                                        <LinkSimple size={11} aria-hidden="true" />
                                        /games/{prevSlug}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="lg:col-span-4">
                        <label htmlFor="game-developer" className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                            Developer *
                        </label>
                        <input
                            id="game-developer"
                            type="text"
                            required
                            value={form.developer}
                            onChange={(event) => setForm((prev) => ({ ...prev, developer: event.target.value }))}
                            placeholder="Rockstar North"
                            className={GAME_INPUT_CLASS}
                        />
                    </div>

                    <div className="lg:col-span-2">
                        <label htmlFor="game-year" className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                            Tahun Rilis *
                        </label>
                        <input
                            id="game-year"
                            type="number"
                            min={1980}
                            max={2035}
                            required
                            value={form.releaseYear}
                            onChange={(event) => setForm((prev) => ({ ...prev, releaseYear: event.target.value }))}
                            className={GAME_MONO_INPUT_CLASS}
                        />
                    </div>

                    <div className="lg:col-span-2">
                        <label htmlFor="game-tier" className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                            Akses Tier
                        </label>
                        <select
                            id="game-tier"
                            value={form.tier}
                            onChange={(event) => setForm((prev) => ({ ...prev, tier: normalizeGameTier(event.target.value) }))}
                            className={GAME_INPUT_CLASS}
                        >
                            {GAME_TIERS.map((tierOption) => (
                                <option key={tierOption} value={tierOption}>
                                    {tierOption === 'Free' ? 'Free (Gratis)' : 'Premium (Wajib Plan)'}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="lg:col-span-2">
                        <label htmlFor="game-sort" className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                            Urutan (Sort)
                        </label>
                        <input
                            id="game-sort"
                            type="number"
                            min={0}
                            value={form.sortOrder}
                            onChange={(event) => setForm((prev) => ({ ...prev, sortOrder: event.target.value }))}
                            className={GAME_MONO_INPUT_CLASS}
                        />
                    </div>

                    <div className="lg:col-span-2">
                        <span className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                            Status Tayang
                        </span>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={form.isPublished}
                            onClick={() => setForm((prev) => ({ ...prev, isPublished: !prev.isPublished }))}
                            className="mt-1.5 flex h-10 w-full items-center justify-between rounded-lg border px-3 text-xs font-semibold transition-colors"
                            style={{
                                borderColor: form.isPublished ? 'var(--adm-success-border)' : 'var(--adm-border)',
                                backgroundColor: form.isPublished ? 'var(--adm-success-bg)' : 'var(--adm-bg-panel)',
                                color: form.isPublished ? 'var(--adm-success)' : 'var(--adm-muted)',
                            }}
                        >
                            <span className="inline-flex items-center gap-1.5">
                                {form.isPublished ? (
                                    <Eye size={14} weight="bold" aria-hidden="true" />
                                ) : (
                                    <EyeSlash size={14} weight="bold" aria-hidden="true" />
                                )}
                                <span>{form.isPublished ? 'Published' : 'Draft'}</span>
                            </span>
                            <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: form.isPublished ? 'var(--adm-success)' : 'var(--adm-muted)' }}
                            />
                        </button>
                    </div>

                    <div className="lg:col-span-12">
                        <label htmlFor="game-summary" className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                            Deskripsi Singkat *
                        </label>
                        <textarea
                            id="game-summary"
                            rows={3}
                            required
                            value={form.summary}
                            onChange={(event) => setForm((prev) => ({ ...prev, summary: event.target.value }))}
                            placeholder="Ringkasan gameplay dan daya tarik utama game..."
                            className={GAME_TEXTAREA_CLASS}
                        />
                    </div>

                    <div className="lg:col-span-7">
                        <p className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                            Genre (pilih minimal 1) *
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                            {GAME_GENRES.map((genre) => {
                                const active = form.genres.includes(genre);
                                return (
                                    <button
                                        key={genre}
                                        type="button"
                                        onClick={() => onToggleGenre(genre)}
                                        aria-pressed={active}
                                        className="rounded-lg border px-3 py-1.5 font-mono-tech text-xs font-semibold transition-colors"
                                        style={{
                                            backgroundColor: active ? 'var(--adm-accent)' : 'var(--adm-bg-panel)',
                                            borderColor: active ? 'var(--adm-accent)' : 'var(--adm-border)',
                                            color: active ? 'var(--adm-accent-ink)' : 'var(--adm-text)',
                                        }}
                                    >
                                        {genre}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="lg:col-span-5">
                        <p className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                            Penempatan Section Beranda
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                            {GAME_SECTIONS.map((section) => {
                                const active = form.sections.includes(section);
                                return (
                                    <button
                                        key={section}
                                        type="button"
                                        onClick={() => onToggleSection(section)}
                                        aria-pressed={active}
                                        className="rounded-lg border px-3 py-1.5 font-mono-tech text-xs font-semibold transition-colors"
                                        style={{
                                            backgroundColor: active ? 'var(--adm-accent)' : 'var(--adm-bg-panel)',
                                            borderColor: active ? 'var(--adm-accent)' : 'var(--adm-border)',
                                            color: active ? 'var(--adm-accent-ink)' : 'var(--adm-text)',
                                        }}
                                    >
                                        {SECTION_LABELS[section]}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <GameFormMediaSection form={form} setForm={setForm} onAutoFillSteam={onAutoFillSteam} />

                <div
                    className="flex flex-wrap items-center justify-end gap-2.5 border-t pt-4"
                    style={{ borderColor: 'var(--adm-border)' }}
                >
                    <button type="button" onClick={onClose} className={GAME_BTN_SECONDARY_CLASS}>
                        Batal
                    </button>
                    <button
                        type="submit"
                        disabled={busy || slugCheck.available === false || form.genres.length === 0}
                        className={GAME_BTN_PRIMARY_CLASS}
                    >
                        <span>
                            {busy
                                ? 'Menyimpan...'
                                : panelMode === 'edit'
                                  ? 'Simpan Perubahan'
                                  : 'Tambah ke Katalog'}
                        </span>
                    </button>
                </div>
            </form>
        </AdminExpandPanel>
    );
}
