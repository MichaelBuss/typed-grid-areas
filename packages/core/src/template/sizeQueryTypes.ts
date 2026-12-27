/**
 * Type-level checks of size query text, mirroring the structural checks of
 * `sizeQueryProblem`: `(feature: value)` terms joined by `and` or `or`, with
 * the features a size container has. Values aren't checked, and neither is a
 * query that isn't a literal.
 */
import { SizeFeature } from "../types.ts";
import { DropFirst, Increment, Occurrences, Replace } from "./templateTypes.ts";

type Trim<S extends string> = S extends ` ${infer Rest}`
  ? Trim<Rest>
  : S extends `${infer Rest} `
    ? Trim<Rest>
    : S;

/**
 * Splits what follows an opening parenthesis at the one that closes it, into
 * `[inside, after]`, or `never` when nothing does.
 */
type CloseGroup<
  S extends string,
  Depth extends Array<0> = [0],
  Inside extends string = "",
> = S extends `${infer Before})${infer After}`
  ? DropFirst<[...Depth, ...Occurrences<Before, "(">], [0]> extends infer Next extends Array<0>
    ? Next extends []
      ? [`${Inside}${Before}`, After]
      : CloseGroup<After, Next, `${Inside}${Before})`>
    : never
  : never;

/** What's wrong with one term, the text inside its parentheses. */
type TermProblem<Term extends string> = Term extends `(${string}`
  ? QueryProblem<Term>
  : Term extends `${infer Feature}:${infer Value}`
    ? Lowercase<Trim<Feature>> extends SizeFeature
      ? Trim<Value> extends ""
        ? `Expected "(feature: value)", got "(${Term})"`
        : never
      : `Unknown feature "${Trim<Feature>}"`
    : `Expected "(feature: value)", got "(${Term})"`;

/** What follows a term: nothing, or `and`/`or` and more terms, never mixed. */
type RestProblem<Rest extends string, Joiner extends string> = Rest extends ""
  ? never
  : Rest extends `)${string}`
    ? "Unbalanced parentheses"
    : Rest extends `${infer Word} ${infer More}`
      ? Lowercase<Word> extends "and" | "or"
        ? Lowercase<Word> extends Joiner
          ? QueryProblem<Trim<More>, Lowercase<Word>>
          : `Don't mix "and" and "or" without parentheses`
        : `Join terms with "and" or "or"`
      : `Join terms with "and" or "or"`;

type QueryProblem<
  Query extends string,
  Joiner extends string = "and" | "or",
> = Query extends `(${infer Opened}`
  ? [CloseGroup<Opened>] extends [never]
    ? "Unbalanced parentheses"
    : CloseGroup<Opened> extends [infer Inside extends string, infer After extends string]
      ? [TermProblem<Trim<Inside>>] extends [never]
        ? RestProblem<Trim<After>, Joiner>
        : TermProblem<Trim<Inside>>
      : never
  : `Expected a "(feature: value)" term in parentheses`;

type Normalize<S extends string> = Trim<
  Replace<Replace<Replace<S, "\n", " ">, "\t", " ">, "\r", " ">
>;

type QueryCheck<Query> = Query extends string
  ? {} extends Record<Query, 1>
    ? unknown
    : [QueryProblem<Normalize<Query>>] extends [infer Problem]
      ? [Problem] extends [never]
        ? unknown
        : { _sizeQueryError: Problem }
      : unknown
  : unknown;

/** The check the definition's size queries must also pass, query by query. */
export type SizeQueriesCheck<TQueries> = { [K in keyof TQueries]: QueryCheck<TQueries[K]> };
