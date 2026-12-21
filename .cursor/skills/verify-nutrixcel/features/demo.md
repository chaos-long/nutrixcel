# Privacy demo

The English demo shows how a local check can produce a shopping preview while exposing only grocery fields.

## Sub-features

- `demo-check` runs the local sample check.
- `demo-allergy` toggles the egg allergy input.
- `demo-shopping` previews the resulting shopping list.
- `demo-inspect` inspects data fields and resets the demo.

## How to get to it (user POV)

- Open `/demo` or choose the English demo link in navigation.

## Driving it with Playwright

Preconditions:

- Open `/demo` in a fresh browser context.
- Use the built-in sample; no account or personal data is needed.

- **Run check.** Choose `Run local check`. The status reports `2 of 8`.
- **Toggle allergy.** Check `Include an egg allergy`. The status reports `3 of 8`.
- **Preview shopping.** Choose `Preview shopping list`. The `Shopping preview` list contains six items.
- **Inspect and reset.** Choose `Inspect data fields`, then `Back`, uncheck the allergy, preview again, and choose `Reset demo`. The allergy checkbox is unchecked.

## Gotchas

- The demo uses English accessible names and synthetic sample data. The original recipe has a responsive ingredient table.
- `e2e/demo.spec.ts` covers `English demo isolates the sample and projects only grocery fields at ${width}px` and route rendering in `seven routes fit ${width}×${height} with no client errors`.
