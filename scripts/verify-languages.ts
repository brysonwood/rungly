import { compileFbd, compileIl, compileSfc, FBD_SEAL_IN, IL_SEAL_IN, SFC_TRAFFIC } from "../src/lib/plc/languages";
import { runAllTests } from "../src/lib/plc/testbench";
import { tagDef } from "../src/lib/data/builders";
import type { PLCProgram, TestCase } from "../src/lib/plc/types";

function sealInTags() {
  return [
    tagDef("Start_PB", "BOOL", "INPUT"),
    tagDef("Stop_PB", "BOOL", "INPUT"),
    tagDef("Motor_Run", "BOOL", "OUTPUT"),
  ];
}

const sealInTest: TestCase = {
  id: "lang-seal-in",
  name: "Seal in and stop",
  durationMs: 900,
  steps: [
    { atTimeMs: 100, setInputs: { Start_PB: true }, expectedOutputs: { Motor_Run: true } },
    { atTimeMs: 300, setInputs: { Start_PB: false }, expectedOutputs: { Motor_Run: true } },
    { atTimeMs: 500, setInputs: { Stop_PB: true }, expectedOutputs: { Motor_Run: false } },
    { atTimeMs: 700, setInputs: { Stop_PB: false }, expectedOutputs: { Motor_Run: false } },
  ],
};

function run(label: string, program: PLCProgram, tests: TestCase[]) {
  const result = runAllTests(program, tests);
  if (!result.passed) {
    console.error(`FAIL  ${label}`);
    for (const testCase of result.cases) {
      for (const failure of testCase.failures) {
        console.error(`  ${testCase.name} @ ${failure.timeMs}ms · ${failure.message}`);
      }
    }
    if (result.compileErrors.length) console.error(result.compileErrors);
    process.exitCode = 1;
    return;
  }
  console.log(`PASS  ${label} · ${result.cases.length} case(s), ${result.passedChecks}/${result.totalChecks} checks`);
}

const fbdCode = compileFbd(FBD_SEAL_IN);
run("FBD seal-in", { dialect: "ALLEN_BRADLEY", language: "STRUCTURED_TEXT", scanTimeMs: 10, tags: sealInTags(), stCode: fbdCode }, [sealInTest]);

const il = compileIl(IL_SEAL_IN);
if (il.errors.length) {
  console.error("FAIL  IL compile", il.errors);
  process.exitCode = 1;
} else {
  run("Instruction List seal-in", { dialect: "ALLEN_BRADLEY", language: "STRUCTURED_TEXT", scanTimeMs: 10, tags: sealInTags(), stCode: il.code }, [sealInTest]);
}

const sfcTags = [
  tagDef("Red", "BOOL", "OUTPUT"),
  tagDef("Green", "BOOL", "OUTPUT"),
  tagDef("Yellow", "BOOL", "OUTPUT"),
  tagDef("SFC_State", "INT", "LOCAL"),
  tagDef("SFC_Preset", "INT", "LOCAL"),
  tagDef("SFC_LastState", "INT", "LOCAL"),
  tagDef("SFC_Timer", "TIMER", "LOCAL"),
];

const sfcTest: TestCase = {
  id: "sfc-traffic",
  name: "SFC traffic sequence",
  durationMs: 3400,
  steps: [
    { atTimeMs: 100, expectedOutputs: { Red: true, Green: false, Yellow: false } },
    { atTimeMs: 1300, expectedOutputs: { Red: false, Green: true, Yellow: false } },
    { atTimeMs: 2200, expectedOutputs: { Red: false, Green: false, Yellow: true } },
    { atTimeMs: 3000, expectedOutputs: { Red: true, Green: false, Yellow: false } },
  ],
};

run(
  "SFC traffic sequence",
  {
    dialect: "ALLEN_BRADLEY",
    language: "STRUCTURED_TEXT",
    scanTimeMs: 10,
    tags: sfcTags,
    stCode: compileSfc(SFC_TRAFFIC),
  },
  [sfcTest],
);

if (process.exitCode) process.exit(process.exitCode);
console.log("All language examples pass.");
