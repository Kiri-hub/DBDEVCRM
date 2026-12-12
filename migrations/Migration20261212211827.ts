
import { Migration } from '@mikro-orm/migrations';

export class Migration20261212211827 extends Migration {
  override up(): void {
    this.addSql(`
      ALTER TABLE [dbo].[Subscription]
      ADD [is_group] BIT NOT NULL
      CONSTRAINT [DF_Subscription_is_group] DEFAULT (0);
    `);
  }

  override down(): void {
    this.addSql(`
      ALTER TABLE [dbo].[Subscription]
      DROP CONSTRAINT [DF_Subscription_is_group];

      ALTER TABLE [dbo].[Subscription]
      DROP COLUMN [is_group];
    `);
  }
}
