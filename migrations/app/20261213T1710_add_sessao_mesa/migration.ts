#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/3383ac808ee4d4383d90e9107f35c509cdb2f48588e37e3cfe084b85a090e759/contract';
import endContract from '../../snapshots/3383ac808ee4d4383d90e9107f35c509cdb2f48588e37e3cfe084b85a090e759/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/4bdc3ac7001de5958295738422897d63b942db7add3fe2b83ad4ca7295eac07d/contract';
import startContract from '../../snapshots/4bdc3ac7001de5958295738422897d63b942db7add3fe2b83ad4ca7295eac07d/contract.json' with { type: 'json' };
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
        table: 'SessaoMesa',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('expiraEmSeg', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('mesaId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('aberta'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'SessaoMesa_status_check_f4bde19c',
            sql`"status" IN ('aberta', 'finalizada', 'encerrada')`,
          ),
        ],
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'Pedido',
        column: 'sessaoId',
        type: 'int4',
      }),
      this.createIndex({
        schema: 'public',
        table: 'Pedido',
        index: 'Pedido_sessaoId_idx_02f4fdb6',
        columns: ['sessaoId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'SessaoMesa',
        index: 'SessaoMesa_mesaId_idx_81c645f6',
        columns: ['mesaId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'SessaoMesa',
        index: 'SessaoMesa_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'SessaoMesa',
        foreignKey: {
          name: 'SessaoMesa_mesaId_fkey',
          columns: ['mesaId'],
          references: { schema: 'public', table: 'Mesa', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'SessaoMesa',
        foreignKey: {
          name: 'SessaoMesa_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Pedido',
        foreignKey: {
          name: 'Pedido_sessaoId_fkey',
          columns: ['sessaoId'],
          references: { schema: 'public', table: 'SessaoMesa', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
