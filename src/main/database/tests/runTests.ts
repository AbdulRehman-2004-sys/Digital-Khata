import { runPhase1Tests } from './phase1TestRunner';

async function main() {
  console.log('Running Khata Phase 1 Test Suite...');
  const result = await runPhase1Tests();
  result.log.forEach(line => console.log(line));

  if (result.failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

main().catch(err => {
  console.error('Fatal error running tests:', err);
  process.exit(1);
});
