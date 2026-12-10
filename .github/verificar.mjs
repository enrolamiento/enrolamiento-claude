#!/usr/bin/env node
// Comprueba que este repositorio sea un plugin de Claude válido y publicable: manifiestos, skills, README, licencia
// y los límites del directorio de Anthropic. Sin dependencias. Uso: node .github/verificar.mjs [carpeta]
import { lstatSync, readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const RESERVADOS = new Set(['claude', 'anthropic', 'official', 'plugin', 'mcp', 'test', 'claude-code', 'claude-mods']);
const PREFIJOS_PROHIBIDOS = ['claude-', 'anthropic-', 'anthropics-', 'cc-plugin-'];
const MAX_ARCHIVOS = 512;
const MAX_TEXTO = 256 * 1024;
const IMAGEN = /\.(svg|png|jpe?g|gif|webp)$/i;

/** Todas las fallas de la carpeta, como textos. Lista vacía: publicable. */
export function verificar(raiz) {
  const fallas = [];
  const exigir = (ok, texto) => { if (!ok) fallas.push(texto); };
  const leer = ruta => readFileSync(join(raiz, ruta), 'utf8');
  const json = ruta => {
    if (!existsSync(join(raiz, ruta))) { fallas.push(`falta ${ruta}`); return null; }
    try { return JSON.parse(leer(ruta)); } catch (e) { fallas.push(`${ruta} no es JSON válido: ${e.message}`); return null; }
  };

  const archivos = [];
  (function recorrer(dir) {
    for (const nombre of readdirSync(dir)) {
      if (dir === raiz && nombre === '.git') continue;
      const ruta = join(dir, nombre);
      const st = lstatSync(ruta);
      if (st.isSymbolicLink()) fallas.push(`${relative(raiz, ruta)} es un enlace simbólico`);
      else if (st.isDirectory()) recorrer(ruta);
      else archivos.push({ ruta: relative(raiz, ruta), bytes: st.size });
    }
  })(raiz);
  exigir(archivos.length <= MAX_ARCHIVOS, `hay ${archivos.length} archivos; el máximo es ${MAX_ARCHIVOS}`);
  for (const a of archivos) {
    exigir(IMAGEN.test(a.ruta) || a.bytes < MAX_TEXTO, `${a.ruta} pesa ${a.bytes} bytes; el máximo es ${MAX_TEXTO}`);
  }

  const plugin = json('.claude-plugin/plugin.json');
  if (plugin) {
    const n = plugin.name;
    exigir(typeof n === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(n) && n.length <= 64, 'plugin.json: name en minúsculas, dígitos y guiones, hasta 64');
    exigir(!RESERVADOS.has(n) && !PREFIJOS_PROHIBIDOS.some(p => String(n).startsWith(p)), `plugin.json: el nombre «${n}» está reservado`);
    exigir(/^\d+\.\d+\.\d+$/.test(plugin.version ?? ''), 'plugin.json: version X.Y.Z');
    exigir(typeof plugin.description === 'string' && plugin.description.length >= 20, 'plugin.json: description');
    exigir(typeof plugin.author?.name === 'string', 'plugin.json: author.name');
    exigir(typeof plugin.license === 'string', 'plugin.json: license');
    exigir(/^https:\/\/github\.com\//.test(plugin.repository ?? ''), 'plugin.json: repository');
  }

  const mercado = json('.claude-plugin/marketplace.json');
  if (mercado) {
    exigir(/^[A-Za-z0-9._-]+$/.test(mercado.name ?? ''), 'marketplace.json: name');
    exigir(typeof mercado.owner?.name === 'string', 'marketplace.json: owner.name');
    const entradas = Array.isArray(mercado.plugins) ? mercado.plugins : [];
    exigir(entradas.length === 1 && entradas[0].source === './', 'marketplace.json: una sola entrada, con source "./"');
    exigir(plugin && entradas[0]?.name === plugin.name, 'marketplace.json: la entrada se llama como el plugin');
  }

  const mcp = json('.mcp.json');
  if (mcp) {
    const servidores = Object.values(mcp.mcpServers ?? {});
    exigir(servidores.length === 1, '.mcp.json: un solo servidor');
    for (const s of servidores) {
      exigir(s.type === 'http' && /^https:\/\//.test(s.url ?? ''), '.mcp.json: type "http" y url https://');
      for (const clave of ['headers', 'headersHelper', 'command', 'args', 'env']) exigir(!(clave in s), `.mcp.json: sin ${clave}`);
    }
  }

  const skills = existsSync(join(raiz, 'skills')) ? readdirSync(join(raiz, 'skills')) : [];
  exigir(skills.length > 0, 'falta skills/');
  for (const nombre of skills) {
    const ruta = `skills/${nombre}/SKILL.md`;
    if (!existsSync(join(raiz, ruta))) { fallas.push(`falta ${ruta}`); continue; }
    const m = /^---\n([\s\S]*?)\n---\n/.exec(leer(ruta));
    if (!m) { fallas.push(`${ruta}: sin front matter`); continue; }
    const campo = c => new RegExp(`^${c}:[ \\t]*(\\S.*)$`, 'm').exec(m[1])?.[1].trim();
    exigir(campo('name') === nombre, `${ruta}: name igual a la carpeta`);
    exigir((campo('description') ?? '').length >= 20, `${ruta}: description`);
  }

  exigir(existsSync(join(raiz, 'LICENSE')), 'falta LICENSE');
  if (!existsSync(join(raiz, 'README.md'))) fallas.push('falta README.md');
  else {
    const prosa = leer('README.md').replace(/```[\s\S]*?```/g, ' ');
    const palabras = prosa.split(/\s+/).filter(p => /[\p{L}\p{N}]/u.test(p)).length;
    exigir(palabras >= 40, `README.md tiene ${palabras} palabras fuera de bloques de código; el mínimo es 40`);
  }
  if (plugin && existsSync(join(raiz, 'CHANGELOG.md'))) {
    exigir(leer('CHANGELOG.md').includes(`\n## ${plugin.version}\n`), `CHANGELOG.md: falta la sección de ${plugin.version}`);
  } else if (plugin) fallas.push('falta CHANGELOG.md');
  return fallas;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const fallas = verificar(process.argv[2] ?? process.cwd());
  for (const f of fallas) console.error(`FALLA ${f}`);
  if (fallas.length) process.exit(1);
  console.log('plugin válido');
}
