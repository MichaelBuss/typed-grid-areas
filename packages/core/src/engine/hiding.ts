import { placeAreas } from "./placement.ts";
import { Condition, Rule, widthRank } from "./rules.ts";

/** What the grid's size container must be for some CSS to apply. */
export type ContainerRange = {
  /** Applies once the grid is given at least this width (from zero when absent). */
  from?: string;
  /** Applies while the grid is given less than this width (no limit when absent). */
  until?: string;
  /** Size queries that must match. */
  matching?: ReadonlyArray<string>;
  /** Size queries that must not match. */
  failing?: ReadonlyArray<string>;
};

/**
 * Hides one area while a rule applies and none of the later rules that
 * would show the area applies, within a width range and for one outcome of
 * the size queries involved.
 *
 * Hiding has to beat a consumer's own `display`, so it is emitted as an
 * important declaration, and an important declaration can't be undone by a
 * later rule without also overriding the consumer. Making each hide exclusive
 * of the rules that come after it avoids needing to undo it at all.
 */
export type HideRule = ContainerRange & {
  area: string;
  condition: Condition;
  /** Conditions of later rules that show the area; none of them may hold. */
  except: ReadonlyArray<Condition>;
};

function isUnconditional({ when, unless }: Condition): boolean {
  return when.length === 0 && unless.length === 0;
}

type QueryCase = Required<Pick<HideRule, "matching" | "failing">> & Pick<HideRule, "except">;

/**
 * The cases in which an area is hidden within one width range: `showing` are
 * the later rules that would show it there. Size queries can't be ordered
 * like widths, so each one among them is split into matching and not, and the
 * two are merged again when it makes no difference.
 */
function queryCases(
  showing: ReadonlyArray<Rule>,
  matching: ReadonlyArray<string>,
  failing: ReadonlyArray<string>,
): Array<QueryCase> {
  const query = showing.find(
    rule => rule.query !== undefined && !matching.includes(rule.query),
  )?.query;

  if (query === undefined) {
    return showing.some(rule => isUnconditional(rule.condition))
      ? []
      : [{ matching, failing, except: showing.map(rule => rule.condition) }];
  }

  const whenMatching = queryCases(showing, [...matching, query], failing);
  const whenFailing = queryCases(
    showing.filter(rule => rule.query !== query),
    matching,
    [...failing, query],
  );
  const without = (queries: ReadonlyArray<string>) => queries.filter(other => other !== query);
  const unsplit = (cases: ReadonlyArray<QueryCase>) =>
    cases.map(each => ({
      ...each,
      matching: without(each.matching),
      failing: without(each.failing),
    }));
  const merged = unsplit(whenMatching);
  return JSON.stringify(merged) === JSON.stringify(unsplit(whenFailing))
    ? merged
    : [...whenMatching, ...whenFailing];
}

/**
 * Works out where each area a rule leaves out must be hidden.
 */
export function toHideRules(
  areas: ReadonlyArray<string>,
  rules: ReadonlyArray<Rule>,
): Array<HideRule> {
  const placed = rules.map(rule => placeAreas(rule.arrangement.cells));
  const hideRules: Array<HideRule> = [];

  rules.forEach((rule, index) => {
    for (const area of areas) {
      // Nothing to hide if the rule places the area, or only applies when it's absent.
      if (placed[index]?.has(area) === true || rule.condition.unless.includes(area)) {
        continue;
      }

      const laterRulesShowingArea = rules.filter(
        (later, laterIndex) =>
          laterIndex > index &&
          placed[laterIndex]?.has(area) === true &&
          !later.condition.unless.includes(area),
      );

      // Each wider breakpoint at which another of them switches on starts a new width range.
      const lowerBounds: Array<string | undefined> = [rule.minWidth];
      for (const later of [...laterRulesShowingArea].sort(
        (a, b) => widthRank(a.minWidth) - widthRank(b.minWidth),
      )) {
        const rank = widthRank(later.minWidth);
        if (rank > widthRank(lowerBounds[lowerBounds.length - 1])) {
          lowerBounds.push(later.minWidth);
        }
      }

      lowerBounds.forEach((from, boundIndex) => {
        const active = laterRulesShowingArea.filter(
          later => widthRank(later.minWidth) <= widthRank(from),
        );
        const until = lowerBounds[boundIndex + 1];
        const required = rule.query === undefined ? [] : [rule.query];
        for (const queryCase of queryCases(active, required, [])) {
          hideRules.push({ area, condition: rule.condition, from, until, ...queryCase });
        }
      });
    }
  });

  return hideRules;
}
