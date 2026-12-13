import { db } from "../prisma/db.js";

// ATENÇÃO: confira na documentação do ORM do Prisma 8 a sintaxe de update.
// Não a conheço, então esta linha é um palpite. Se errar, só aqui muda.
export async function atualizarSessao(
  id: number,
  dados: { status?: "aberta" | "finalizada" | "encerrada"; expiraEmSeg?: number },
) {
  return db.orm.public.SessaoMesa.where({ id }).update(dados);
}