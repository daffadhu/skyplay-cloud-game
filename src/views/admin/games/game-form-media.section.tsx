'use client';

import type { Dispatch, SetStateAction } from 'react';
import { MagicWand } from '@phosphor-icons/react';
import {
    GAME_FIELD_LABEL_CLASS,
    GAME_MONO_INPUT_CLASS,
    type GameFormState,
} from './admin-games.types';

interface GameFormMediaSectionProps {
    form: GameFormState;
    setForm: Dispatch<SetStateAction<GameFormState>>;
    onAutoFillSteam: () => void;
}

export function GameFormMediaSection({ form, setForm, onAutoFillSteam }: GameFormMediaSectionProps) {
    return (
        <div className="space-y-4 border-t pt-5" style={{ borderColor: 'var(--adm-border)' }}>
            <div
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5"
                style={{ borderColor: 'var(--adm-border)', backgroundColor: 'var(--adm-bg-panel)' }}
            >
                <div>
                    <p className="font-display text-sm">Media & Steam CDN Helper</p>
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--adm-muted)' }}>
                        Isi Steam App ID untuk auto-fill gambar, atau masukkan URL custom untuk game non-Steam.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <input
                        type="number"
                        value={form.steamAppId}
                        onChange={(event) => setForm((prev) => ({ ...prev, steamAppId: event.target.value }))}
                        placeholder="Steam App ID (mis. 1245620)"
                        aria-label="Steam App ID"
                        className="adm-input h-9 w-52 rounded-lg px-3 font-mono-tech text-xs"
                    />
                    <button
                        type="button"
                        onClick={onAutoFillSteam}
                        className="adm-btn-secondary inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold"
                    >
                        <MagicWand size={14} weight="bold" aria-hidden="true" />
                        <span>Auto-fill Steam</span>
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                    <label htmlFor="game-cover" className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                        Cover Image (2:3) *
                    </label>
                    <input
                        id="game-cover"
                        type="url"
                        required
                        value={form.coverImage}
                        onChange={(event) => setForm((prev) => ({ ...prev, coverImage: event.target.value }))}
                        placeholder="https://..."
                        className={GAME_MONO_INPUT_CLASS}
                    />
                </div>
                <div>
                    <label htmlFor="game-hero" className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                        Hero Banner Image *
                    </label>
                    <input
                        id="game-hero"
                        type="url"
                        required
                        value={form.heroImage}
                        onChange={(event) => setForm((prev) => ({ ...prev, heroImage: event.target.value }))}
                        placeholder="https://..."
                        className={GAME_MONO_INPUT_CLASS}
                    />
                </div>
                <div>
                    <label htmlFor="game-header" className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                        Header Image (16:9) *
                    </label>
                    <input
                        id="game-header"
                        type="url"
                        required
                        value={form.headerImage}
                        onChange={(event) => setForm((prev) => ({ ...prev, headerImage: event.target.value }))}
                        placeholder="https://..."
                        className={GAME_MONO_INPUT_CLASS}
                    />
                </div>
                <div>
                    <label htmlFor="game-gameplay" className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                        Gameplay Screenshot *
                    </label>
                    <input
                        id="game-gameplay"
                        type="url"
                        required
                        value={form.gameplayImage}
                        onChange={(event) => setForm((prev) => ({ ...prev, gameplayImage: event.target.value }))}
                        placeholder="https://..."
                        className={GAME_MONO_INPUT_CLASS}
                    />
                </div>
                <div className="md:col-span-2">
                    <label htmlFor="game-trailer" className={GAME_FIELD_LABEL_CLASS} style={{ color: 'var(--adm-muted)' }}>
                        Trailer HLS URL (.m3u8, opsional)
                    </label>
                    <input
                        id="game-trailer"
                        type="url"
                        value={form.trailerUrl}
                        onChange={(event) => setForm((prev) => ({ ...prev, trailerUrl: event.target.value }))}
                        placeholder="https://video.akamai.steamstatic.com/.../hls_264_master.m3u8"
                        className={GAME_MONO_INPUT_CLASS}
                    />
                </div>
            </div>

            {(form.coverImage || form.heroImage) && (
                <div className="flex flex-wrap items-center gap-4 pt-1">
                    {form.coverImage && (
                        <div className="flex items-center gap-2.5">
                            <img
                                src={form.coverImage}
                                alt="Preview cover"
                                className="h-16 w-11 rounded-lg border object-cover"
                                style={{ borderColor: 'var(--adm-border)' }}
                            />
                            <span className="font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                Preview Cover
                            </span>
                        </div>
                    )}
                    {form.heroImage && (
                        <div className="flex items-center gap-2.5">
                            <img
                                src={form.heroImage}
                                alt="Preview hero"
                                className="h-16 w-32 rounded-lg border object-cover"
                                style={{ borderColor: 'var(--adm-border)' }}
                            />
                            <span className="font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                Preview Hero
                            </span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
