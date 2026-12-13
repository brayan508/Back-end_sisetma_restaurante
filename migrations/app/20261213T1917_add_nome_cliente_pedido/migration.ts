#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/3383ac808ee4d4383d90e9107f35c509cdb2f48588e37e3cfe084b85a090e759/contract';
import startContract from '../../snapshots/3383ac808ee4d4383d90e9107f35c509cdb2f48588e37e3cfe084b85a090e759/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/57f342ee9190653bb2c0ee07bee4e35a6c8364d70437ed2ec097b880590b16a4/contract';
import endContract from '../../snapshots/57f342ee9190653bb2c0ee07bee4e35a6c8364d70437ed2ec097b880590b16a4/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Pedido',
        column: col('nomeCliente', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
