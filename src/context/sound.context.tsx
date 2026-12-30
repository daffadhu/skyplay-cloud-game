'use client';

import { createContext, useContext, useRef, useState, type ReactNode } from 'react';

type SoundCue = 'click' | 'hover' | 'open' | 'switch';

interface SoundContextValue {
    soundEnabled: boolean;
    toggleSound: () => void;
    playCue: (cue: SoundCue) => void;
}

const SoundContext = createContext<SoundContextValue | undefined>(undefined);

export function SoundProvider({ children }: { children: ReactNode }) {
    const [soundEnabled, setSoundEnabled] = useState(false);
    const audioCtxRef = useRef<AudioContext | undefined>(undefined);

    function ensureContext(): AudioContext | undefined {
        if (typeof window === 'undefined') {
            return undefined;
        }
        if (!audioCtxRef.current) {
            const AudioCtor = window.AudioContext;
            if (!AudioCtor) {
                return undefined;
            }
            audioCtxRef.current = new AudioCtor();
        }
        if (audioCtxRef.current.state === 'suspended') {
            void audioCtxRef.current.resume();
        }
        return audioCtxRef.current;
    }

    function playTone(freqStart: number, freqEnd: number, durationSec: number, gainPeak: number): void {
        const ctx = ensureContext();
        if (!ctx) {
            return;
        }
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqStart, now);
        osc.frequency.exponentialRampToValueAtTime(freqEnd, now + durationSec);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + durationSec + 0.02);
    }

    function playCue(cue: SoundCue): void {
        if (!soundEnabled) {
            return;
        }
        if (cue === 'hover') {
            playTone(540, 620, 0.045, 0.02);
            return;
        }
        if (cue === 'switch') {
            playTone(420, 680, 0.09, 0.035);
            return;
        }
        if (cue === 'open') {
            playTone(300, 760, 0.14, 0.04);
            return;
        }
        playTone(680, 480, 0.06, 0.03);
    }

    function toggleSound(): void {
        setSoundEnabled((prev) => {
            const next = !prev;
            if (next) {
                playTone(440, 880, 0.12, 0.04);
            }
            return next;
        });
    }

    return (
        <SoundContext.Provider value={{ soundEnabled, toggleSound, playCue }}>
            {children}
        </SoundContext.Provider>
    );
}

export function useSound(): SoundContextValue {
    const ctx = useContext(SoundContext);
    if (!ctx) {
        throw new Error('useSound must be used within SoundProvider');
    }
    return ctx;
}
