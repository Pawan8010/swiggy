// Firestore security-rules tests. Run with: npm run test:rules  (starts the Firestore emulator automatically)
import { readFileSync } from 'node:fs';
import { test, before, after } from 'node:test';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import {
  doc, setDoc, updateDoc, getDoc, getDocs, collection, query, where, serverTimestamp, runTransaction, writeBatch, Timestamp, deleteDoc,
} from 'firebase/firestore';

let env;
const db = (uid) => env.authenticatedContext(uid).firestore();
const later = () => Timestamp.fromMillis(Date.now() + 2 * 3600 * 1000);

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-lets-connect',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  });
  await env.clearFirestore();
  // Staff roles can only be assigned by an admin — seed them with rules disabled.
  await env.withSecurityRulesDisabled(async (ctx) => {
    const a = ctx.firestore();
    await setDoc(doc(a, 'users/ops'), { name: 'Ops', role: 'fulfilment', org: 'Ops', email: null, phone: null, createdAt: Timestamp.now() });
    await setDoc(doc(a, 'users/bi'), { name: 'BI', role: 'business', org: 'HQ', email: null, phone: null, createdAt: Timestamp.now() });
  });
});
after(async () => { await env?.cleanup(); });

const profile = (name, role, org) => ({ name, role, org, email: `${name}@x.dev`, phone: null, createdAt: serverTimestamp() });

test('sign-up: users may only create their own student/restaurant profile', async () => {
  await assertSucceeds(setDoc(doc(db('stu'), 'users/stu'), profile('Stu', 'student', 'RIT Islampur')));
  await assertSucceeds(setDoc(doc(db('stu2'), 'users/stu2'), profile('Stu Two', 'student', 'RIT Islampur')));
  await assertSucceeds(setDoc(doc(db('rest'), 'users/rest'), profile('Chef', 'restaurant', 'Campus Biryani Kitchen')));
  await assertSucceeds(setDoc(doc(db('rest2'), 'users/rest2'), profile('Other', 'restaurant', 'Other Kitchen')));
  await assertFails(setDoc(doc(db('evil'), 'users/evil'), profile('Evil', 'business', 'HQ')));
  await assertFails(setDoc(doc(db('evil'), 'users/stu'), profile('Evil', 'student', 'X')));
  await assertFails(updateDoc(doc(db('stu'), 'users/stu'), { role: 'business' }));
  await assertSucceeds(updateDoc(doc(db('stu'), 'users/stu'), { name: 'Student One' }));
  await assertFails(getDoc(doc(db('stu'), 'users/rest')));
  await assertSucceeds(getDoc(doc(db('bi'), 'users/rest')));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'users/stu')));
});

test('cravings: counter changes must be paired with the student’s own craving', async () => {
  const s = db('stu');
  await assertSucceeds(runTransaction(s, async (t) => {
    t.set(doc(s, 'cravings/stu_pizza'), { uid: 'stu', clusterId: 'pizza', text: 'pizza under 150', budget: 150, time: '20:00', diet: 'Vegetarian', pickup: 'Main Campus Gate', quantity: 1, createdAt: serverTimestamp() });
    t.set(doc(s, 'clusters/pizza'), { food: 'Pizza', icon: '🍕', diet: 'Vegetarian', timeSlot: '8–9 PM', budgetLabel: 'Under ₹150', count: 1 });
  }));
  // Inflating demand without a craving is blocked.
  await assertFails(updateDoc(doc(s, 'clusters/pizza'), { count: 50 }));
  await assertFails(updateDoc(doc(db('stu2'), 'clusters/pizza'), { count: 2 }));
  // Second student joins existing cluster.
  const s2 = db('stu2');
  await assertSucceeds(runTransaction(s2, async (t) => {
    const c = await t.get(doc(s2, 'clusters/pizza'));
    t.set(doc(s2, 'cravings/stu2_pizza'), { uid: 'stu2', clusterId: 'pizza', text: '', budget: 140, time: '20:00', diet: 'Vegetarian', pickup: 'Hostel Pickup Zone', quantity: 2, createdAt: serverTimestamp() });
    t.update(doc(s2, 'clusters/pizza'), { count: c.data().count + 1 });
  }));
  // Privacy: students and restaurants cannot read others' cravings.
  await assertFails(getDoc(doc(s, 'cravings/stu2_pizza')));
  await assertFails(getDocs(collection(db('rest'), 'cravings')));
  await assertSucceeds(getDocs(query(collection(s, 'cravings'), where('uid', '==', 'stu'))));
  // Restaurants cannot write clusters.
  await assertFails(updateDoc(doc(db('rest'), 'clusters/pizza'), { count: 99 }));
});

