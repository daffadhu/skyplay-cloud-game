'use client';

import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';

interface GameVideoPreviewProps {
    src: string;
    className?: string;
}

export function GameVideoPreview({ src, className = '' }: GameVideoPreviewProps) {
    const videoRef = useRef<HTMLVideoElement | undefined>(undefined);
    const [isReady, setIsReady] = useState(false);

    useEffect(() => {
        const video = videoRef.current;
        if (!video || !src) {
            return;
        }

        video.muted = true;
        let hls: Hls | undefined = undefined;
        let cancelled = false;

        function startPlay(): void {
            if (!video || cancelled) {
                return;
            }
            video.muted = true;
            const playPromise = video.play();
            if (playPromise) {
                playPromise
                    .then(() => {
                        if (!cancelled) {
                            setIsReady(true);
                        }
                    })
                    .catch(() => {
                        // Autoplay may be blocked by browser policy
                    });
            }
        }

        if (src.includes('.m3u8')) {
            if (Hls.isSupported()) {
                hls = new Hls({
                    startLevel: -1,
                    capLevelToPlayerSize: true,
                    maxBufferLength: 6,
                    maxMaxBufferLength: 10,
                });
                hls.loadSource(src);
                hls.attachMedia(video);
                hls.on(Hls.Events.MANIFEST_PARSED, startPlay);
            } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
                video.src = src;
                startPlay();
            }
        } else {
            video.src = src;
            startPlay();
        }

        return () => {
            cancelled = true;
            if (hls) {
                hls.destroy();
            }
            video.pause();
            video.removeAttribute('src');
            video.load();
        };
    }, [src]);

    function handleReady(): void {
        setIsReady(true);
    }

    return (
        <video
            ref={(node) => {
                videoRef.current = node ?? undefined;
            }}
            autoPlay
            muted
            loop
            playsInline
            onLoadedData={handleReady}
            onCanPlay={handleReady}
            onPlaying={handleReady}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${isReady ? 'opacity-100' : 'opacity-0'} ${className}`}
        />
    );
}
