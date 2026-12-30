import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import {
  asideGrid,
  describeCssOnce,
  describeDomContract,
  describeOutput,
  outerGrid,
  panelGrid,
  preferenceCardGrid,
  preferenceContentGrid,
} from "@typed-grid-areas/acceptance/conformance";
import { render } from "vitest-browser-angular";
import { createGrid, TgaArea, TgaGrid, TgaSizeContainer } from "./index.ts";

const Outer = createGrid(outerGrid, {
  nest: { content: createGrid(panelGrid), aside: createGrid(asideGrid) },
});

@Component({
  imports: [TgaGrid, TgaArea, TgaSizeContainer],
  template: `
    <div [tgaGrid]="Outer" class="outer">
      <div [tgaArea]="Outer.input" class="input"></div>
      <div [tgaGrid]="Outer.content" class="content">
        <div [tgaArea]="Outer.content.title" class="title"></div>
      </div>
      <div tgaSizeContainer>
        <div [tgaGrid]="Outer.aside" class="aside">
          <div [tgaArea]="Outer.aside.icon" class="icon"></div>
          <div [tgaArea]="Outer.aside.info" class="info"></div>
        </div>
      </div>
    </div>
  `,
})
class Contract {
  protected readonly Outer = Outer;
}

async function mountContract() {
  const { container } = await render(Contract);
  return container.querySelector(".outer")!;
}

describeDomContract(mountContract);
describeOutput(mountContract);

const Card = createGrid(preferenceCardGrid, {
  nest: { content: createGrid(preferenceContentGrid) },
});

@Component({
  imports: [TgaGrid, TgaArea, TgaSizeContainer],
  template: `
    @for (card of cards(); track $index) {
      <div [tgaGrid]="Card">
        <div tgaSizeContainer>
          <div [tgaGrid]="Card.content">
            <div [tgaArea]="Card.content.information">Weekly digest</div>
          </div>
        </div>
      </div>
    }
  `,
})
class Cards {
  protected readonly Card = Card;
  readonly cards = signal<Array<unknown>>([]);
}

// `TestBed.createComponent`, not `render`: a test can mount more than once.
describeCssOnce(async count => {
  const fixture = TestBed.createComponent(Cards);
  fixture.componentInstance.cards.set(Array.from({ length: count }));
  await fixture.whenStable();
  return () => fixture.destroy();
});
