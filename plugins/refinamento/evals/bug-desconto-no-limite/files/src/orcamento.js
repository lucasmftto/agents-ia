import { LIMITE_DESCONTO } from "./desconto.js";

// Previa mostrada no carrinho
export function resumoOrcamento(subtotal) {
  const temDesconto = subtotal > LIMITE_DESCONTO;
  const faltam = temDesconto ? 0 : LIMITE_DESCONTO - subtotal;
  return { temDesconto, mensagem: temDesconto ? "Voce ganhou 10%!" : `Faltam ${faltam} centavos para 10% de desconto` };
}
