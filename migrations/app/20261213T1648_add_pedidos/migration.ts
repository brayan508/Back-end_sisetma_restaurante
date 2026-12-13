#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/4bdc3ac7001de5958295738422897d63b942db7add3fe2b83ad4ca7295eac07d/contract';
import endContract from '../../snapshots/4bdc3ac7001de5958295738422897d63b942db7add3fe2b83ad4ca7295eac07d/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/95ac1d2b7c87d361bf3ae28a9d00013b893bb2e221e9e5ab8452db4876179ca1/contract';
import startContract from '../../snapshots/95ac1d2b7c87d361bf3ae28a9d00013b893bb2e221e9e5ab8452db4876179ca1/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'ItemPedido',
        columns: [
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('nome', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('pedidoId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('precoCentavos', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('produtoId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('quantidade', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Pedido',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('mesaId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('pendente'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('totalCentavos', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Pedido_status_check_4e7aeee6',
            sql`"status" IN ('pendente', 'preparando', 'pronto', 'entregue', 'cancelado')`,
          ),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ItemPedido',
        index: 'ItemPedido_pedidoId_idx_4742647d',
        columns: ['pedidoId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ItemPedido',
        index: 'ItemPedido_produtoId_idx_eb62fdb9',
        columns: ['produtoId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Pedido',
        index: 'Pedido_mesaId_idx_81c645f6',
        columns: ['mesaId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Pedido',
        index: 'Pedido_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ItemPedido',
        foreignKey: {
          name: 'ItemPedido_pedidoId_fkey',
          columns: ['pedidoId'],
          references: { schema: 'public', table: 'Pedido', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ItemPedido',
        foreignKey: {
          name: 'ItemPedido_produtoId_fkey',
          columns: ['produtoId'],
          references: { schema: 'public', table: 'Produto', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Pedido',
        foreignKey: {
          name: 'Pedido_mesaId_fkey',
          columns: ['mesaId'],
          references: { schema: 'public', table: 'Mesa', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Pedido',
        foreignKey: {
          name: 'Pedido_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
