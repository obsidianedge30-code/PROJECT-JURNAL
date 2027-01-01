import { test } from 'bun:test';
import { runSecurityRulesAudit } from '../../firestore.rules.test';

test('Firestore security rules audit passes in the Firebase Emulator', async () => {
  await runSecurityRulesAudit();
}, 30000);
