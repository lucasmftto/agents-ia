package com.loja.pedido;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.math.BigDecimal;
@Document("pedidos")
public class Pedido {
  @Id private String id; private String clienteId; private BigDecimal total;
  public Pedido(String clienteId, BigDecimal total) { this.clienteId = clienteId; this.total = total; }
  public String getId() { return id; } public String getClienteId() { return clienteId; } public BigDecimal getTotal() { return total; }
}
