import type { Request, Response } from "express";

export type ContagemDependencias = Record<string, number>;

export function exigirConfirmacaoDependencias(
  req: Request,
  res: Response,
  dependencias: ContagemDependencias,
) {
  const temDependencias = Object.values(dependencias).some((quantidade) => quantidade > 0);
  if (!temDependencias) return true;

  const confirmadas = req.body?.confirmarDependencias === true
    ? req.body?.dependenciasConfirmadas as Record<string, unknown> | undefined
    : undefined;
  const contagensIguais = confirmadas && Object.entries(dependencias).every(
    ([chave, quantidade]) => Number(confirmadas[chave]) === quantidade,
  );
  if (contagensIguais) return true;

  const descricao = Object.entries(dependencias)
    .filter(([, quantidade]) => quantidade > 0)
    .map(([chave, quantidade]) => `${quantidade} ${rotulos[chave] ?? chave}`)
    .join(", ");
  const aviso = `Esta exclusão também apagará ${descricao}. Os dados serão removidos permanentemente. Deseja continuar?`;

  res.status(409).json({
    code: "CONFIRMACAO_DEPENDENCIAS",
    error: aviso,
    dependencias,
  });
  return false;
}

const rotulos: Record<string, string> = {
  sessoes: "sessões",
  pedidos: "pedidos",
  itens: "itens de pedido",
  produtos: "produtos",
};
