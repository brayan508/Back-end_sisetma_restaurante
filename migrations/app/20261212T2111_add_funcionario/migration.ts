#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/26de56cee3ca08c7b9931b60d0c7417616b220be194104460e69ca4c07a8a39a/contract';
import startContract from '../../snapshots/26de56cee3ca08c7b9931b60d0c7417616b220be194104460e69ca4c07a8a39a/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/3681a3b22316474d139d31e75a816aeebd410dca8bc4d7acffeaf4f6b45b23bf/contract';
import endContract from '../../snapshots/3681a3b22316474d139d31e75a816aeebd410dca8bc4d7acffeaf4f6b45b23bf/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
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
        table: 'Funcionario',
        columns: [
          col('cargo', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('nome', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('passwordHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Funcionario_cargo_check_1bed8bde',
            sql`"cargo" IN ('garcom', 'cozinheiro', 'outros')`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Funcionario',
        constraint: 'Funcionario_email_key',
        columns: ['email'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Funcionario',
        index: 'Funcionario_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Funcionario',
        foreignKey: {
          name: 'Funcionario_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
