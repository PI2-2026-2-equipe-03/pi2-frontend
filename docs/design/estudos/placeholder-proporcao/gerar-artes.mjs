// Recorta peças da arte que já existe na aplicação e grava artes.js (data URIs), para o estudo abrir
// por file:// e exportar PNG sem "sujar" o canvas. Uso, na raiz do repo:
//   node docs/design/estudos/placeholder-proporcao/gerar-artes.mjs [caminho-do-node_modules]
import fs from 'node:fs'

const here = new URL('.', import.meta.url)
const read = (file) => fs.readFileSync(new URL(`../../../../${file}`, here), 'utf8')
const modules = process.argv[2] ?? new URL('../../../../node_modules', here).pathname.replace(/^\/(\w:)/, '$1')

const uri = (type, data) => `data:${type};base64,${Buffer.from(data).toString('base64')}`
const svg = (viewBox, body) => {
  const [, , w, h] = viewBox.split(' ')
  return uri('image/svg+xml', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${w * 4}" height="${h * 4}">${body}</svg>`)
}

// conteúdo do <g> que começa em `marker`, respeitando os <g> aninhados
function group(source, marker) {
  const start = source.indexOf(marker)
  if (start < 0) throw new Error(`trecho não encontrado: ${marker}`)
  const open = source.indexOf('>', start) + 1
  const tags = /<g[\s>]|<\/g>/g
  tags.lastIndex = open
  for (let depth = 1, tag; (tag = tags.exec(source)); ) {
    depth += tag[0] === '</g>' ? -1 : 1
    if (!depth) return source.slice(open, tag.index)
  }
  throw new Error(`<g> sem fechamento: ${marker}`)
}

// mascote: o grupo da bola + rosto, no sistema de coordenadas original (centro 256,272, raio 168)
const teco = (file, marker) => svg('80 96 352 352', group(read(`public/ilustracoes/${file}.svg`), marker))

const net = group(read('public/ilustracoes/sem-quadras.svg'), '<g clip-path="url(#palco)"').replace(/<path [^>]*\/>/g, '')
const moon = read('public/ilustracoes/sessao-expirada.svg').match(/<path d="M160,74[^>]*\/>/)[0]
const button = group(read('public/avatares/botao.svg'), '<g clip-path=').replace(/<circle [^>]*\/>/g, '')

// ícones próprios (src/components/repeteco-icons.tsx), de JSX para SVG
const icons = read('src/components/repeteco-icons.tsx')
const icon = (name) => {
  const jsx = icons.match(new RegExp(`function Icone${name}\\(.*?<Base \\{\\.\\.\\.props\\}>(.*?)</Base>`, 's'))[1]
  const body = jsx.replace(/strokeWidth/g, 'stroke-width').replace(/currentColor/g, '#C9D6F5')
  return svg('0 0 24 24', `<g fill="none" stroke="#C9D6F5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g>`)
}

const art = {
  teco: teco('sem-replays', '<g transform="translate(312,228)'),
  tecoNoite: teco('sessao-expirada', '<g transform="translate(240,230)'),
  rede: svg('176 124 70 178', net),
  lua: svg('122 70 76 70', moon),
  botoeira: svg('36 16 184 250', button),
  foto: uri('image/webp', fs.readFileSync(new URL('../../../../src/assets/auth-bg.webp', here))),
}
for (const name of ['ampulheta', 'apito', 'botao', 'rec', 'placar', 'taca'])
  art[`av-${name}`] = uri('image/svg+xml', read(`public/avatares/${name}.svg`))
const iconNames = ['Replay', 'Botao', 'Cronometro30s', 'Camera', 'Quadra', 'Rede', 'Bola', 'Areia', 'Play', 'Apito', 'Trofeu', 'Clipe']
for (const name of iconNames) art[`ic-${name}`] = icon(name)

const fonts = [['Poppins', 'poppins', 500], ['Poppins', 'poppins', 600], ['Geologica', 'geologica', 700], ['Poppins', 'poppins', 600, 'italic']].map(
  ([family, pkg, weight, style = 'normal']) => ({
    family,
    weight,
    style,
    src: uri('font/woff2', fs.readFileSync(`${modules}/@fontsource/${pkg}/files/${pkg}-latin-${weight}-${style}.woff2`)),
  }),
)

fs.writeFileSync(
  new URL('artes.js', here),
  `// gerado por gerar-artes.mjs: não editar\nconst ICONS = ${JSON.stringify(iconNames)}\nconst FONTS = ${JSON.stringify(fonts)}\nconst ART = ${JSON.stringify(art)}\n`,
)
console.log(`artes.js: ${Object.keys(art).length} peças`)
