#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/26de56cee3ca08c7b9931b60d0c7417616b220be194104460e69ca4c07a8a39a/contract';
import endContract from '../../snapshots/26de56cee3ca08c7b9931b60d0c7417616b220be194104460e69ca4c07a8a39a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/dfdca1dbb88908b424fc88d192878bee189e3f95f8eaec022795c76688b29b72/contract';
import startContract from '../../snapshots/dfdca1dbb88908b424fc88d192878bee189e3f95f8eaec022795c76688b29b72/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'User',
        column: 'cnpj',
        type: 'text',
      }),
      this.addUnique({
        schema: 'public',
        table: 'User',
        constraint: 'User_cnpj_key',
        columns: ['cnpj'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
