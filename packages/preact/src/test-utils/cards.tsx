/** The PreferenceCards the conformance suite renders, on the server and in the browser. */
import { preferenceCardGrid, preferenceContentGrid } from "@typed-grid-areas/acceptance/designs";
import { createGridComponent } from "../index.ts";

const Card = createGridComponent(preferenceCardGrid, {
  nest: { content: createGridComponent(preferenceContentGrid) },
});

export function Cards({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <Card key={index}>
          <Card.content>
            <Card.content.information>Weekly digest</Card.content.information>
          </Card.content>
        </Card>
      ))}
    </>
  );
}
