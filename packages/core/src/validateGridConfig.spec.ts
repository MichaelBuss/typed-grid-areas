import { GridConfig } from "./types.ts";
import { validateGridConfig } from "./validateGridConfig.ts";

describe("validateGridConfig", () => {
  describe("empty config validation", () => {
    it("should warn when areas array is empty", () => {
      const config: GridConfig<string> = {
        areas: [],
        layouts: [{ cells: [["test"]] }],
      };

      const errors = validateGridConfig(config);

      expect(errors).toContainEqual(expect.stringContaining("no areas defined"));
    });

    it("should warn when layouts array is empty", () => {
      const config: GridConfig<"icon"> = {
        areas: ["icon"],
        layouts: [],
      };

      const errors = validateGridConfig(config);

      expect(errors).toContainEqual(expect.stringContaining("no layouts defined"));
    });
  });

  describe("area name validation", () => {
    it("should warn when layout contains unknown area name", () => {
      const config: GridConfig<"icon"> = {
        areas: ["icon"],
        layouts: [{ cells: [["icon", "unknown" as any]] }],
      };

      const errors = validateGridConfig(config);

      expect(errors).toContainEqual(expect.stringContaining('Unknown area name "unknown"'));
    });

    it("should allow empty cell marker '.'", () => {
      const config: GridConfig<"icon"> = {
        areas: ["icon"],
        layouts: [{ cells: [["icon", "."]] }],
      };

      const errors = validateGridConfig(config);

      expect(errors).toHaveLength(0);
    });

    it("should warn when 'when' clause contains unknown area name", () => {
      const config: GridConfig<"icon"> = {
        areas: ["icon"],
        layouts: [
          {
            when: ["icon", "unknown" as "icon"],
            cells: [["icon"]],
          },
        ],
      };

      const errors = validateGridConfig(config);

      expect(errors).toContainEqual(
        expect.stringContaining("Unknown area \"unknown\" in 'when' clause"),
      );
    });

    it("should warn when 'unless' clause contains unknown area name", () => {
      const config: GridConfig<"icon"> = {
        areas: ["icon"],
        layouts: [{ unless: ["unknown" as "icon"], cells: [["icon"]] }],
      };

      const errors = validateGridConfig(config);

      expect(errors).toContainEqual(
        expect.stringContaining("Unknown area \"unknown\" in 'unless' clause"),
      );
    });
  });

  describe("dimension validation", () => {
    it("should warn when rows array length doesn't match layout row count", () => {
      const config: GridConfig<"icon" | "info"> = {
        areas: ["icon", "info"],
        layouts: [
          {
            cells: [
              ["icon", "info"],
              ["icon", "info"],
            ],
            rows: ["auto"], // Only 1 row specified, but layout has 2
          },
        ],
      };

      const errors = validateGridConfig(config);

      expect(errors).toContainEqual(
        expect.stringContaining("rows array length (1) doesn't match layout row count (2)"),
      );
    });

    it("should warn when columns array length doesn't match layout column count", () => {
      const config: GridConfig<"icon" | "info"> = {
        areas: ["icon", "info"],
        layouts: [
          {
            cells: [["icon", "info"]],
            columns: ["48px"], // Only 1 column specified, but layout has 2
          },
        ],
      };

      const errors = validateGridConfig(config);

      expect(errors).toContainEqual(
        expect.stringContaining("columns array length (1) doesn't match layout column count (2)"),
      );
    });

    it("should warn when rows have inconsistent column counts", () => {
      const config: GridConfig<"icon" | "info" | "tag"> = {
        areas: ["icon", "info", "tag"],
        layouts: [
          {
            cells: [
              ["icon", "info"],
              ["tag"], // Only 1 column, first row has 2
            ],
          },
        ],
      };

      const errors = validateGridConfig(config);

      expect(errors).toContainEqual(
        expect.stringContaining("Row 1 has 1 columns, but row 0 has 2"),
      );
    });
  });

  describe("condition validation", () => {
    it("should accept a 'when' area the layout leaves out, which it hides", () => {
      const config: GridConfig<"icon" | "info"> = {
        areas: ["icon", "info"],
        layouts: [{ cells: [["icon", "info"]] }, { when: ["icon", "info"], cells: [["icon"]] }],
      };

      expect(validateGridConfig(config)).toHaveLength(0);
    });
  });

  describe("breakpoint validation", () => {
    it("should validate breakpoint layouts for dimension mismatches", () => {
      const config: GridConfig<"icon" | "info"> = {
        areas: ["icon", "info"],
        layouts: [
          {
            cells: [["icon", "info"]],
            breakpoints: {
              "@md": {
                cells: [
                  ["icon", "info"],
                  ["icon", "info"],
                ],
                rows: ["auto"], // Mismatch: 1 row size for 2 rows
              },
            },
          },
        ],
      };

      const errors = validateGridConfig(config);

      expect(errors).toContainEqual(expect.stringContaining('breakpoint "@md"'));
      expect(errors).toContainEqual(expect.stringContaining("rows array length (1) doesn't match"));
    });

    it("should validate breakpoint layouts for unknown area names", () => {
      const config: GridConfig<"icon" | "info"> = {
        areas: ["icon", "info"],
        layouts: [
          {
            cells: [["icon", "info"]],
            breakpoints: {
              "@lg": {
                cells: [["icon", "unknown" as "info"]],
              },
            },
          },
        ],
      };

      const errors = validateGridConfig(config);

      expect(errors).toContainEqual(expect.stringContaining('breakpoint "@lg"'));
      expect(errors).toContainEqual(expect.stringContaining('Unknown area name "unknown"'));
    });
  });

  describe("breakpoint key validation", () => {
    /** A config with a base layout and at most one conditional layout, each with breakpoints under the given keys. */
    function withBreakpoints(...keysByLayout: Array<Array<string>>): GridConfig<"a"> {
      return {
        areas: ["a"],
        layouts: keysByLayout.map((keys, i) => ({
          when: i === 0 ? undefined : ["a"],
          cells: [["a"]],
          breakpoints: Object.fromEntries(keys.map(key => [key, { cells: [["a"]] }])),
        })),
      };
    }

    it.each(["@[50%]", "@[calc(1rem + 2ch)]", "@[10cqw]", "@huge", "@[-5rem]", "@[1e3px]"])(
      "should warn about the unsupported key %s",
      key => {
        const errors = validateGridConfig(withBreakpoints([key]));

        expect(errors).toEqual([
          expect.stringMatching(
            new RegExp(
              `^Layout 0: Breakpoint "${key.replace(/[[\](){}+.*?^$|\\]/g, "\\$&")}" isn't supported\\. .*px, rem, em, ch, ex, vw, vh, vi, vb`,
            ),
          ),
        ]);
      },
    );

    it("should warn once when one layout mixes units, naming each key's unit and why", () => {
      const errors = validateGridConfig(withBreakpoints(["@[20ch]", "@sm"]));

      expect(errors).toEqual([
        expect.stringContaining('Breakpoints mix units: "@[20ch]" (ch), "@sm" (rem).'),
      ]);
      expect(errors[0]).toContain("must share a unit (named sizes are rem)");
      expect(errors[0]).toContain("can't be ordered when the CSS is generated");
    });

    it("should warn when different layouts use different units", () => {
      const errors = validateGridConfig(withBreakpoints(["@[20ch]"], ["@[500px]"]));

      expect(errors).toEqual([
        expect.stringContaining('Breakpoints mix units: "@[20ch]" (ch), "@[500px]" (px).'),
      ]);
    });

    it.each([[["@[27.5rem]", "@md"]], [["@[20ch]", "@[40ch]"]], [["@[.5em]", "@[0em]"]]])(
      "should accept breakpoints that share a unit: %j",
      keys => {
        expect(validateGridConfig(withBreakpoints(keys))).toEqual([]);
      },
    );
  });

  describe("duplicate condition validation", () => {
    it("should report the whole condition two layouts share", () => {
      const config: GridConfig<"icon" | "info" | "tag"> = {
        areas: ["icon", "info", "tag"],
        layouts: [
          { cells: [["info"]] },
          { when: ["icon"], unless: ["tag"], cells: [["icon", "info"]] },
          { when: ["icon"], unless: ["tag"], cells: [["info", "icon"]] },
        ],
      };

      expect(validateGridConfig(config)).toEqual([
        "Layout 2 has the same condition as Layout 1 (when: icon; unless: tag). " +
          "Layout 2 will override Layout 1 since it appears later.",
      ]);
    });

    it("should warn when two layouts have the same condition", () => {
      const config: GridConfig<"icon" | "info"> = {
        areas: ["icon", "info"],
        layouts: [
          {
            when: ["icon", "info"],
            cells: [["icon", "info"]],
          },
          {
            when: ["icon", "info"],
            cells: [["info", "icon"]],
          },
        ],
      };

      const errors = validateGridConfig(config);

      expect(errors).toContainEqual(expect.stringContaining("same condition"));
      expect(errors).toContainEqual(expect.stringContaining("Layout 1"));
      expect(errors).toContainEqual(expect.stringContaining("Layout 0"));
      expect(errors).toContainEqual(expect.stringContaining("will override"));
    });

    it("should warn when conditions have the same areas in a different order", () => {
      const config: GridConfig<"icon" | "info" | "tag"> = {
        areas: ["icon", "info", "tag"],
        layouts: [
          {
            when: ["icon", "info", "tag"],
            cells: [["icon", "info", "tag"]],
          },
          {
            when: ["tag", "info", "icon"],
            cells: [["tag", "info", "icon"]],
          },
        ],
      };

      const errors = validateGridConfig(config);

      expect(errors).toContainEqual(expect.stringContaining("same condition"));
    });

    it("should not warn for different conditions", () => {
      const config: GridConfig<"icon" | "info" | "tag"> = {
        areas: ["icon", "info", "tag"],
        layouts: [
          {
            when: ["icon", "info"],
            cells: [["icon", "info"]],
          },
          {
            when: ["icon", "tag"],
            cells: [["icon", "tag"]],
          },
        ],
      };

      const errors = validateGridConfig(config);

      expect(errors).toHaveLength(0);
    });

    it("should not warn when the same 'when' has a different 'unless'", () => {
      const config: GridConfig<"icon" | "info" | "tag"> = {
        areas: ["icon", "info", "tag"],
        layouts: [
          { when: ["icon"], cells: [["icon", "info"]] },
          { when: ["icon"], unless: ["tag"], cells: [["info", "icon"]] },
        ],
      };

      const errors = validateGridConfig(config);

      expect(errors).toHaveLength(0);
    });

    it("should not warn for multiple base layouts without a condition", () => {
      const config: GridConfig<"icon" | "info"> = {
        areas: ["icon", "info"],
        layouts: [{ cells: [["icon"]] }, { cells: [["info"]] }],
      };

      const errors = validateGridConfig(config);

      // Base layouts have no condition, so no duplicate warning
      expect(errors.filter(e => e.includes("same condition"))).toHaveLength(0);
    });
  });

  describe("cell validation", () => {
    it("should accept a layer over empty cells", () => {
      const config: GridConfig<string> = {
        areas: ["photo", "badge"],
        layouts: [{ cells: [["photo", ".+badge"]] }],
      };

      expect(validateGridConfig(config)).toHaveLength(0);
    });

    it("should report a layer over empty cells that isn't a rectangle as a layer", () => {
      const config: GridConfig<string> = {
        areas: ["photo", "badge"],
        layouts: [
          {
            cells: [
              [".+badge", ".+badge"],
              ["photo", ".+badge"],
            ],
          },
        ],
      };

      expect(validateGridConfig(config)).toEqual([
        expect.stringContaining(`Layer "badge" isn't a rectangle`),
      ]);
    });

    it.each(["photo+", "+badge", "photo++badge", "photo+.", "photo+photo"])(
      "should warn about the malformed cell %s",
      cell => {
        const config: GridConfig<string> = {
          areas: ["photo", "badge"],
          layouts: [{ cells: [[cell]] }],
        };

        expect(validateGridConfig(config)).toEqual([
          expect.stringContaining(`Malformed cell "${cell}" at row 0, column 0`),
        ]);
      },
    );

    it("should warn about an unknown area in a layered cell", () => {
      const config: GridConfig<string> = {
        areas: ["photo", "badge"],
        layouts: [{ cells: [["photo+badgee"]] }],
      };

      expect(validateGridConfig(config)).toEqual([
        expect.stringContaining('Unknown area name "badgee" at row 0, column 0'),
      ]);
    });

    it("should warn about areas that aren't rectangles in a breakpoint", () => {
      const config: GridConfig<string> = {
        areas: ["a", "b"],
        layouts: [
          {
            cells: [["a", "b"]],
            breakpoints: {
              "@sm": {
                cells: [
                  ["a", "a"],
                  ["a", "b"],
                ],
              },
            },
          },
        ],
      };

      expect(validateGridConfig(config)).toEqual([
        expect.stringContaining(`Layout 0, breakpoint "@sm": Area "a" isn't a rectangle`),
      ]);
    });

    it("should accept a layer that is also an area in another layout", () => {
      const config: GridConfig<string> = {
        areas: ["photo", "logo"],
        layouts: [
          { cells: [["photo+logo", "photo"]] },
          { when: ["logo"], cells: [["photo", "logo"]] },
        ],
      };

      expect(validateGridConfig(config)).toHaveLength(0);
    });
  });

  describe("valid configurations", () => {
    it("should return empty array for valid config", () => {
      const config: GridConfig<"icon" | "info" | "tag"> = {
        areas: ["icon", "info", "tag"],
        layouts: [
          { cells: [["info"]] },
          {
            when: ["icon", "info"],
            cells: [["icon", "info"]],
            columns: ["48px", "1fr"],
          },
          {
            when: ["icon", "info", "tag"],
            cells: [
              ["icon", "tag"],
              ["icon", "info"],
            ],
            rows: ["auto", "1fr"],
            columns: ["48px", "1fr"],
          },
        ],
      };

      const errors = validateGridConfig(config);

      expect(errors).toHaveLength(0);
    });
  });
});

