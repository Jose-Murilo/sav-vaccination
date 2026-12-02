# SAV

- Continue the existing React, Vite and strict TypeScript application. Use English for code and file names, and Brazilian Portuguese for the interface.
- Keep features in `src/features`, shared UI in `src/shared`, date handling and business rules in `src/domain`, and LocalStorage and Zustand in `src/data`. Prefer simple functions and local state for forms and filters.
- Keep the application client-only. Use fictional data and a demonstrative profile session in LocalStorage. Route guards support the demonstration.
- Keep business rules independently understandable. Use Brasília time. Reread storage inside a Web Locks transaction before validating and writing. The fallback offers best-effort consistency.
- Build for mobile and keyboard access. Keep visible focus, associated form labels, readable contrast and responsive data displays.
- Validate with `npm run build`, `npm run lint` and manual checks of affected flows. This project does not use an automated test suite or its tooling.
- Preserve the original academic requirements. Document architecture decisions in the README.
- Run the relevant checks before small Conventional Commits in English, on the existing primary branch. Automatic commits and pushes to origin are authorized. Keep dependencies, build output, credentials and personal data out of Git. Preserve third-party work and history. Record remote or permission blockers and continue locally.
