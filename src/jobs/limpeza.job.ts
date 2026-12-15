import { Pool } from "pg";
import { env } from "../config/env.js";

const pool = new Pool({ connectionString: env.DATABASE_URL });
let executando = false;

export async function limparPedidosAntigos() {
  if (executando) return;
  executando = true;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const itens = await client.query(
      `DELETE FROM public."ItemPedido" i
       USING public."Pedido" p
       WHERE i."pedidoId" = p.id
         AND p."createdAt" < NOW() - INTERVAL '90 days'`,
    );
    const pedidos = await client.query(
      `DELETE FROM public."Pedido"
       WHERE "createdAt" < NOW() - INTERVAL '90 days'`,
    );
    const produtos = await client.query(
      `DELETE FROM public."Produto" p
       WHERE p.ativo = false
         AND NOT EXISTS (
           SELECT 1 FROM public."ItemPedido" i WHERE i."produtoId" = p.id
         )`,
    );
    await client.query("COMMIT");

    console.info(
      `Limpeza de pedidos antigos concluída: ${pedidos.rowCount ?? 0} pedidos, ${itens.rowCount ?? 0} itens e ${produtos.rowCount ?? 0} produtos removidos.`,
    );
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Erro ao limpar pedidos antigos:", error);
  } finally {
    client?.release();
    executando = false;
  }
}

export function iniciarLimpezaPedidos() {
  void limparPedidosAntigos();

  const agora = new Date();
  const proximaExecucao = new Date(agora);
  proximaExecucao.setHours(3, 0, 0, 0);
  if (proximaExecucao <= agora) proximaExecucao.setDate(proximaExecucao.getDate() + 1);

  setTimeout(() => {
    void limparPedidosAntigos();
    setInterval(() => void limparPedidosAntigos(), 24 * 60 * 60 * 1000);
  }, proximaExecucao.getTime() - agora.getTime());
}

