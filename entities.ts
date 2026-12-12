import { CoachSchema } from './src/entities-mssql/Coach';
import { PaymentSchema } from './src/entities-mssql/Payment';
import { StudentSchema } from './src/entities-mssql/Student';
import { StudentSubscriptionSchema } from './src/entities-mssql/StudentSubscription';
import { SubscriptionSchema } from './src/entities-mssql/Subscription';

export const entities = [CoachSchema, PaymentSchema, StudentSchema, StudentSubscriptionSchema, SubscriptionSchema] as const;
