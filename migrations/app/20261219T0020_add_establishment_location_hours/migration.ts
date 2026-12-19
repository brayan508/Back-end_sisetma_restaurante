#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1b0e64cde4ad62010940f07c13d04613a80bf28eeda1cca2c12dc2f082b2af4a/contract';
import startContract from '../../snapshots/1b0e64cde4ad62010940f07c13d04613a80bf28eeda1cca2c12dc2f082b2af4a/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/6d4ed59255b3fa661112c236a98d8350c2b6a220ef3fe64b1892441756db071d/contract';
import endContract from '../../snapshots/6d4ed59255b3fa661112c236a98d8350c2b6a220ef3fe64b1892441756db071d/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('cidade', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('estado', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('horarioAbertura', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('horarioFechamento', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
