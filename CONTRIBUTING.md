# Contributing

## Source layout

Put browser JavaScript under `src/` in the directory that matches its responsibility. Keep `src/main.js` as the page entry point.

```text
src/
  main.js     Page entry point and module wiring
  controls/   Bindings between page controls and the viewer or scene state
  scene/      Three.js scene objects and their visual setup
  skin/       Skin loading, requests, and the skin dialog
  state/      Shared sun state, time constants, and other cross-module state
  ui/         General-purpose dialogs
  viewer/     Viewer rendering and canvas export
  physics/    Offline CPU reference model
  styles/     Stylesheets
```

Keep shared state in `state/` when both the scene code and the offline physics model need it. Do not put new JavaScript files directly in
the `src/` root unless they are the entry point.
