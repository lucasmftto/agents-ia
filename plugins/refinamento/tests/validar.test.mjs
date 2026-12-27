// Rodar: node --test tests/validar.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../skills/refinar/scripts/validar.mjs", import.meta.url));

const demanda = ({ id = "01", status = "pronta", tipo = "melhoria", tamanho = "P", dep = "[]", criterios = "- **CA1** - regra", atividades = "- [ ] 1. Fazer X (CA1)", extra = "" } = {}) =>
  `---\nid: "${id}"\ntitulo: Teste\ntipo: ${tipo}\nstatus: ${status}\ntamanho: ${tamanho}\ndepende_de: ${dep}\n---\n\n# T\n\n## Motivo\n\nM\n\n${extra}\n\n## Critérios de aceite\n\n${criterios}\n\n## Atividades\n\n${atividades}\n\n## Verificação\n\nnpm test\n`;

function rodar(arquivos) {
  const pasta = mkdtempSync(join(tmpdir(), "refinar-"));
  for (const [nome, texto] of Object.entries(arquivos)) writeFileSync(join(pasta, nome), texto);
  const r = spawnSync("node", [script, pasta], { encoding: "utf8" });
  return { codigo: r.status, saida: r.stdout + r.stderr };
}
const falha = (arquivos, trecho) => {
  const r = rodar(arquivos);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.saida, trecho);
};
const indice = "[a](01-a.md) [b](02-b.md)";

test("aceita demanda única sem índice", () => {
  const r = rodar({ "01-a.md": demanda() });
  assert.equal(r.codigo, 0, r.saida);
  assert.match(r.saida, /Próxima: .*01-a\.md/);
});
test("aceita dependência em linha, em lista e arquivo CRLF", () => {
  for (const dep of ['["01"]', '\n  - "01"']) {
    const r = rodar({ "README.md": indice, "01-a.md": demanda().replace(/\n/g, "\r\n"), "02-b.md": demanda({ id: "02", dep }) });
    assert.equal(r.codigo, 0, r.saida);
  }
});
test("próxima respeita dependências", () => {
  const r = rodar({ "README.md": indice, "01-a.md": demanda({ status: "concluida", atividades: "- [x] 1. X (CA1)" }), "02-b.md": demanda({ id: "02", dep: '["01"]' }) });
  assert.match(r.saida, /Próxima: .*02-b\.md/);
});
test("aceita intervalo de critérios, tipos genéricos e código", () => {
  const r = rodar({ "01-a.md": demanda({ criterios: "- **CA1** - a\n- **CA2** - b\n- **CA3** - c", atividades: "- [ ] 1. X (CA1 a CA3)", extra: "Map<String, Object> e `<um texto>` e <https://a.b/c d>" }) });
  assert.equal(r.codigo, 0, r.saida);
});
test("pega critério sem atividade", () => falha({ "01-a.md": demanda({ criterios: "- **CA1** - a\n- **CA2** - b" }) }, /CA2 não é atendido/));
test("pega critério inexistente", () => falha({ "01-a.md": demanda({ atividades: "- [ ] 1. X (CA1, CA9)" }) }, /CA9, que não existe/));
test("pega ciclo", () => falha({ "README.md": indice, "01-a.md": demanda({ dep: '["02"]' }), "02-b.md": demanda({ id: "02", dep: '["01"]' }) }, /ciclo/));
test("pega dependência inexistente", () => falha({ "01-a.md": demanda({ dep: '["07"]' }) }, /"07", que não existe/));
test("pega falta de índice", () => falha({ "01-a.md": demanda(), "02-b.md": demanda({ id: "02" }) }, /falta o README/));
test("pega demanda fora do índice", () => falha({ "README.md": "[a](01-a.md)", "01-a.md": demanda(), "02-b.md": demanda({ id: "02" }) }, /sem link para 02-b/));
test("pega bloqueada sem pergunta", () => falha({ "01-a.md": demanda({ status: "bloqueada" }) }, /Bloqueio/));
test("pega bug sem seção Bug", () => falha({ "01-a.md": demanda({ tipo: "bug" }) }, /seção "Bug"/));
test("pega texto de modelo", () => falha({ "01-a.md": demanda({ extra: "<resultado com valores>" }) }, /texto de modelo/));
test("pega concluida com atividade aberta", () => falha({ "01-a.md": demanda({ status: "concluida" }) }, /em aberto/));
test("pasta inexistente devolve código 2", () => assert.equal(spawnSync("node", [script, "/nao/existe"]).status, 2));
test("avisa, sem reprovar, demanda com mais de 8 atividades", () => {
  const lista = (n) => Array.from({ length: n }, (_, i) => `- [ ] ${i + 1}. X (CA1)`).join("\n");
  const grande = rodar({ "01-a.md": demanda({ atividades: lista(9) }) });
  assert.equal(grande.codigo, 0, grande.saida);
  assert.match(grande.saida, /AVISO .*9 atividades/);
  assert.doesNotMatch(rodar({ "01-a.md": demanda({ atividades: lista(8) }) }).saida, /AVISO/);
});
test("aceita citar critério de outra demanda, sem contá-lo como atendido", () => {
  for (const ref of ["CA9 da 03", "CA9 da demanda 03", "CA8 e CA9 da 03"]) {
    const r = rodar({ "01-a.md": demanda({ atividades: `- [ ] 1. Ajustar o teste do ${ref} (CA1)` }) });
    assert.equal(r.codigo, 0, r.saida);
  }
  falha({ "01-a.md": demanda({ atividades: "- [ ] 1. Ajustar o teste do CA1 da 03" }) }, /CA1 não é atendido/);
});
