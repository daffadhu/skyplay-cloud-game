'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle, CloudArrowUp, Desktop, DeviceMobile, GameController, GlobeHemisphereEast, Laptop, Television, X } from '@phosphor-icons/react';
import type { GameItem } from '../../data/games.data';
import { useAccount, type SessionPreference } from '../../context/account.context';
import { useSound } from '../../context/sound.context';

interface SessionModalProps {
    game: GameItem | undefined;
    onClose: () => void;
}

const TARGET_DEVICES: Array<{ id: SessionPreference['targetDevice']; label: string; icon: typeof Desktop }> = [
    { id: 'desktop', label: 'Desktop / Browser', icon: Desktop },
    { id: 'laptop', label: 'Laptop', icon: Laptop },
    { id: 'mobile', label: 'Smartphone', icon: DeviceMobile },
    { id: 'tv', label: 'Smart TV', icon: Television },
];

const SERVER_NODES: Array<{ id: SessionPreference['serverNode']; label: string }> = [
    { id: 'jkt', label: 'Jakarta (ID-01)' },
    { id: 'sgp', label: 'Singapore (SG-01)' },
    { id: 'tyo', label: 'Tokyo (JP-01)' },
];

const RESOLUTIONS = ['1080p · 60 FPS', '1440p · 60 FPS', '4K · 60 FPS'];

