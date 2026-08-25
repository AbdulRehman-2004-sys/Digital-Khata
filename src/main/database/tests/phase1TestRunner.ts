import fs from 'fs';
import path from 'path';
import { DatabaseConnection } from '../connection';
import { KhataService } from '../services/khataService';
import {
  rupeesToPaisa,
  paisaToRupees,
  calculateItemTotalPaisa,
  calculateTransactionSubtotalPaisa
} from '../calculations';

export async function runPhase1Tests(): Promise<{ passed: number; failed: number; log: string[] }> {
  const log: string[] = [];
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      passed++;
      log.push(`✅ PASSED: ${testName}`);
    } else {
      failed++;
      log.push(`❌ FAILED: ${testName}`);
    }
  }

  log.push('==================================================');
  log.push('  KHATA PHASE 1 - CORE BUSINESS & DATABASE TESTS  ');
  log.push('==================================================');

  // Pure Calculation Rule Tests (Tests 1 - 5)
  try {
    // Test 1: 10 x 500 = 5000
    const t1UnitPricePaisa = rupeesToPaisa(500);
    const t1TotalPaisa = calculateItemTotalPaisa(10, t1UnitPricePaisa);
    const t1Rupees = paisaToRupees(t1TotalPaisa);
    assert(t1Rupees === 5000, 'Test 1: 10 x 500 = 5000');

    // Test 2: 20 x 450 = 9000
    const t2UnitPricePaisa = rupeesToPaisa(450);
    const t2TotalPaisa = calculateItemTotalPaisa(20, t2UnitPricePaisa);
    const t2Rupees = paisaToRupees(t2TotalPaisa);
    assert(t2Rupees === 9000, 'Test 2: 20 x 450 = 9000');

    // Test 3: 5000 + 9000 = 14000
    const t3SubtotalPaisa = calculateTransactionSubtotalPaisa([t1TotalPaisa, t2TotalPaisa]);
    const t3Rupees = paisaToRupees(t3SubtotalPaisa);
    assert(t3Rupees === 14000, 'Test 3: 5000 + 9000 = 14000');

    // Test 4: 14000 - 6000 = 8000
    const t4PaymentPaisa = rupeesToPaisa(6000);
    const t4OutstandingPaisa = t3SubtotalPaisa - t4PaymentPaisa;
    const t4Rupees = paisaToRupees(t4OutstandingPaisa);
    assert(t4Rupees === 8000, 'Test 4: 14000 - 6000 = 8000');

    // Test 5: 14000 - 6000 - 2000 = 6000
    const t5Payment2Paisa = rupeesToPaisa(2000);
    const t5OutstandingPaisa = t3SubtotalPaisa - t4PaymentPaisa - t5Payment2Paisa;
    const t5Rupees = paisaToRupees(t5OutstandingPaisa);
    assert(t5Rupees === 6000, 'Test 5: 14000 - 6000 - 2000 = 6000');
  } catch (err: any) {
    log.push(`❌ EXCEPTION in pure calculation tests: ${err.message}`);
  }

  // Database Integration Tests (Tests 6 - 12)
  const testDbDir = path.join(process.cwd(), 'scratch');
  if (!fs.existsSync(testDbDir)) {
    fs.mkdirSync(testDbDir, { recursive: true });
  }
  const testDbPath = path.join(testDbDir, 'test_phase1.db');
  if (fs.existsSync(testDbPath)) {
    try { fs.unlinkSync(testDbPath); } catch (_) {}
  }

  const dbConn = new DatabaseConnection();
  await dbConn.initialize(testDbPath);
  const service = new KhataService(dbConn);

  try {
    // Setup test customer (automatically creates Khata)
    const customer = service.createCustomer({ name: 'Ali Khan', phone: '03001234567' });
    const khataId = customer.khataId!;

    // Test 6: Multiple transaction items calculate correctly (including weight e.g. 5.5 kg x 120 = 660)
    const tx1 = service.createTransaction({
      khataId,
      date: '2026-08-19',
      items: [
        { itemName: 'Sugar (kg)', quantity: 10, unitPrice: 500 }, // 5000
        { itemName: 'Rice (kg)', quantity: 20, unitPrice: 450 },  // 9000
        { itemName: 'Flour (kg)', quantity: 5.5, unitPrice: 120 } // 660
      ]
    });
    assert(tx1.subtotal === 14660, 'Test 6: Multiple items (with fractional 5.5kg weight) subtotal = 14660');

    // Test 7: Multiple transactions calculate correctly
    const tx2 = service.createTransaction({
      khataId,
      date: '2026-08-19',
      items: [
        { itemName: 'Cooking Oil', quantity: 2, unitPrice: 1000 } // 2000
      ]
    });
    assert(tx2.subtotal === 2000, 'Test 7a: Second transaction subtotal = 2000');

    const summary1 = service.getKhataSummary(khataId);
    assert(summary1.totalTransactions === 16660, 'Test 7b: Total transactions sum (14660 + 2000) = 16660');

    // Test 8: Multiple payments calculate correctly
    service.createPayment({ khataId, amount: 6000, date: '2026-08-19' });
    service.createPayment({ khataId, amount: 2000, date: '2026-08-19' });

    const summary2 = service.getKhataSummary(khataId);
    assert(summary2.totalPayments === 8000, 'Test 8a: Total payments sum (6000 + 2000) = 8000');
    assert(summary2.outstandingBalance === 8660, 'Test 8b: Outstanding balance (16660 - 8000) = 8660');

    // Test 9: Invalid negative quantity is rejected
    let test9Passed = false;
    try {
      service.createTransaction({
        khataId,
        date: '2026-08-19',
        items: [{ itemName: 'Bad Item', quantity: -5, unitPrice: 100 }]
      });
    } catch (err: any) {
      test9Passed = err.message.includes('quantity');
    }
    assert(test9Passed, 'Test 9: Invalid negative quantity is rejected');

    // Test 10: Invalid negative price is rejected
    let test10Passed = false;
    try {
      service.createTransaction({
        khataId,
        date: '2026-08-19',
        items: [{ itemName: 'Bad Item', quantity: 1, unitPrice: -500 }]
      });
    } catch (err: any) {
      test10Passed = err.message.includes('price');
    }
    assert(test10Passed, 'Test 10: Invalid negative price is rejected');

    // Test 11: Invalid/zero payment is rejected
    let test11Passed = false;
    try {
      service.createPayment({ khataId, amount: 0, date: '2026-08-19' });
    } catch (err: any) {
      test11Passed = err.message.includes('greater than 0');
    }
    assert(test11Passed, 'Test 11: Invalid zero payment is rejected');

    // Test 12: Creating a transaction with multiple items is atomic
    const txCountBefore = service.getTransactions(khataId).length;
    try {
      service.createTransaction({
        khataId,
        date: '2026-08-19',
        items: [
          { itemName: 'Good Item', quantity: 1, unitPrice: 100 },
          { itemName: 'Bad Item', quantity: 0, unitPrice: 100 } // triggers failure
        ]
      });
    } catch (err) {
      // expected failure
    }
    const txCountAfter = service.getTransactions(khataId).length;
    assert(txCountBefore === txCountAfter, 'Test 12: Atomic rollback on multi-item transaction failure');

  } finally {
    dbConn.close();
    try { fs.unlinkSync(testDbPath); } catch (_) {}
  }

  log.push('--------------------------------------------------');
  log.push(`SUMMARY: ${passed} passed, ${failed} failed.`);
  log.push('==================================================');

  return { passed, failed, log };
}
