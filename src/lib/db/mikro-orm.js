import { MikroORM } from '@mikro-orm/mssql';
import config from '../../../mikro-orm.mssql.config.js';
import { Migrator } from '@mikro-orm/migrations';

const globalForMikroORM = globalThis;
export async function getORM() {
  if (!globalForMikroORM.__micsChessOrmPromise) globalForMikroORM.__micsChessOrmPromise = MikroORM.init(config);
  return globalForMikroORM.__micsChessOrmPromise;
}
export async function getEntityManager() {
  const orm = await getORM();
  return orm.em.fork();
}
