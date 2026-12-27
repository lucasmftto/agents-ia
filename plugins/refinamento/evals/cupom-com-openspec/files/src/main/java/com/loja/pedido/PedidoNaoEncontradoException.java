package com.loja.pedido;
public class PedidoNaoEncontradoException extends RuntimeException { public PedidoNaoEncontradoException(String id) { super("Pedido nao encontrado: " + id); } }
