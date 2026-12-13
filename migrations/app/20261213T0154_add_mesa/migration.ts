#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/3681a3b22316474d139d31e75a816aeebd410dca8bc4d7acffeaf4f6b45b23bf/contract';
import startContract from '../../snapshots/3681a3b22316474d139d31e75a816aeebd410dca8bc4d7acffeaf4f6b45b23bf/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/83a199bf41bcbcc0031d2c7c22b386e82168399db8277f513b193fa2c1a0e1c6/contract';
import endContract from '../../snapshots/83a199bf41bcbcc0031d2c7c22b386e82168399db8277f513b193fa2c1a0e1c6/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Mesa',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('numero', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Mesa',
        constraint: 'Mesa_userId_numero_key',
        columns: ['userId', 'numero'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Mesa',
        index: 'Mesa_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Mesa',
        foreignKey: {
          name: 'Mesa_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
