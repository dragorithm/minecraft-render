# FPSReducer Performance

## Summary

This document measures the difference between FPSReducer enabled (the default) and disabled using the reproducible benchmark in
[`scripts/fps-reducer-benchmark.js`](../scripts/fps-reducer-benchmark.js).

In the reference run on one machine with software WebGL:

- **Idle:** FPSReducer enabled produced `0.0` rendered frames per second compared with `2.8` with it disabled, a `100.0%` reduction.
  Main-thread work fell from `15.9` to `0.4` ms/s (`97.5%` less), and Linux idle-wakeup activity fell from `33.7` to `4.6` events/s (`86.3%`
  less).
- **Sparse state changes:** no meaningful reduction was measurable because the software renderer limited both modes to about `2.5` frames/s.
  This environment cannot demonstrate the display-rate-bound case.
- **Continuous state changes:** no meaningful reduction was measurable because both modes are already limited by rendering throughput.

The idle result is the direct purpose of FPSReducer: when nothing changes, it performs no rendering and almost no wakeups. The sparse-change
behaviour on a hardware GPU must be measured separately; this document does not claim an unmeasured number for it.

## How FPSReducer Works

FPSReducer is implemented by `RenderScheduler` in [`src/viewer/render-scheduler.js`](../src/viewer/render-scheduler.js).

- **Enabled:** `viewer.renderPaused = true` stops skinview3d's continuous `requestAnimationFrame` render loop. Camera, rotation, sunlight,
  redstone-lamp, role-visibility, skin, resize and texture-load changes call `requestRender()`. Multiple requests in one task are coalesced
  into one animation frame that calls `viewer.render()`. When no state changes, there is no pending frame.
- **Disabled:** `viewer.renderPaused = false` restores skinview3d's normal continuous loop. `requestRender()` becomes a no-op because the
  continuous loop already redraws on every frame.

During continuous interaction both modes can render at most once per animation frame, so the expected benefit is concentrated in idle
periods and periods with sparse changes.

## Test Environment

Reference run recorded on 2026-12-28 with the benchmark's default settings:

| Item                         | Value                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------- |
| CPU                          | 11th Gen Intel(R) Core(TM) i5-1135G7 @ 2.40GHz (8 logical CPUs)                 |
| Operating system             | Linux 7.3.9-1-cachyos x64                                                       |
| Node.js                      | v26.15.0                                                                        |
| Browser                      | Chromium 159 (CDP product string `Chrome/159.0.8154.58`)                        |
| WebGL renderer               | ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver) |
| Browser mode                 | headless Chromium with SwiftShader                                              |
| Viewport                     | 1280 x 720                                                                      |
| Device pixel ratio           | 1                                                                               |
| Loaded scene                 | Generated 64 x 64 skin plus the default grass floor and redstone lamps          |
| Duration per trial           | 6000 ms                                                                         |
| Sparse-change interval       | 100 ms                                                                          |
| Trials per scenario and mode | 3, alternating mode order                                                       |
| Idle-wakeup measurement      | Linux context switches for all renderer processes plus the GPU process          |

The benchmark uses a generated opaque 64 x 64 PNG as the skin so the measured scene includes the player model. No remote skin server is
used.

## Test Scenarios

Each scenario is run once with FPSReducer enabled and once with it disabled. The mode is switched by programmatically clicking the real
`FPSReducer` button in the Control panel, so the measurement uses the same UI path as a user.

- **Idle:** no input for 6 seconds after the page settles. This isolates the cost of the continuous render loop.
- **Sparse state changes:** the character rotation slider value changes every 100 ms (about 10 changes/s) for 6 seconds. This models a user
  making slow, occasional adjustments.
- **Continuous state changes:** the character rotation changes on every animation frame for 6 seconds. This models a continuous drag.

Before each scenario there is a 500 ms settle period. A 1 second idle warmup runs for both modes before measurements. Each measured window
includes a 50 ms tail so that a pending on-demand frame can finish.

## Metrics and Calculations

- **Rendered frames/s:** animation-frame callbacks during which at least one WebGL draw call occurred, divided by the measured window
  duration. The probe wraps `requestAnimationFrame` and WebGL draw methods before the application loads.
- **Draw calls/s:** total wrapped WebGL draw calls (`drawArrays`, `drawElements`, instanced variants, `drawRangeElements`) divided by the
  measured window duration.
- **Main-thread ms/s:** change in Chromium's cumulative `TaskDuration` metric during the measured window, converted to milliseconds and
  divided by the window duration.
- **Script ms/s:** the same calculation using `ScriptDuration`.
- **Idle wakeups/s:** on Linux, the change in the sum of `voluntary_ctxt_switches` and `nonvoluntary_ctxt_switches` from
  `/proc/<pid>/status`, summed over all Chromium renderer processes and the GPU process, divided by the window duration. This is an
  automated proxy for wakeup activity, not the exact number shown by Chromium's Task Manager.
