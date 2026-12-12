import { Collection, defineEntity, p } from '@mikro-orm/core';
import { StudentSubscription } from './StudentSubscription';
export class Student {
  id!: number; fullName!: string; isActive!: boolean;
  studentSubscriptionCollection = new Collection<StudentSubscription>(this);
}
export const StudentSchema = defineEntity({
  class: Student, tableName: 'Student',
  properties: {
    id: p.integer().primary(),
    fullName: p.string().columnType('varchar(150)').unique('UQ_student_full_name'),
    isActive: p.boolean().defaultRaw('1'),
    studentSubscriptionCollection: () => p.oneToMany(StudentSubscription).mappedBy('student'),
  },
});