describe("validateGridConfig size queries", () => {
  const validate = (query: string) =>
    validateGridConfig({
      areas: ["icon"],
      sizeQueries: { q: query },
      layouts: [{ cells: [["icon"]], sizeQueries: { q: { cells: [["icon"]] } } }],
    });

  it.each([
    "(max-height: 500px)",
    "(max-height: 500px) and (min-aspect-ratio: 3/2)",
    "(orientation: portrait) or (aspect-ratio: 1.5) or (width: 0)",
    "((height: 1px) or (min-width: calc(1px + (2px)))) and (max-inline-size: 9em)",
    "(min-block-size: 50dvh)",
    "(MAX-HEIGHT: 500PX)",
    "(max-height: round(500px, 1px)) and (min-height: +5e2px)",
  ])("accepts %s", query => {
    expect(validate(query)).toEqual([]);
  });

  it.each([
    ["(min-heigth: 500px)", 'Unknown feature "min-heigth"'],
    ["(max-height: 500px", "Unbalanced parentheses"],
    ["(max-height: 500px))", "Unbalanced parentheses"],
    ["max-height: 500px", "in parentheses"],
    ["(max-height)", '"(feature: value)"'],
    ["(height: 1px) (width: 1px)", 'with "and" or "or"'],
    ["(height: 1px) and (width: 1px) or (width: 2px)", "mix"],
    ["(max-height: 500pz)", 'Bad value "500pz"'],
    ["(max-height: 500)", 'Bad value "500"'],
    ["(min-aspect-ratio: 3:2)", 'Bad value "3:2"'],
    ["(orientation: wide)", 'Bad value "wide"'],
    ["", "in parentheses"],
  ])("reports %j", (query, message) => {
    expect(validate(query)).toEqual([expect.stringContaining(message)]);
    expect(validate(query)[0]).toContain('Size query "q"');
  });

  it("reports a layout that names an undeclared query", () => {
    const errors = validateGridConfig({
      areas: ["icon"],
      layouts: [{ cells: [["icon"]], sizeQueries: { q: { cells: [["icon"]] } } }],
    });

    expect(errors).toEqual([expect.stringContaining('unknown size query "q"')]);
  });

  it("checks a size query's arrangement", () => {
    const errors = validateGridConfig({
      areas: ["icon"],
      sizeQueries: { q: "(height: 1px)" },
      layouts: [{ cells: [["icon"]], sizeQueries: { q: { cells: [["nope" as "icon"]] } } }],
    });

    expect(errors).toEqual([expect.stringContaining('Layout 0, size query "q"')]);
  });

  it("warns when the mirror selector has no & for the grid", () => {
    const errors = validateGridConfig({
      areas: ["icon"],
      mirror: "[data-flip]",
      layouts: [{ cells: [["icon"]] }],
    });

    expect(errors).toEqual([expect.stringContaining('mirror "[data-flip]" has no "&"')]);
  });
});
