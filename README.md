# Minecraft Render

A browser-based Minecraft skin viewer that renders a loaded Minecraft skin as an interactive 3D character.

The page includes orbit camera controls, a time-controlled sun and sky, a grass floor, character rotation and reset controls.

It also provides editable angle and time readouts and PNG export of the rendered canvas.

An offline CPU physical reference model in `src/physics/` studies direct sunlight, grass diffuse reflection, and indirect lighting.

It also studies green colour spill; the page uses a lightweight real-time approximation of that model.

## Tech stack

- **Vite** for the development server and production build.
- **Three.js** for the 3D scene, lights, Sky, textures, and floor geometry.
- **skinview3d** for the Minecraft skin viewer and camera controls.
- **HTML, CSS, and plain ESM JavaScript** for the page and UI.
- **Node.js built-in test runner**, Prettier, CSpell, lychee, and pnpm for tests and project checks.
- **Node.js** `fs` and `zlib` for the offline physics reference model, with no additional runtime dependencies.

## AI participation

Code, tests, and documentation were developed with AI assistance under developer guidance.

The physical reference model in `src/physics/`, including its documentation and tests, was generated entirely by AI.

The developer remains responsible for reviewing, testing, and maintaining the project.

## Licence

The project source code is licensed under the Apache License 2.0; see [LICENSE](LICENSE).

Third-party assets retain their original licences and attribution, as recorded in [assets/index.toml](assets/index.toml).

Dependency licences are checked with `pnpm check:licenses` and documented in [DEPENDENCIES.md](DEPENDENCIES.md).
