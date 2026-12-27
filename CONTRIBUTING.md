# Contributing

Please start with an issue for changes to survey conventions, file formats or persisted state. Describe the problem and share anonymised reproduction steps. Never upload field data without permission.

1. Fork the repository and work on a branch.
2. Run the setup in the README and reproduce the problem. Put pure calculations in `src/level.ts` or `src/geometry.ts` and keep raw text separate from computed values.
3. Include a hand-checked reference example, precision expectations and invalid-input tests for calculation changes. Document sign conventions, units, assumptions and independent verification needs.
4. Run `pnpm format`, `pnpm test`, `pnpm build` and `pnpm test:ui`. Check a narrow viewport, keyboard access and offline reload.
5. Send a focused pull request explaining the change and test evidence. Include screenshots for visible changes with fictional observations. Contributions use the MIT license.
