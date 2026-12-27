package com.loja.pedido;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
public record PedidoRequest(@NotBlank String clienteId, @NotNull @Positive BigDecimal total) {}
