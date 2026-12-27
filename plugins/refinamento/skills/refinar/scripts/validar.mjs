#!/usr/bin/env node
// Confere a forma de um refinamento em Markdown e mostra a próxima demanda.
// Uso: node validar.mjs <pasta-do-refinamento>
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const STATUS = ["pronta", "bloqueada", "em-andamento", "concluida"];
const TIPOS = ["projeto", "funcionalidade", "melhoria", "bug", "investigacao"];
const TAMANHOS = ["P", "M", "G"];

const pasta = process.argv[2];
if (!pasta || !existsSync(pasta) || !statSync(pasta).isDirectory()) {
  console.error("Uso: node validar.mjs <pasta-do-refinamento>");
  process.exit(2);
}

const erros = [];
const avisos = [];
const ler = (nome) => readFileSync(join(pasta, nome), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const semCodigo = (t) => t.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
const limpar = (v) => v.trim().replace(/^(["'])(.*)\1$/, "$2");

function cabecalho(texto) {
  const m = texto.match(/^---\n([\s\S]*?)\n---(\n|$)/);
  if (!m) return null;
  const dados = {};
  let lista = null;
  for (const linha of m[1].split("\n")) {
    const item = linha.match(/^\s*-\s+(.+)$/);
    if (item && lista) { dados[lista].push(limpar(item[1])); continue; }
    const par = linha.match(/^([a-z_]+):\s*(.*)$/);
    if (!par) continue;
    const [, chave, bruto] = par;
    lista = null;
    if (chave === "depende_de") {
      const valor = bruto.trim();
      dados[chave] = valor.replace(/^\[|\]$/g, "").split(",").map(limpar).filter(Boolean);
      if (!valor) lista = chave;
    } else dados[chave] = limpar(bruto);
  }
  return dados;
}

function secao(texto, titulo) {
  const partes = texto.split(/^## +/m).slice(1);
  const achada = partes.find((p) => p.split("\n")[0].trim().toLowerCase() === titulo);
  return achada === undefined ? null : achada.split("\n").slice(1).join("\n").trim();
}

// Texto de modelo tem espaço ou letra acentuada: <resultado com valores>. Tipos como Map<String, Object> não.
function sobrasDeModelo(texto) {
  return [...semCodigo(texto).matchAll(/<([^<>\n]+)>/g)]
    .map((m) => m[1])
    .filter((s) => /[ À-ÿ|]/.test(s) && !/^(https?:|\/|!--)/.test(s) && !/=/.test(s) && !/^[A-Z]\w*(\[\])?(, ?[A-Z]\w*(\[\])?)+$/.test(s));
}

const arquivos = readdirSync(pasta).filter((f) => /^\d+.*\.md$/.test(f)).sort();
if (!arquivos.length) erros.push("nenhuma demanda encontrada (esperado 01-nome.md)");

const demandas = new Map();
for (const arquivo of arquivos) {
  const texto = ler(arquivo);
  const erro = (m) => erros.push(`${arquivo}: ${m}`);
  const d = cabecalho(texto);
  if (!d) { erro("falta o cabeçalho entre ---"); continue; }

  for (const campo of ["id", "titulo", "tipo", "status", "tamanho"]) if (!d[campo]) erro(`falta "${campo}" no cabeçalho`);
  if (d.depende_de === undefined) erro('falta "depende_de" no cabeçalho (use [])');
  if (d.status && !STATUS.includes(d.status)) erro(`status "${d.status}" inválido (${STATUS.join(", ")})`);
  if (d.tipo && !TIPOS.includes(d.tipo)) erro(`tipo "${d.tipo}" inválido (${TIPOS.join(", ")})`);
  if (d.tamanho && !TAMANHOS.includes(d.tamanho)) erro(`tamanho "${d.tamanho}" inválido (P, M ou G; maior que G deve ser dividida)`);
  if (d.id && arquivo.match(/^\d+/)[0] !== d.id) erro(`id "${d.id}" diferente do número do arquivo`);
  if (demandas.has(d.id)) erro(`id "${d.id}" repetido`);

  const corpo = {};
  for (const t of ["motivo", "critérios de aceite", "atividades", "verificação"]) {
    corpo[t] = secao(texto, t);
    if (!corpo[t]) erro(`falta a seção "${t}"`);
  }
  if (d.tipo === "bug" && !secao(texto, "bug")) erro('demanda de bug sem a seção "Bug"');
  if (d.status === "bloqueada" && !secao(texto, "bloqueio")) erro('demanda bloqueada sem a seção "Bloqueio"');

  const criterios = [...(corpo["critérios de aceite"] ?? "").matchAll(/^\s*[-*]\s+\*\*CA(\d+)\*\*/gm)].map((m) => m[1]);
  if (corpo["critérios de aceite"] && !criterios.length) erro("nenhum critério no formato - **CA1** - ...");
  for (const n of new Set(criterios.filter((c, i) => criterios.indexOf(c) !== i))) erro(`CA${n} repetido`);

  // "CA9 da 03" fala do critério de outra demanda, não desta.
  corpo.atividades = corpo.atividades?.replace(/CA\d+(?:\s*(?:a|e|,|-|–)\s*CA\d+)*\s+da\s+(?:demanda\s+)?\d+/g, "");
  const linhas = (corpo.atividades ?? "").split("\n");
  const atividades = linhas.filter((l) => /^\s*- \[[ xX]\] /.test(l));
  if (corpo.atividades && !atividades.length) erro("nenhuma atividade no formato - [ ] ...");
  const citados = new Set([...(corpo.atividades ?? "").matchAll(/CA(\d+)/g)].map((m) => m[1]));
  for (const m of (corpo.atividades ?? "").matchAll(/CA(\d+)\s*(?:a|-|–)\s*CA(\d+)/g))
    for (let n = +m[1]; n <= +m[2]; n++) citados.add(String(n));
  for (const n of new Set(criterios)) if (!citados.has(n)) erro(`CA${n} não é atendido por nenhuma atividade`);
  for (const n of citados) if (!criterios.includes(n)) erro(`atividade cita CA${n}, que não existe`);

  const feitas = atividades.filter((l) => /\[[xX]\]/.test(l)).length;
  if (d.status === "concluida" && feitas < atividades.length) erro("concluida com atividades em aberto");
  if (atividades.length > 8) avisos.push(`${arquivo}: ${atividades.length} atividades; veja se deve ser dividida`);
  for (const s of new Set(sobrasDeModelo(texto))) erro(`texto de modelo esquecido: <${s}>`);

  if (d.id) demandas.set(d.id, { ...d, depende_de: d.depende_de ?? [], arquivo, feitas, total: atividades.length });
}

for (const d of demandas.values())
  for (const dep of d.depende_de) if (!demandas.has(dep)) erros.push(`${d.arquivo}: depende de "${dep}", que não existe`);

const estado = new Map();
function visitar(id, caminho) {
  if (!demandas.has(id) || estado.get(id) === "ok") return;
  if (estado.get(id) === "aberto") { erros.push(`dependência em ciclo: ${[...caminho.slice(caminho.indexOf(id)), id].join(" -> ")}`); return; }
  estado.set(id, "aberto");
  for (const dep of demandas.get(id).depende_de) visitar(dep, [...caminho, id]);
  estado.set(id, "ok");
}
for (const id of demandas.keys()) visitar(id, []);

if (existsSync(join(pasta, "README.md"))) {
  const indice = ler("README.md");
  const links = new Set([...indice.matchAll(/\]\((?:\.\/)?(\d+[^)#\s]*\.md)/g)].map((m) => m[1]));
  for (const a of arquivos) if (!links.has(a)) erros.push(`README.md: sem link para ${a}`);
  for (const l of links) if (!arquivos.includes(l)) erros.push(`README.md: link para ${l}, que não existe`);
  for (const s of new Set(sobrasDeModelo(indice))) erros.push(`README.md: texto de modelo esquecido: <${s}>`);
} else if (arquivos.length > 1) erros.push("falta o README.md com o índice (duas ou mais demandas)");

for (const d of demandas.values())
  console.log(`${d.id}  ${(d.status ?? "?").padEnd(12)} ${d.tamanho ?? "?"}  ${d.feitas}/${d.total} atividades  ${d.titulo ?? ""}`);
const proxima = [...demandas.values()].find((d) => ["pronta", "em-andamento"].includes(d.status) && d.depende_de.every((x) => demandas.get(x)?.status === "concluida"));
if (proxima) console.log(`\nPróxima: ${join(pasta, proxima.arquivo)}`);
for (const a of avisos) console.log(`AVISO  ${a}`);
for (const e of erros) console.log(`ERRO   ${e}`);
console.log(erros.length ? `\n${erros.length} erro(s).` : "\nTudo certo na forma.");
process.exit(erros.length ? 1 : 0);