export function SessionModal({ game, onClose }: SessionModalProps) {
    const { playCue } = useSound();
    const { user, sessionPreference, saveSessionPreference } = useAccount();
    const [selectedDevice, setSelectedDevice] = useState<SessionPreference['targetDevice']>('desktop');
    const [selectedNode, setSelectedNode] = useState<SessionPreference['serverNode']>('jkt');
    const [selectedRes, setSelectedRes] = useState(RESOLUTIONS[0]);
    const [controllerMode, setControllerMode] = useState('Keyboard & Mouse');
    const [saving, setSaving] = useState(false);
    const [queued, setQueued] = useState(false);

    useEffect(() => {
        if (sessionPreference) {
            setSelectedDevice(sessionPreference.targetDevice);
            setSelectedNode(sessionPreference.serverNode);
            setControllerMode(sessionPreference.inputMode);
            setSelectedRes(sessionPreference.resolution);
        }
    }, [sessionPreference]);

    useEffect(() => {
        setQueued(false);
    }, [game?.slug]);

    useEffect(() => {
        if (!game) {
            return;
        }
        function handleKeyDown(event: KeyboardEvent): void {
            if (event.key === 'Escape') {
                onClose();
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [game, onClose]);

    async function handleSavePreferences(): Promise<void> {
        playCue('open');
        setSaving(true);
        try {
            await saveSessionPreference({
                targetDevice: selectedDevice,
                serverNode: selectedNode,
                inputMode: controllerMode,
                resolution: selectedRes,
            });
            setQueued(true);
        } finally {
            setSaving(false);
        }
    }

    const activeNodeLabel = SERVER_NODES.find((node) => node.id === selectedNode)?.label ?? SERVER_NODES[0].label;

    return (
        <AnimatePresence>
            {game && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="session-modal-title"
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                >
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0"
                        style={{ backgroundColor: 'var(--sp-scrim)' }}
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 14 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 12 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="sp-surface chamfer-lg relative z-10 max-h-[90dvh] w-full max-w-xl overflow-y-auto p-6 sm:p-8"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                                    CLOUD SESSION PREFERENCES
                                </p>
                                <h2 id="session-modal-title" className="mt-1 font-display text-xl sm:text-2xl" style={{ color: 'var(--sp-text)' }}>
                                    {game.title}
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close cloud session dialog"
                                className="sp-panel chamfer-sm flex h-11 w-11 shrink-0 items-center justify-center"
                                style={{ color: 'var(--sp-text)' }}
                            >
                                <X size={18} weight="bold" aria-hidden="true" />
                            </button>
                        </div>

                        <div
                            className="mt-5 border-l-2 px-4 py-3 text-xs leading-relaxed sm:text-sm"
                            style={{
                                backgroundColor: 'var(--sp-accent-surface)',
                                borderColor: 'var(--sp-accent)',
                                color: 'var(--sp-text)',
                            }}
                        >
                            {user
                                ? 'Live GPU streaming is coming soon. Your device, server node, and quality preferences below are synced directly to your SkyPlay account.'
                                : 'Live GPU streaming is coming soon. Sign in to sync these session preferences across all your devices.'}
                        </div>

                        <div className="mt-5">
                            <p className="font-mono-tech text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--sp-text-muted)' }}>
                                Target Device
                            </p>
                            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                                {TARGET_DEVICES.map((item) => {
                                    const IconComp = item.icon;
                                    const active = selectedDevice === item.id;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => {
                                                playCue('switch');
                                                setSelectedDevice(item.id);
                                            }}
                                            aria-pressed={active}
                                            className="chamfer-sm flex min-h-11 items-center gap-2.5 border px-3 py-2.5 text-left text-xs font-semibold transition-colors"
                                            style={{
                                                backgroundColor: active ? 'var(--sp-accent-surface)' : 'var(--sp-bg-panel)',
                                                borderColor: active ? 'var(--sp-accent)' : 'var(--sp-border)',
                                                color: active ? 'var(--sp-accent)' : 'var(--sp-text)',
                                            }}
                                        >
                                            <IconComp size={18} weight="bold" aria-hidden="true" />
                                            <span>{item.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <p className="flex items-center gap-1.5 font-mono-tech text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--sp-text-muted)' }}>
                                    <GlobeHemisphereEast size={15} weight="bold" aria-hidden="true" />
                                    <span>Server Node</span>
                                </p>
                                <div className="mt-2 flex flex-col gap-2">
                                    {SERVER_NODES.map((node) => {
                                        const active = selectedNode === node.id;
                                        return (
                                            <button
                                                key={node.id}
                                                type="button"
                                                onClick={() => {
                                                    playCue('switch');
                                                    setSelectedNode(node.id);
                                                }}
                                                aria-pressed={active}
                                                className="chamfer-sm min-h-10 border px-3 text-left font-mono-tech text-xs font-semibold transition-colors"
                                                style={{
                                                    backgroundColor: active ? 'var(--sp-accent-surface)' : 'var(--sp-bg-panel)',
                                                    borderColor: active ? 'var(--sp-accent)' : 'var(--sp-border)',
                                                    color: active ? 'var(--sp-accent)' : 'var(--sp-text)',
                                                }}
                                            >
                                                {node.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div>
                                <p className="flex items-center gap-1.5 font-mono-tech text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--sp-text-muted)' }}>
                                    <GameController size={15} weight="bold" aria-hidden="true" />
                                    <span>Input Mode</span>
                                </p>
                                <div className="mt-2 flex flex-col gap-2">
                                    {['Keyboard & Mouse', 'Gamepad (Xbox / DualSense)', 'Touch Controls'].map((mode) => {
                                        const active = controllerMode === mode;
                                        return (
                                            <button
                                                key={mode}
                                                type="button"
                                                onClick={() => {
                                                    playCue('switch');
                                                    setControllerMode(mode);
                                                }}
                                                aria-pressed={active}
                                                className="chamfer-sm min-h-10 border px-3 text-left text-xs font-semibold transition-colors"
                                                style={{
                                                    backgroundColor: active ? 'var(--sp-accent-surface)' : 'var(--sp-bg-panel)',
                                                    borderColor: active ? 'var(--sp-accent)' : 'var(--sp-border)',
                                                    color: active ? 'var(--sp-accent)' : 'var(--sp-text)',
                                                }}
                                            >
                                                {mode}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        <div className="mt-5">
                            <p className="font-mono-tech text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--sp-text-muted)' }}>
                                Stream Quality Preference
                            </p>
                            <div className="mt-2.5 flex flex-wrap gap-2">
                                {RESOLUTIONS.map((res) => {
                                    const active = selectedRes === res;
                                    return (
                                        <button
                                            key={res}
                                            type="button"
                                            onClick={() => {
                                                playCue('switch');
                                                setSelectedRes(res);
                                            }}
                                            aria-pressed={active}
                                            className="chamfer-sm min-h-11 border px-3.5 font-mono-tech text-xs font-semibold transition-colors"
                                            style={{
                                                backgroundColor: active ? 'var(--sp-accent)' : 'var(--sp-bg-panel)',
                                                borderColor: active ? 'var(--sp-accent)' : 'var(--sp-border)',
                                                color: active ? 'var(--sp-accent-ink)' : 'var(--sp-text)',
                                            }}
                                        >
                                            {res}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {queued ? (
                            <div
                                className="mt-6 flex items-center gap-3 border p-4 text-sm font-medium"
                                style={{
                                    borderColor: 'var(--sp-success)',
                                    backgroundColor: 'rgba(74, 222, 128, 0.08)',
                                    color: 'var(--sp-text)',
                                }}
                            >
                                <CheckCircle size={22} weight="bold" style={{ color: 'var(--sp-success)' }} aria-hidden="true" />
                                <span>
                                    Preferences saved{user ? ' to your account' : ''}: {activeNodeLabel} · {selectedRes} · {controllerMode}.
                                </span>
                            </div>
                        ) : (
                            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => void handleSavePreferences()}
                                    className="sp-btn-primary chamfer-sm flex min-h-12 flex-1 items-center justify-center gap-2 px-5 text-xs disabled:opacity-60"
                                >
                                    <CloudArrowUp size={18} weight="bold" aria-hidden="true" />
                                    <span>{saving ? 'Saving...' : 'Save Session Preferences'}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="sp-btn-outline chamfer-sm flex min-h-12 items-center justify-center px-5 text-xs"
                                >
                                    Close
                                </button>
                            </div>
                        )}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
