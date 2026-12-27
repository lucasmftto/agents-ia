package com.loja.pedido;
import org.springframework.stereotype.Service;
@Service
public class PedidoService {
  private final PedidoRepository repository;
  public PedidoService(PedidoRepository repository) { this.repository = repository; }
  public PedidoResponse criar(PedidoRequest r) { return toResponse(repository.save(new Pedido(r.clienteId(), r.total()))); }
  public PedidoResponse buscar(String id) { return repository.findById(id).map(this::toResponse).orElseThrow(() -> new PedidoNaoEncontradoException(id)); }
  private PedidoResponse toResponse(Pedido p) { return new PedidoResponse(p.getId(), p.getClienteId(), p.getTotal()); }
}
