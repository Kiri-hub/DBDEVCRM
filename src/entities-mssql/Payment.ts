import { defineEntity, p, type Ref } from '@mikro-orm/core';
import { StudentSubscription } from './StudentSubscription';
export class Payment {
  id!: number; studentSubscription!: Ref<StudentSubscription>; cost!: string;
  firstPaymentDate!: string; periodStart?: string; periodEnd?: string; paidAt?: string; status!: string;
}
export const PaymentSchema = defineEntity({
  class: Payment, tableName: 'Payment',
  properties: {
    id: p.integer().primary(),
    studentSubscription: () => p.manyToOne(StudentSubscription).ref().updateRule('no action').deleteRule('no action'),
    cost: p.decimal().precision(10).scale(2),
    firstPaymentDate: p.date(), periodStart: p.date().nullable(), periodEnd: p.date().nullable(),
    paidAt: p.date().nullable(), status: p.string().length(20),
  },
});