- **Reduction:** `(disabled - enabled) / disabled * 100%`. Positive values mean FPSReducer enabled did less work. Small negative values in
  the measured results are run-to-run noise.

The script reports median values across trials. It also prints every raw trial as JSON.

## Reproducing the Benchmark

Prerequisites:

- Node.js with global `fetch` and `WebSocket` support (Node 22 or newer; the reference run used Node v26.15.0).
- A Chromium executable at `/usr/sbin/chromium`. Override the executable with `FPS_BENCH_CHROMIUM` if it is installed elsewhere.
- Dependencies installed with `pnpm install`.

Run the default benchmark:

```sh
pnpm benchmark:fps-reducer
```

The script builds the production page, starts Vite preview on a local port, launches Chromium with a temporary profile, loads the generated
skin, drives all scenarios through the page, and prints Markdown tables plus raw JSON. It removes the temporary profile and skin file when
it exits.

Configuration environment variables:

| Variable                | Default              | Effect                                          |
| ----------------------- | -------------------- | ----------------------------------------------- |
| `FPS_BENCH_CHROMIUM`    | `/usr/sbin/chromium` | Chromium executable path                        |
| `FPS_BENCH_DURATION_MS` | `6000`               | Duration of each scenario window                |
| `FPS_BENCH_INTERVAL_MS` | `100`                | Interval between changes in the sparse scenario |
| `FPS_BENCH_TRIALS`      | `3`                  | Number of trials per scenario and mode          |

The benchmark is intentionally limited to the Linux, headless Chromium, SwiftShader configuration that is implemented and verified in this
repository. Headed, hardware-GPU and other operating-system paths are not included; the community can add and validate them when needed.

### Task Manager Idle Wake Ups Check

Chromium's Task Manager exposes the native **Idle Wake Ups** column. The standard Chrome DevTools Protocol (CDP) does not expose this value,
so the automated benchmark uses the Linux context-switch proxy described above. To check the native column manually:

1. Start the page with `pnpm dev` and open the printed local URL in Chromium.
2. Press Shift+Esc to open Chromium's Task Manager.
3. Right-click a column header and enable **Idle Wake Ups**.
4. Find the process for the page's renderer and the GPU process.
5. With FPSReducer enabled and the page idle, the values should settle toward zero. Disable FPSReducer (the page then renders continuously)
   and the values should rise.
6. Repeat the comparison with the same page position and window size.

The native Task Manager shows per-process values and uses Chromium's own wakeup definition, so its numbers are not expected to equal the
aggregated Linux context-switch figures in this document. The reference environment could not open or automate the native Task Manager UI,
so no copied Task Manager values are recorded here; the benchmark numbers are the automated proxy.

## Results

Results from the reference environment above. Values are medians of three trials.

### Idle

| Metric            | FPSReducer enabled | FPSReducer disabled | Reduction |
| ----------------- | -----------------: | ------------------: | --------: |
| Rendered frames/s |                0.0 |                 2.8 |    100.0% |
| Draw calls/s      |                0.0 |                84.3 |    100.0% |
| Main-thread ms/s  |                0.4 |                15.9 |     97.5% |
| Script ms/s       |                0.0 |                 9.1 |    100.0% |
| Idle wakeups/s    |                4.6 |                33.7 |     86.3% |

With FPSReducer enabled, the idle window produced no rendered frames and no WebGL draw calls.

### Sparse State Changes

| Metric            | FPSReducer enabled | FPSReducer disabled | Reduction |
| ----------------- | -----------------: | ------------------: | --------: |
| Rendered frames/s |                2.5 |                 2.5 |     -0.0% |
| Draw calls/s      |               74.4 |                74.3 |     -0.0% |
| Main-thread ms/s  |               26.0 |                28.7 |      9.2% |
| Script ms/s       |               12.2 |                12.4 |      1.3% |
| Idle wakeups/s    |               64.1 |                63.1 |     -1.6% |

The software renderer could only complete about 2.5 frames per second, so both modes were limited by rendering throughput rather than by the
10 changes/s input rate. The small differences are within run-to-run variation.

### Continuous State Changes

| Metric            | FPSReducer enabled | FPSReducer disabled | Reduction |
| ----------------- | -----------------: | ------------------: | --------: |
| Rendered frames/s |                2.5 |                 2.7 |      7.7% |
| Draw calls/s      |               74.0 |                80.2 |      7.7% |
| Main-thread ms/s  |               22.6 |                21.3 |     -6.1% |
| Script ms/s       |                9.2 |                 9.6 |      3.6% |
| Idle wakeups/s    |               46.6 |                45.6 |     -2.0% |

