import { NextResponse } from 'next/server';
import { getEntityManager } from '../../../../lib/db/mikro-orm.js';
export const dynamic='force-dynamic';
export async function GET() {
 try {
  const em=await getEntityManager();
  const [students,activeStudents,coaches,subscriptions,assignments,payments]=await Promise.all([
   em.count('Student',{}),em.count('Student',{isActive:true}),em.count('Coach',{}),em.count('Subscription',{}),em.count('StudentSubscription',{}),em.find('Payment',{})
  ]);
  const unpaid=payments.filter(p=>String(p.status).toLowerCase()!=='paid');
  return NextResponse.json({students,activeStudents,coaches,subscriptions,assignments,paymentCount:payments.length,unpaid:unpaid.length});
 } catch(e) { return NextResponse.json({error:e.message},{status:500}); }
}
