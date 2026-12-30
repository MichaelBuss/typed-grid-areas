/**
 * The app the server rendering specs render and the hydration spec hydrates:
 * the conformance suite's PreferenceCards.
 */
import { SERVER_CARDS } from "@typed-grid-areas/acceptance/definitions";
import { preferenceCardGrid, preferenceContentGrid } from "@typed-grid-areas/acceptance/designs";
import { JSX } from "solid-js";
import { gridId } from "typed-grid-areas";
import { createGridComponent } from "../gridComponent.tsx";

/** The grid ids of the app's definitions. */
export const appGridIds = [preferenceCardGrid, preferenceContentGrid].map(gridId);

const Card = createGridComponent(preferenceCardGrid, {
  nest: { content: createGridComponent(preferenceContentGrid) },
});

export function Cards(props: { count: number }): JSX.Element {
  return Array.from({ length: props.count }, () => (
    <Card>
      <Card.content>
        <Card.content.information>Weekly digest</Card.content.information>
      </Card.content>
    </Card>
  ));
}

export function App(): JSX.Element {
  return (
    <main>
      <Cards count={SERVER_CARDS} />
    </main>
  );
}

/** The whole document, as an app rendering its own `<html>` does. */
export function Document(): JSX.Element {
  return (
    <html lang="en">
      <head>
        <title>Grids</title>
      </head>
      <body>
        <App />
      </body>
    </html>
  );
}