const offer = (over = {}) => ({
  restaurantId: 'rest', restaurantName: 'Campus Biryani Kitchen', clusterId: 'pizza', food: 'Pizza Duo', icon: '🍕', regular: 199,
  tierQty: [2, 3], tierPrices: [149, 129], capacity: 20, count: 0, simulated: 0, window: '8:00–8:20 PM', location: 'Main Campus Gate',
  expiresAt: later(), status: 'active', createdAt: serverTimestamp(), ...over,
});

test('offers: only restaurants create their own valid offers', async () => {
  await assertSucceeds(setDoc(doc(db('rest'), 'offers/o1'), offer()));
  await assertFails(setDoc(doc(db('stu'), 'offers/x'), offer({ restaurantId: 'stu' })));
  await assertFails(setDoc(doc(db('rest'), 'offers/x2'), offer({ restaurantId: 'rest2' })));
  await assertFails(setDoc(doc(db('rest'), 'offers/x3'), offer({ count: 30 })));
  await assertFails(setDoc(doc(db('rest'), 'offers/x4'), offer({ tierPrices: [250, 129] })));
  await assertFails(updateDoc(doc(db('rest2'), 'offers/o1'), { status: 'closed' }));
  await assertFails(updateDoc(doc(db('stu'), 'offers/o1'), { count: 5 }));
});

