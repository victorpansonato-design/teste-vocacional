// Empacota as funções da Vercel (servidor/vercel/*.ts) em arquivos únicos api/*.js, sem imports relativos.
// Motivo: na Vercel, imports entre arquivos .ts sem extensão quebram em ESM. Um arquivo só não tem como quebrar.
// Rode com: npm run build:api (o npm run build já chama).
import { readdirSync } from 'node:fs'
import { build } from 'rolldown'

const entradas = readdirSync('servidor/vercel').filter((f) => f.endsWith('.ts'))
for (const arquivo of entradas) {
  const nome = arquivo.replace(/\.ts$/, '')
  await build({
    input: `servidor/vercel/${arquivo}`,
    platform: 'node',
    external: [/^node:/],
    logLevel: 'warn',
    output: {
      file: `api/${nome}.js`,
      format: 'esm',
      banner: '// GERADO por scripts/construir-api.mjs a partir de servidor/ — não edite à mão.',
    },
  })
  console.log(`api/${nome}.js`)
}
