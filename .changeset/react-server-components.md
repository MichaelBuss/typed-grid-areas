---
"@typed-grid-areas/react": minor
---

`createGridComponent` now works in React Server Components, through the same import. The `react-server` export condition picks a build that ships none of the adapter's code to the browser, and renders the same HTML and CSS. In development, a small Client Component runs the slot check in the browser, so a Server Component grid warns as a Client Component grid does.
