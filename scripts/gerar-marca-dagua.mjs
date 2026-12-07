// Gera a arte da marca d'água do replay em public/marca-dagua/ (issue #184).
// A animação vem do estudo (docs/design/estudos/marca-dagua-replay/index.html?render), que é a
// fonte única dos parâmetros aprovados; os quadros são capturados com o Playwright e montados no
// ffmpeg. Requer o ffmpeg com libvpx-vp9 no PATH (ou na variável FFMPEG).
//
//   node scripts/gerar-marca-dagua.mjs
/* global process, console, window */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { chromium } from '@playwright/test'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const STUDY = path.join(
  ROOT,
  'docs/design/estudos/marca-dagua-replay/index.html',
)
const LOGO = path.join(ROOT, 'src/components/logo.tsx')
const OUT = path.join(ROOT, 'public/marca-dagua')
const FFMPEG = process.env.FFMPEG || 'ffmpeg'
const FPS = 30

// formas da logo (src/components/logo.tsx): o "e" e a palavra no mesmo viewBox do lockup,
// para as duas camadas se sobreporem sem ajuste
const VIEWBOX = '0 48 1672 304'
const E_SHAPES = `<g transform="translate(132 190) scale(1.25)">
    <path d="M-87.50,0 L87.50,0 A87.5,87.5 0 1 0 41.08,77.26" fill="none" stroke="#F2C111" stroke-width="33" stroke-linejoin="miter"/>
    <polygon points="55.5,117.2 87.0,52.8 16.1,43.0" fill="#F2C111" stroke="#F2C111" stroke-width="7" stroke-linejoin="round"/>
  </g>`

function ffmpeg(args) {
  const r = spawnSync(
    FFMPEG,
    ['-hide_banner', '-loglevel', 'error', '-y', ...args],
    { encoding: 'utf8' },
  )
  if (r.error)
    throw new Error(`ffmpeg não encontrado (${FFMPEG}): ${r.error.message}`)
  if (r.status !== 0) throw new Error(`ffmpeg falhou: ${r.stderr.trim()}`)
}

function writeSvgs() {
  const word = /d="(M357\.0[^"]+)"/.exec(fs.readFileSync(LOGO, 'utf8'))?.[1]
  if (!word) throw new Error('caminho da palavra não encontrado em logo.tsx')
  const svg = (title, body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEWBOX}" width="1672" height="304"><title>${title}</title>\n  ${body}\n</svg>\n`
  fs.writeFileSync(
    path.join(OUT, 'marca-dagua-e.svg'),
    svg('repeteco: "e"', E_SHAPES),
  )
  fs.writeFileSync(
    path.join(OUT, 'marca-dagua-palavra.svg'),
    svg('repeteco: palavra', `<path fill="#FFFFFF" d="${word}"/>`),
  )
}

async function renderFrames(dir) {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 })
    await page.goto(`${pathToFileURL(STUDY).href}?render`)
    const info = await page.evaluate(() => window.renderInfo)
    await page.setViewportSize({
      width: info.w + 2 * info.pad,
      height: info.h + 2 * info.pad,
    })
    const svg = page.locator('#render')
    const shot = async (t, file) => {
      await page.evaluate((ms) => window.renderAt(ms), t)
      await svg.screenshot({ path: file, omitBackground: true })
    }
    // quadros em t = i/30 s até o fim exato da animação (o último já é o estado final)
    const count = Math.round((info.totalMs / 1000) * FPS) + 1
    for (let i = 0; i < count; i++)
      await shot(
        (i * 1000) / FPS,
        path.join(dir, `f${String(i).padStart(4, '0')}.png`),
      )
    await shot(1e9, path.join(OUT, 'marca-dagua.png'))
    return { ...info, count }
  } finally {
    await browser.close()
  }
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'marca-dagua-'))
try {
  fs.mkdirSync(OUT, { recursive: true })
  writeSvgs()
  const info = await renderFrames(tmp)
  ffmpeg([
    '-framerate',
    String(FPS),
    '-i',
    path.join(tmp, 'f%04d.png'),
    '-c:v',
    'libvpx-vp9',
    '-pix_fmt',
    'yuva420p',
    '-b:v',
    '0',
    '-crf',
    '28',
    '-row-mt',
    '1',
    path.join(OUT, 'marca-dagua-intro.webm'),
  ])
  console.log(
    `marca d'água gerada em ${path.relative(ROOT, OUT)}: ${info.count} quadros, ` +
      `arquivo ${info.w + 2 * info.pad}x${info.h + 2 * info.pad} (logo ${info.w}x${info.h} com folga de ${info.pad}px)`,
  )
  for (const f of fs.readdirSync(OUT))
    console.log(
      `  ${f}  ${(fs.statSync(path.join(OUT, f)).size / 1024).toFixed(1)} KB`,
    )
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}
