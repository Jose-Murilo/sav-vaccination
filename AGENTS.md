# SAV

- Continue the existing React, Vite and strict TypeScript application. Use English for code and file names, and Brazilian Portuguese for the interface.
- Keep features in `src/features`, shared UI in `src/shared`, date handling and business rules in `src/domain`, and LocalStorage and Zustand in `src/data`. Prefer simple functions and local state for forms and filters.
- Keep the application client-only. Use fictional data and a demonstrative profile session in LocalStorage. Route guards support the demonstration.
- Keep business rules independently understandable. Use Brasília time. Reread storage inside a Web Locks transaction before validating and writing. The fallback offers best-effort consistency.
- Build for keyboard access. Keep visible focus, associated form labels and readable contrast.
- Validate with `npm run build`, `npm run lint` and manual checks of affected flows. This project does not use an automated test suite or its tooling.
- Preserve the original academic requirements. Document architecture decisions in the README.
- Run the relevant checks before small Conventional Commits in English, on the existing primary branch. Automatic commits and pushes to origin are authorized. Keep dependencies, build output, credentials and personal data out of Git. Preserve third-party work and history. Record remote or permission blockers and continue locally.


## UI/UX e fidelidade ao Figma

- O Figma é a fonte de verdade para a interface.
- Toda implementação visual deve respeitar o protótipo original.
- Não reinterpretar, simplificar ou redesenhar interfaces sem autorização.
- Priorizar fidelidade visual em vez de preferências estéticas próprias.
- Reutilizar componentes compartilhados e design tokens.
- Antes de implementar uma tela, analisar seu protótipo.
- Após implementar, comparar o resultado renderizado com o protótipo.
- Uma tela funcional, mas visualmente divergente do Figma, não deve ser considerada concluída.
- Quando não houver especificação visual suficiente, solicitar esclarecimento em vez de inventar uma solução.
- Prioritize desktop only. Use a 256 px non-shrinking shared sidebar and a flexible content column. Centralize 32 px content padding, 32 px horizontal header padding and 24 px section gaps in the shared layout. Treat Figma as the visual source of truth. Mobile layout work and the original mobile responsiveness requirements are deferred.

## Incremental delivery

- Implement only the screens and changes requested in the current task. Work independently within that scope and wait for the next request before starting other screens.
- Use the relevant desktop Figma frames for visual acceptance and `docs/requirements.md` for business rules. Reuse the current layout and components, preserve working features and keep changes focused.
- Run the build and lint checks, review the affected screens in the browser, and commit and push the finished task. Report any visual comparisons blocked by unavailable Figma evidence.
