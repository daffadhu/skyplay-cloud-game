import { NextResponse } from 'next/server';
import { findGameBySlug } from '@/data/games.data';
import { fetchArcadeRouteHtml } from '@/lib/arcade-proxy';
import { isFreeGameTier } from '@/lib/game-slug';
import { getPublishedGames } from '@/lib/games';
import {
    buildPremiumBlockedHtml,
    checkPremiumAccess,
    createFreePlayCookieHeader,
} from '@/lib/premium-access';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ISOLATION_HEADERS: Record<string, string> = {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'credentialless',
    'Cross-Origin-Resource-Policy': 'same-origin',
};

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function buildFlashPlayerHtml(title: string, flashId: string): string {
    const safeTitle = escapeHtml(title);
    const swfUrl = `/flash/swf/${encodeURIComponent(flashId)}.swf`;

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${safeTitle} — SkyPlay Cloud</title>
<style>
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #050811; overflow: hidden; }
  #stage { width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; background: #050811; }
  ruffle-player { width: 100%; height: 100%; display: block; }
</style>
<script>
  window.RufflePlayer = window.RufflePlayer || {};
  window.RufflePlayer.config = {
    publicPath: '/flash/ruffle/0.6.0/',
    autoplay: 'on',
    unmuteOverlay: 'hidden',
    splashScreen: false,
    backgroundColor: '#050811',
    letterbox: 'on',
    allowScriptAccess: false,
    contextMenu: 'rightClickOnly',
    showSwfDownload: false
  };
</script>
<script src="/flash/ruffle/0.6.0/ruffle.js"></script>
</head>
<body>
<div id="stage"></div>
<script>
  window.addEventListener('DOMContentLoaded', function () {
    var ruffle = window.RufflePlayer && window.RufflePlayer.newest();
    if (!ruffle) return;
    var player = ruffle.createPlayer();
    document.getElementById('stage').appendChild(player);
    player.load(${JSON.stringify(swfUrl)});
  });
</script>
</body>
</html>`;
}

function buildRetroPlayerHtml(title: string, romId: string, core: string, sys: string): string {
    const safeTitle = escapeHtml(title);
    const romUrl = `/emulation/roms/${encodeURIComponent(romId)}.zip`;
    const biosUrl = sys === 'neogeo' ? '/emulation/bios/neogeo.zip' : '';

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${safeTitle} — SkyPlay Cloud</title>
<style>
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #050811; overflow: hidden; }
  #game { width: 100vw; height: 100vh; }
</style>
</head>
<body>
<div id="game"></div>
<script>
  window.EJS_player = '#game';
  window.EJS_core = ${JSON.stringify(core)};
  window.EJS_gameUrl = ${JSON.stringify(romUrl)};
  window.EJS_gameName = ${JSON.stringify(title)};
  window.EJS_biosUrl = ${JSON.stringify(biosUrl)};
  window.EJS_dontExtractBIOS = ${JSON.stringify(Boolean(biosUrl))};
  window.EJS_pathtodata = '/emulation/ejs-4.2.3-r2/';
  window.EJS_startOnLoaded = true;
  window.EJS_color = '#38bdf8';
  window.EJS_backgroundColor = '#050811';
  window.EJS_Buttons = { fullscreen: false, exitEmulation: false };
</script>
<script src="/emulation/ejs-4.2.3-r2/loader.js"></script>
</body>
</html>`;
}

