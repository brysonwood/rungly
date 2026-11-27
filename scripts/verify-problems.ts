import { problems } from "../src/lib/data/problems";
import { runAllTests } from "../src/lib/plc/testbench";
import type { PLCProgram } from "../src/lib/plc/types";

let failures = 0;

for (const problem of problems) {
  const solutions: { name: string; program: PLCProgram }[] = [];
  if (problem.solution.LADDER) {
    solutions.push({
      name: "ladder",
      program: {
        dialect: "ALLEN_BRADLEY",
        language: "LADDER",
        scanTimeMs: 10,
        tags: problem.tags,
        rungs: problem.solution.LADDER,
      },
    });
  }
  if (problem.solution.STRUCTURED_TEXT) {
    solutions.push({
      name: "st",
      program: {
        dialect: "ALLEN_BRADLEY",
        language: "STRUCTURED_TEXT",
        scanTimeMs: 10,
        tags: problem.tags,
        stCode: problem.solution.STRUCTURED_TEXT,
      },
    });
  }

  for (const solution of solutions) {
    const result = runAllTests(solution.program, problem.tests);
    if (result.passed) {
      console.log(`PASS  ${problem.slug} [${solution.name}]  ${result.cases.length} cases, ${result.totalScans} scans`);
    } else {
      failures += 1;
      console.log(`FAIL  ${problem.slug} [${solution.name}]`);
      if (result.compileErrors.length) {
        console.log(result.compileErrors);
      }
      for (const test of result.cases) {
        if (test.passed) continue;
        console.log(`  case ${test.caseId} (${test.name}) ${test.passedChecks}/${test.totalChecks}`);
        for (const failure of test.failures.slice(0, 5)) {
          console.log(`    ${failure.timeMs}ms ${failure.message}`);
        }
        if (test.fault) console.log(`    fault: ${test.fault}`);
      }
    }
  }

  const starterResult = runAllTests(
    {
      dialect: "ALLEN_BRADLEY",
      language: "LADDER",
      scanTimeMs: 10,
      tags: problem.tags,
      rungs: problem.starter.LADDER,
    },
    problem.tests,
  );
  if (starterResult.passed) {
    failures += 1;
    console.log(`WARN  ${problem.slug} starter already passes (problem too easy or tests wrong)`);
  } else {
    console.log(
      `ok    ${problem.slug} starter fails as expected (${starterResult.cases.filter((c) => !c.passed).length}/${starterResult.cases.length} cases)`,
    );
  }
}

if (failures > 0) {
  console.error(`\n${failures} verification failure(s).`);
  process.exit(1);
}
console.log("\nAll problem solutions pass.");
