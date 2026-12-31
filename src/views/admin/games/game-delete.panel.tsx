'use client';

import type { FormEvent } from 'react';
import { Trash, Warning } from '@phosphor-icons/react';
import { AdminExpandPanel } from '@/components/admin/admin.primitives';
import {
    GAME_BTN_DANGER_CLASS,
    GAME_BTN_SECONDARY_CLASS,
    GAME_FIELD_LABEL_CLASS,
    type AdminGameRecord,
} from './admin-games.types';

interface GameDeletePanelProps {
    deletingGame?: AdminGameRecord;
    confirmSlug: string;
    busy: boolean;
    onConfirmSlugChange: (value: string) => void;
    onClose: () => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}

export function GameDeletePanel({
    deletingGame,
    confirmSlug,
    busy,
    onConfirmSlugChange,
    onClose,
    onSubmit,
}: GameDeletePanelProps) {
    return (
        <AdminExpandPanel open={deletingGame !== undefined} onClose={onClose} tone="danger">
            {deletingGame && (
                <form onSubmit={(event) => void onSubmit(event)} className="space-y-4">
                    <div className="flex items-start gap-3">
                        <Warning
                            size={20}
                            weight="fill"
                            style={{ color: 'var(--adm-danger)' }}
                            className="mt-0.5 shrink-0"
                            aria-hidden="true"
                        />
                        <div>
                            <h2 className="font-display text-base" style={{ color: 'var(--adm-danger)' }}>
                                Konfirmasi Hapus Permanen: {deletingGame.title}
                            </h2>
                            <p className="mt-1 text-xs" style={{ color: 'var(--adm-muted)' }}>
                                Aksi ini akan menghapus game dari katalog beserta{' '}
                                <strong>{deletingGame.counts.favorites} favorit</strong> dan{' '}
                                <strong>{deletingGame.counts.recentViews} riwayat</strong> user. Jika hanya ingin
                                menyembunyikan sementara, gunakan tombol Draft.
                            </p>
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="confirm-delete-slug"
                            className={GAME_FIELD_LABEL_CLASS}
                            style={{ color: 'var(--adm-muted)' }}
                        >
                            Ketik slug <strong style={{ color: 'var(--adm-text)' }}>{deletingGame.slug}</strong> untuk
                            konfirmasi
                        </label>
                        <input
                            id="confirm-delete-slug"
                            type="text"
                            value={confirmSlug}
                            onChange={(event) => onConfirmSlugChange(event.target.value)}
                            placeholder={deletingGame.slug}
                            className="adm-input mt-1.5 h-10 w-full max-w-md rounded-lg px-3.5 font-mono-tech text-xs"
                        />
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="submit"
                            disabled={busy || confirmSlug.trim().toLowerCase() !== deletingGame.slug}
                            className={GAME_BTN_DANGER_CLASS}
                        >
                            <Trash size={14} weight="bold" aria-hidden="true" />
                            <span>{busy ? 'Menghapus...' : 'Hapus Permanen'}</span>
                        </button>
                        <button type="button" onClick={onClose} className={GAME_BTN_SECONDARY_CLASS}>
                            Batal
                        </button>
                    </div>
                </form>
            )}
        </AdminExpandPanel>
    );
}
