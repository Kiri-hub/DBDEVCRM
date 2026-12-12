import { Collection, defineEntity, p } from '@mikro-orm/core';
import { StudentSubscription } from './StudentSubscription';

export class Subscription {
  id!: number;
  name!: string;
  description?: string;
  price!: string;
  isGroup!: boolean;
  studentSubscriptionCollection = new Collection<StudentSubscription>(this);
}

export const SubscriptionSchema = defineEntity({
  class: Subscription,
  tableName: 'Subscription',
  properties: {
    id: p.integer().primary(),
    name: p.string().length(150),
    description: p.string().length(500).nullable(),
    price: p.decimal().precision(10).scale(2),
    isGroup: p.boolean().default(false),
    studentSubscriptionCollection: () => p.oneToMany(StudentSubscription).mappedBy('subscription'),
  },
});