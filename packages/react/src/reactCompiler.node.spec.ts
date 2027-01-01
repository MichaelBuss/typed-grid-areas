/**
 * React Compiler skips what it can't compile and runs it as written, so a
 * component it bails out on still works and nothing else notices. This spec
 * notices: it compiles the adapter source and fails on any error or bailout,
 * and on any component the compiler didn't compile at all.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { compileWithReactCompiler } from "./test-utils/reactCompiler.ts";

/** Every source file that declares components: both builds' grid roots, and what they share. */
const sourcePaths = [
  "components.tsx",
  "gridComponent.tsx",
  "gridComponent.server.tsx",
  "slotCheck.client.tsx",
].map(file => resolve(__dirname, file));

describe("the React adapter under React Compiler", () => {
  it("compiles every component it creates, without errors or bailouts", async () => {
    const events = [];
    for (const sourcePath of sourcePaths) {
      const compiled = await compileWithReactCompiler(readFileSync(sourcePath, "utf8"), sourcePath);
      events.push(...compiled.events);
    }

    const problems = events.flatMap(event => {
      const line = "fnLoc" in event ? event.fnLoc?.start.line : undefined;
      switch (event.kind) {
        case "CompileError":
        case "CompileDiagnostic":
          return [`${event.kind} (line ${line}): ${event.detail.reason}`];
        case "CompileSkip":
          return [`${event.kind} (line ${line}): ${event.reason}`];
        case "PipelineError":
          return [`${event.kind} (line ${line}): ${event.data}`];
        default:
          return [];
      }
    });
    expect(problems).toEqual([]);

    const compiled = events.flatMap(event =>
      event.kind === "CompileSuccess" ? [event.fnName] : [],
    );
    // Each build's grid root, a slot, the root of a nested grid, and the Server Components slot check.
    expect(compiled.sort()).toEqual(
      ["GridSlotCheck", "NestedRoot", "Root", "Root", "SlotComponent"].sort(),
    );
  });
});