Both modes rendered on nearly every available animation frame. Differences here are small and noisy; no meaningful reduction was measured.
The `7.7%` figure came from the disabled mode completing slightly more frames in the same time due to run-to-run variation, not from a
designed difference.

### Idle Wake Ups

The automated idle-wakeup proxy for the reference idle scenario:

| Process group                     | FPSReducer enabled | FPSReducer disabled | Reduction |
| --------------------------------- | -----------------: | ------------------: | --------: |
| Chromium renderer processes (all) |                2.8 |                19.8 |     85.9% |
| GPU process                       |                2.3 |                13.9 |     83.5% |
| Combined                          |                4.6 |                33.7 |     86.3% |

The enabled run still has a small number of wakeups from Chromium's own background activity, but far fewer than the disabled run, which
wakes up several times per second to draw frames.

### Summary Comparison

Rendering and main-thread work:

| Scenario           | Frames/s enabled | Frames/s disabled | Frame reduction | Main-thread ms/s enabled | Main-thread ms/s disabled | CPU reduction |
| ------------------ | ---------------: | ----------------: | --------------: | -----------------------: | ------------------------: | ------------: |
| Idle               |              0.0 |               2.8 |          100.0% |                      0.4 |                      15.9 |         97.5% |
| Sparse changes     |              2.5 |               2.5 |           -0.0% |                     26.0 |                      28.7 |          9.2% |
| Continuous changes |              2.5 |               2.7 |            7.7% |                     22.6 |                      21.3 |         -6.1% |

Idle wakeups:

| Scenario           | Idle wakeups/s enabled | Idle wakeups/s disabled | Wakeup reduction |
| ------------------ | ---------------------: | ----------------------: | ---------------: |
| Idle               |                    4.6 |                    33.7 |            86.3% |
| Sparse changes     |                   64.1 |                    63.1 |            -1.6% |
| Continuous changes |                   46.6 |                    45.6 |            -2.0% |

## Interpretation

- **Idle is where FPSReducer matters.** With nothing changing, the disabled mode keeps drawing the whole scene and waking renderer and GPU
  processes. The enabled mode does neither. In the reference run this removed all rendered frames and draw calls, almost all main-thread
  task time, and most idle wakeup activity.
- **The idle percentage is more portable than the idle absolute rate.** A hardware-accelerated desktop normally draws at the display refresh
  rate, for example 60 frames/s, rather than the `2.8` frames/s that SwiftShader managed here. The enabled mode should still produce zero
  frames while idle, so the frame reduction percentage is expected to remain near 100%, while the saved absolute work grows with the
  disabled frame rate. Verify the absolute numbers on the target hardware.
- **Sparse changes should follow the change rate on a fast renderer.** On a display-rate-bound machine, the disabled mode is expected to
  keep drawing at the refresh rate, while the enabled mode redraws only when the next change requests a frame (about 10/s with the 100 ms
  test interval). This run could not demonstrate that because both modes were capped by the software renderer at about 2.5 frames/s.
- **Continuous changes are not the target case.** Both modes already render at most once per animation frame, so the expected difference is
  small or zero. FPSReducer does not claim to improve sustained-rendering throughput.
- **Reducing frame production reduces downstream work.** Fewer rendered frames also mean fewer WebGL draw calls, fewer browser wakeups and
  less opportunity for the GPU to consume power. This benchmark measures the browser-side indicators; it does not directly measure
  electrical power or GPU utilization.

## Limitations

- The reference run used headless Chromium with SwiftShader software WebGL. Absolute frame rates and timings are much slower than a hardware
  GPU, and the sparse-change and continuous-change scenarios were rendering-throughput-bound rather than display-refresh-bound. The results
  are a reference point, not a universal prediction for other machines.
- Headless rendering does not reproduce the compositor, vsync and power-management behaviour of a normal interactive browser session. The
  benchmark only implements the tested headless SwiftShader path; headed and hardware-GPU measurements are not included.
- The automated idle-wakeup column is a Linux context-switch proxy summed across all Chromium renderer processes and the GPU process, not
  Chromium Task Manager's per-process **Idle Wake Ups** value. The benchmark currently supports Linux only.
- The benchmark measures main-thread browser tasks, script time, WebGL draw calls and process wakeup activity. It does not directly measure
  GPU utilization, total system power, thermal behaviour or user-perceived input latency.
- The measurements are from one machine on one date with three trials per point. Individual trials can contain outliers, especially in the
  disabled idle scenario; medians are reported and the raw JSON retains all trials.
- The benchmark intentionally runs outside `pnpm test` because browser availability, GPU drivers and system load make the absolute numbers
  unsuitable as a pass/fail CI check.
