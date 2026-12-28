# Physical reference model

This document describes the offline reference model in `src/physics/` for the simplified sun, grass, and character lighting scene. It is
deliberately CPU-based and not connected to the real-time Three.js renderer.

## Scope

The scene is reduced to:

- a distant directional sun;
- an infinite horizontal grass plane with Lambertian diffuse reflection;
- the character approximated by boxes standing on the grass.

The model ignores sky scattering, specular reflection, grass blade geometry, spectral wavelengths beyond RGB, atmosphere, and humidity. It
also ignores real-time performance. Sky ambient lighting is intentionally not part of this first reference pass. The goal is to isolate
direct sun lighting and diffuse grass bounce.

## Units and definitions

- **Radiance** $L$: $\mathrm{W}/(\mathrm{m}^2\,\mathrm{sr})$.
- **Irradiance** $E$: $\mathrm{W}/\mathrm{m}^2$.
- **Albedo** $\rho$: dimensionless linear RGB.
- **BRDF** $f_r$: $\mathrm{sr}^{-1}$.
- Character scale: $32$ model units are treated as $1.8\,\mathrm{m}$, so one model unit is $0.05625\,\mathrm{m}$.
- Reference clear-sky normal sun irradiance: $1000\,\mathrm{W}/\mathrm{m}^2$.
- Sun direction for a tick: $(\cos\theta, \sin\theta, 0)$, where $\theta = (\mathrm{tick}/24000)\cdot 2\pi$.
- Sun irradiance is full at and above the horizon, then fades through the same twilight band as the viewer's sky and becomes zero about 2.3
  degrees below the horizon. A horizontal surface receives zero direct irradiance below the horizon because of the cosine factor.

## Quantities

### Irradiance and radiance

For a surface with normal $\mathbf{n}$ receiving a directional sun with unit direction $\mathbf{l}$:

$$
E_{\mathrm{direct}} = E_{\mathrm{sun}}\max(0, \mathbf{n}\cdot\mathbf{l})
$$

For a Lambertian surface:

$$
f_r = \frac{\rho}{\pi}
$$

$$
L_o = \frac{\rho}{\pi}E
$$

The full rendering equation is:

$$
\begin{aligned}
L_o(x, \omega_o) &= L_e(x, \omega_o) \\
&\quad + \int_{\Omega} f_r(x, \omega_i, \omega_o) L_i(x, \omega_i) (\mathbf{n}\cdot\omega_i)\,\mathrm{d}\omega_i
\end{aligned}
$$

The reference model has $L_e = 0$. Direct sun light is evaluated analytically; indirect light is evaluated by Monte Carlo path tracing.

### Albedo

Grass albedo is measured from the bundled grass texture rather than copied from the display material colour. Every texel is converted from
sRGB to linear RGB and averaged with alpha weighting.

Measured linear RGB albedo for the bundled grass asset:

| Asset                  |        R |        G |        B |
| ---------------------- | -------: | -------: | -------: |
| `assets/grass_top.png` | 0.039322 | 0.799257 | 0.017535 |

The character skin is loaded by the viewer at runtime, so no skin image is bundled. The reference report uses a fixed neutral linear RGB
skin albedo of `(0.5, 0.5, 0.5)`; the model accepts any skin albedo as an input.

The grass texture is physically very saturated: green reflectance is about $0.80$, while red and blue are below $0.04$. This is much greener
than ordinary grass and is the main reason the reference model produces strong green colour spill. The viewer's `FLOOR_COLOR = 0x555555` in
`src/scene/floor.js` is a display tint, not a measured physical albedo. It is not used by the reference model.

### Diffuse reflection and indirect lighting

For Lambertian surfaces, the outgoing radiance from irradiance is:

$$
L_o = \frac{\rho}{\pi}E
$$

Grass receives direct sun irradiance on its horizontal normal and reflects:

$$
E_{\mathrm{grass}} = E_{\mathrm{sun}}\max(0, \sin\varphi)
$$

$$
L_{\mathrm{grass}} = \frac{\rho_{\mathrm{grass}}}{\pi}E_{\mathrm{grass}}
$$

For an unoccluded vertical surface above the infinite grass plane, only half of the cosine-weighted hemisphere sees the ground. The analytic
indirect irradiance is:

$$
E_{\mathrm{indirect}} = \frac{\pi}{2}L_{\mathrm{grass}}
$$

$$
L_{\mathrm{indirect}} = \frac{\rho_{\mathrm{face}}}{\pi}E_{\mathrm{indirect}} = \frac{\rho_{\mathrm{face}}}{2}L_{\mathrm{grass}}
$$

This analytic result is used as a validation baseline for the Monte Carlo solver.

## Monte Carlo reference solver

`src/physics/reference.js` implements a diffuse path tracer:

1. Shoot cosine-weighted hemisphere rays from each character probe.
2.

Intersect with the character boxes and the infinite grass plane. 3. At every hit, evaluate visible direct sun lighting. 4. Continue tracing
diffuse bounces with the surface albedo as the path weight. 5. Average many paths with a deterministic random generator.

The default report uses `4096` samples per probe and up to `3` indirect bounce steps. The run is deterministic for a fixed seed but still
noisy; tests use a separate higher sample count for the analytic comparison.

The character is represented by boxes matching the viewer proportions:

- head: $8 \times 8 \times 8$;
- torso: $8 \times 12 \times 4$;
- arms: two $4 \times 12 \times 4$ boxes;
- legs: two $4 \times 12 \times 4$ boxes.

The character faces $+x$; the reference probes are `front`, `back`, `side`, and `leg-back`.

## Reference results

Run:

```bash
pnpm physics:report
```

Example values from a `4096`-sample run:

| Time  | Grass direct E (W/m²) | Grass radiance RGB    | Back indirect E RGB   | Leg-back indirect E RGB |
| ----- | --------------------: | --------------------- | --------------------- | ----------------------- |
| 09:00 |                707.11 | (8.85, 179.90, 3.95)  | (11.79, 241.79, 5.26) | (8.08, 168.80, 3.60)    |
| 12:00 |               1000.00 | (12.52, 254.41, 5.58) | (20.13, 412.69, 8.98) | (19.05, 395.97, 8.49)   |

At noon the vertical character faces receive no direct sun because the sun is overhead. The grass still supplies strong indirect irradiance
on the back, sides, and legs. The green channel dominates the red and blue channels by more than an order of magnitude, which is the
physical green spill. At night the reference model has no sun and no sky ambient source, so all values are zero.

## Validation and tests

`tests/physics.test.js` checks:

- sRGB-to-linear conversion;
- measured grass albedo;
- Lambertian BRDF and energy conservation;
- direct irradiance cosine law;
- analytic vertical grass bounce;
- cosine-weighted sampling distribution;
- Monte Carlo agreement with the analytic grass plane result;
- night and sunset boundary conditions;
- positive green spill on the character back and legs.
