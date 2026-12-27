export const LIMITE_DESCONTO = 50000;

export function calcularDesconto(subtotal) {
  if (subtotal > LIMITE_DESCONTO) return Math.round(subtotal * 0.1);
  return 0;
}