async function join(uid, budget) {
  const s = db(uid);
  return runTransaction(s, async (t) => {
    const o = await t.get(doc(s, 'offers/o1'));
    t.set(doc(s, `commitments/o1_${uid}`), { uid, offerId: 'o1', budget, status: 'active', food: 'Pizza Duo', icon: '🍕', restaurantName: 'Campus Biryani Kitchen', createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    t.update(doc(s, 'offers/o1'), { count: o.data().count + 1 });
  });
}
async function checkout(uid, tierIndex, price, budgetOverride) {
  const s = db(uid);
  return runTransaction(s, async (t) => {
    const o = (await t.get(doc(s, 'offers/o1'))).data();
    t.set(doc(s, `orders/o1_${uid}`), {
      uid, customerName: uid, offerId: 'o1', restaurantId: o.restaurantId, restaurantName: o.restaurantName, food: o.food, icon: o.icon,
      price: price ?? o.tierPrices[tierIndex], regular: o.regular, tierIndex, pickupCode: 'AB12', window: o.window, location: o.location,
      status: 'Confirmed', batchId: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    t.update(doc(s, `commitments/o1_${uid}`), { status: 'confirmed', updatedAt: serverTimestamp() });
  });
}

test('commitments + checkout: tier unlock and budget lock are enforced by rules', async () => {
  await assertSucceeds(join('stu', 140));
  await assertFails(join('stu', 140)); // already joined
  // Only 1 commitment — tier 0 needs 2 → checkout must fail.
  await assertFails(checkout('stu', 0));
  await assertSucceeds(join('stu2', 130));
  // Forged price is rejected.
  await assertFails(checkout('stu', 0, 99));
  // Tier 1 (3 people) not unlocked yet.
  await assertFails(checkout('stu', 1));
  // stu2 budget 130 < tier-0 price 149 → budget lock blocks.
  await assertFails(checkout('stu2', 0));
  // stu (budget 140) can't take tier 0 (149) either.
  await assertFails(checkout('stu', 0));
  // Raise budget, then checkout succeeds at tier 0.
  await assertSucceeds(updateDoc(doc(db('stu'), 'commitments/o1_stu'), { budget: 160 }));
  await assertSucceeds(checkout('stu', 0));
  // Can't check out twice.
  await assertFails(checkout('stu', 0));
  // Other students can't see this order.
  await assertFails(getDoc(doc(db('stu2'), 'orders/o1_stu')));
  await assertSucceeds(getDoc(doc(db('rest'), 'orders/o1_stu')));
  await assertFails(getDoc(doc(db('rest2'), 'orders/o1_stu')));
  // stu2 cancels; offer count must drop in the same write.
  await assertFails(updateDoc(doc(db('stu2'), 'commitments/o1_stu2'), { status: 'cancelled' }));
  const s2 = db('stu2');
  await assertSucceeds(runTransaction(s2, async (t) => {
    const o = await t.get(doc(s2, 'offers/o1'));
    t.update(doc(s2, 'commitments/o1_stu2'), { status: 'cancelled', updatedAt: serverTimestamp() });
    t.update(doc(s2, 'offers/o1'), { count: o.data().count - 1 });
  }));
});

test('order lifecycle: restaurant → fulfilment → verified pickup', async () => {
  const r = db('rest'), ops = db('ops');
  await assertFails(updateDoc(doc(db('stu'), 'orders/o1_stu'), { status: 'Collected' }));
  await assertFails(updateDoc(doc(r, 'orders/o1_stu'), { status: 'Collected' }));
  await assertFails(updateDoc(doc(db('rest2'), 'orders/o1_stu'), { status: 'Preparing' }));
  await assertSucceeds(updateDoc(doc(r, 'orders/o1_stu'), { status: 'Preparing', updatedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(r, 'orders/o1_stu'), { status: 'Ready for pickup', updatedAt: serverTimestamp() }));
  // Ops can't skip straight to Collected.
  await assertFails(updateDoc(doc(ops, 'orders/o1_stu'), { status: 'Collected' }));
  const b = writeBatch(ops);
  b.set(doc(ops, 'batches/b1'), { code: 'BAT-001', restaurantName: 'Campus Biryani Kitchen', location: 'Main Campus Gate', status: 'Scheduled', partner: null, orderIds: ['o1_stu'], createdAt: serverTimestamp() });
  b.update(doc(ops, 'orders/o1_stu'), { status: 'Scheduled', batchId: 'b1', updatedAt: serverTimestamp() });
  await assertSucceeds(b.commit());
  for (const s of ['Partner assigned', 'Picked up', 'Out for delivery', 'Arrived at campus']) {
    const w = writeBatch(ops);
    w.update(doc(ops, 'batches/b1'), { status: s, partner: 'Delivery Partner 01' });
    w.update(doc(ops, 'orders/o1_stu'), { status: s, updatedAt: serverTimestamp() });
    await assertSucceeds(w.commit());
  }
  await assertFails(setDoc(doc(db('stu'), 'batches/x'), { code: 'X', restaurantName: 'x', location: 'x', status: 'Scheduled', partner: null, orderIds: [], createdAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(ops, 'orders/o1_stu'), { status: 'Collected', updatedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(ops, 'batches/b1'), { status: 'Completed' }));
});

test('business: reads everything and can reset; others cannot delete', async () => {
  const bi = db('bi');
  await assertSucceeds(getDocs(collection(bi, 'orders')));
  await assertSucceeds(getDocs(collection(bi, 'commitments')));
  await assertFails(getDocs(collection(db('stu'), 'orders')));
  await assertFails(deleteDoc(doc(db('stu'), 'orders/o1_stu')));
  await assertSucceeds(deleteDoc(doc(bi, 'orders/o1_stu')));
  await assertSucceeds(setDoc(doc(bi, 'clusters/noodles'), { food: 'Noodles', icon: '🍜', diet: 'Any', timeSlot: '8–9 PM', budgetLabel: 'Under ₹120', count: 9 }));
});
