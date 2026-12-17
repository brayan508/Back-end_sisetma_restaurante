#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1b0e64cde4ad62010940f07c13d04613a80bf28eeda1cca2c12dc2f082b2af4a/contract';
import endContract from '../../snapshots/1b0e64cde4ad62010940f07c13d04613a80bf28eeda1cca2c12dc2f082b2af4a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/57f342ee9190653bb2c0ee07bee4e35a6c8364d70437ed2ec097b880590b16a4/contract';
import startContract from '../../snapshots/57f342ee9190653bb2c0ee07bee4e35a6c8364d70437ed2ec097b880590b16a4/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('fotoCapaUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('fotoPerfilUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
