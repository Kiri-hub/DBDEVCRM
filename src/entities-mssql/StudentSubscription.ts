import { Collection, defineEntity, p, type Ref } from '@mikro-orm/core';
import { Coach } from './Coach';
import { Payment } from './Payment';
import { Student } from './Student';
import { Subscription } from './Subscription';
export class StudentSubscription {
  id!: number; student!: Ref<Student>; subscription!: Ref<Subscription>; coach!: Ref<Coach>;
  paymentCollection = new Collection<Payment>(this);
}
export const StudentSubscriptionSchema = defineEntity({
  class: StudentSubscription, tableName: 'StudentSubscription',
  properties: {
    id: p.integer().primary(),
    student: () => p.manyToOne(Student).ref().updateRule('no action').deleteRule('no action'),
    subscription: () => p.manyToOne(Subscription).ref().updateRule('no action').deleteRule('no action'),
    coach: () => p.manyToOne(Coach).ref().updateRule('no action').deleteRule('no action'),
    paymentCollection: () => p.oneToMany(Payment).mappedBy('studentSubscription'),
  },
});
