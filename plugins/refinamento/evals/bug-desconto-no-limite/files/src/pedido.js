import { calcularDesconto } from "./desconto.js";
import { calcularFrete } from "./frete.js";

export function fecharPedido(itens) {
  const subtotal = itens.reduce((s, i) => s + i.preco * i.quantidade, 0);
  const desconto = calcularDesconto(subtotal);
  const frete = calcularFrete(subtotal - desconto);
  return { subtotal, desconto, frete, total: subtotal - desconto + frete };
}
