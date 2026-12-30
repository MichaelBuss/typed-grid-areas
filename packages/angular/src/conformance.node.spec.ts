import { Component } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideServerRendering, renderApplication } from "@angular/platform-server";
import { checkedGrid, describeServerRendering } from "@typed-grid-areas/acceptance/conformance";
import { createGrid, TgaGrid } from "./index.ts";
import { bootstrap, PAGE } from "./test-utils/serverApp.ts";

const Checked = createGrid(checkedGrid);

@Component({
  selector: "app-root",
  imports: [TgaGrid],
  template: `<div [tgaGrid]="Checked"><span>stray</span></div>`,
})
class Miswired {
  protected readonly Checked = Checked;
}

describeServerRendering({
  render: () =>
    renderApplication(context => bootstrap(context, [provideServerRendering()]), {
      document: PAGE,
      url: "/",
    }),
  renderMiswired: () =>
    renderApplication(
      context => bootstrapApplication(Miswired, { providers: [provideServerRendering()] }, context),
      { document: PAGE, url: "/" },
    ),
});
