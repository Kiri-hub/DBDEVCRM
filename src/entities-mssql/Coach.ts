import { Collection, defineEntity, p } from '@mikro-orm/core';
import { StudentSubscription } from './StudentSubscription';
export class Coach {
  id!: number; fullName!: string; elo!: number;
  studentSubscriptionCollection = new Collection<StudentSubscription>(this);
}
export const CoachSchema = defineEntity({
  class: Coach, tableName: 'Coach',
  properties: {
    id: p.integer().primary(),
    fullName: p.string().columnType('varchar(200)').unique('UQ_coach_full_name'),
    elo: p.integer(),
    studentSubscriptionCollection: () => p.oneToMany(StudentSubscription).mappedBy('coach'),
  },
});
