import { test } from "node:test";
import assert from "node:assert/strict";
import { fecharPedido } from "../src/pedido.js";

test("aplica 10% acima do limite", () => {
  assert.equal(fecharPedido([{ preco: 60000, quantidade: 1 }]).total, 54000);
});
test("cobra frete em pedido pequeno", () => {
  assert.equal(fecharPedido([{ preco: 1000, quantidade: 1 }]).total, 3500);
});