const SKYPLAY_CLEAN_STAGE_SNIPPET = `
<style id="skyplay-clean-stage">
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #050811 !important;
    overflow: hidden !important;
    width: 100vw !important;
    height: 100vh !important;
  }
  header, footer, nav, [aria-label="Breadcrumb"], .site-header, .site-footer {
    display: none !important;
  }
  main, .page {
    margin: 0 !important;
    padding: 0 !important;
    max-width: none !important;
    width: 100vw !important;
    height: 100vh !important;
  }
  #game-stage, [data-game-stage], .game-stage, canvas#canvas, #canvas-wrap {
    position: fixed !important;
    inset: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    max-width: none !important;
    max-height: none !important;
    border: 0 !important;
    margin: 0 !important;
    z-index: 9999 !important;
    background: #050811 !important;
  }
  canvas {
    max-width: 100vw !important;
    max-height: 100vh !important;
  }
</style>
<script>
  (function () {
    function hideChromeAndCenterStage() {
      var canvas = document.querySelector('canvas');
      if (canvas && canvas.parentElement) {
        var stage = canvas.closest('#game-stage, [data-game-stage], section, .relative, .panel') || canvas.parentElement;
        stage.style.position = 'fixed';
        stage.style.inset = '0';
        stage.style.width = '100vw';
        stage.style.height = '100vh';
        stage.style.zIndex = '9999';
        stage.style.margin = '0';
        stage.style.border = '0';
        stage.style.background = '#050811';
      }
      var headers = document.querySelectorAll('header, footer, nav');
      for (var i = 0; i < headers.length; i++) {
        headers[i].style.display = 'none';
      }
    }
    var mo = new MutationObserver(hideChromeAndCenterStage);
    mo.observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('DOMContentLoaded', hideChromeAndCenterStage);
    window.addEventListener('load', hideChromeAndCenterStage);
  })();
</script>`;

export async function GET(
    request: Request,
    context: { params: Promise<{ slug: string }> },
): Promise<Response> {
    const { slug } = await context.params;
    const game = findGameBySlug(slug);

    if (!game || !game.runtimeType || !game.runtimeId) {
        return new NextResponse('Game runtime not found', { status: 404 });
    }

    const { games: publishedGames } = await getPublishedGames();
    const publishedGame = publishedGames.find((item) => item.slug === game.slug);
    const resolvedTitle = publishedGame?.title ?? game.title;
    const isFreeGame = isFreeGameTier(publishedGame?.tier ?? game.tier);

    if (!isFreeGame) {
        const access = await checkPremiumAccess();
        if (!access.allowed) {
            return buildPremiumBlockedHtml(access.reason, resolvedTitle);
        }
    }

    const responseHeaders: Record<string, string> = isFreeGame
        ? {
              ...ISOLATION_HEADERS,
              'Set-Cookie': createFreePlayCookieHeader(game.slug),
          }
        : ISOLATION_HEADERS;

    if (game.runtimeType === 'flash') {
        return new NextResponse(buildFlashPlayerHtml(resolvedTitle, game.runtimeId), {
            status: 200,
            headers: responseHeaders,
        });
    }

    if (game.runtimeType === 'retro') {
        return new NextResponse(
            buildRetroPlayerHtml(
                resolvedTitle,
                game.runtimeId,
                game.runtimeCore ?? 'fbneo',
                game.runtimeSys ?? 'arcade',
            ),
            {
                status: 200,
                headers: responseHeaders,
            },
        );
    }

    // PC 3D games that have standalone engine pages (zero WASM Arcade chrome)
    const directEnginePaths: Record<string, string> = {
        'san-andreas': '/games/gtasan/engine.html',
        gta4: '/games/gta4/engine.html',
        'pes-2011': '/games/pes/engine.html',
        minecraft: '/eaglercraft/1.8.8/app.html',
    };

    if (directEnginePaths[game.slug]) {
        const redirectRes = NextResponse.redirect(new URL(directEnginePaths[game.slug], request.url), 302);
        if (isFreeGame) {
            redirectRes.headers.set('Set-Cookie', createFreePlayCookieHeader(game.slug));
        }
        return redirectRes;
    }

    // Remaining PC 3D games (vice-city, gta3, simpsons): fetch route HTML & strip WASM Arcade chrome
    const routePath = game.playPath ?? `/${game.slug}`;
    let html = await fetchArcadeRouteHtml(routePath);
    if (!html) {
        return new NextResponse('Game runtime upstream unavailable.', { status: 502 });
    }
    if (html.includes('</head>')) {
        html = html.replace('</head>', `${SKYPLAY_CLEAN_STAGE_SNIPPET}</head>`);
    } else {
        html = `${SKYPLAY_CLEAN_STAGE_SNIPPET}${html}`;
    }
    return new NextResponse(html, {
        status: 200,
        headers: responseHeaders,
    });
}
