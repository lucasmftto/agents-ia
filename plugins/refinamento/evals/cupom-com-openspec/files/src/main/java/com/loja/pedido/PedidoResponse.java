package com.loja.pedido;
import java.math.BigDecimal;
public record PedidoResponse(String id, String clienteId, BigDecimal total) {}
