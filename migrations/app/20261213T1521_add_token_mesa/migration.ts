#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/95ac1d2b7c87d361bf3ae28a9d00013b893bb2e221e9e5ab8452db4876179ca1/contract';
import endContract from '../../snapshots/95ac1d2b7c87d361bf3ae28a9d00013b893bb2e221e9e5ab8452db4876179ca1/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/d0f2a847ba287ea6e110421016fe78b607c8d97b37635afbc50c6ffbdb222f19/contract';
import startContract from '../../snapshots/d0f2a847ba287ea6e110421016fe78b607c8d97b37635afbc50c6ffbdb222f19/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'Mesa',
        column: 'token',
        type: 'text',
      }),
      this.addUnique({
        schema: 'public',
        table: 'Mesa',
        constraint: 'Mesa_token_key',
        columns: ['token'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
