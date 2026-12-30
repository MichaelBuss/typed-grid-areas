/** @jsxImportSource octane */
/**
 * The conformance suite's PreferenceCards, rendered in the browser, on the
 * server, and for the hydration spec by both (via the `renderOnServer`
 * browser command).
 */
import { SERVER_CARDS } from "@typed-grid-areas/acceptance/definitions";
import { preferenceCardGrid, preferenceContentGrid } from "@typed-grid-areas/acceptance/designs";
import { createGridComponent } from "../gridComponent";

const Card = createGridComponent(preferenceCardGrid, {
  nest: { content: createGridComponent(preferenceContentGrid) },
});

export function Cards({ count }: { count: number }) {
  return (
    <main>
      {Array.from({ length: count }, (_, index) => (
        <Card key={index}>
          <Card.content>
            <Card.content.information>Weekly digest</Card.content.information>
          </Card.content>
        </Card>
      ))}
    </main>
  );
}

export function Hydrated() {
  return <Cards count={SERVER_CARDS} />;
}
