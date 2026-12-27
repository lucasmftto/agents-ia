package com.loja.pedido;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/pedidos")
public class PedidoController {
  private final PedidoService service;
  public PedidoController(PedidoService service) { this.service = service; }
  @PostMapping @ResponseStatus(HttpStatus.CREATED) public PedidoResponse criar(@Valid @RequestBody PedidoRequest r) { return service.criar(r); }
  @GetMapping("/{id}") public PedidoResponse buscar(@PathVariable String id) { return service.buscar(id); }
}
