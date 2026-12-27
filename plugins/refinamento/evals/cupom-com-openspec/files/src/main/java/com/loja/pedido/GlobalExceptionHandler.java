package com.loja.pedido;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
@RestControllerAdvice
public class GlobalExceptionHandler {
  @ExceptionHandler(PedidoNaoEncontradoException.class) public ProblemDetail naoEncontrado(PedidoNaoEncontradoException e) { return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage()); }
}
