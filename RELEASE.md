# Solar Run | Twelve-phase build

Serve the folder with `python3 -m http.server 8080` and open http://localhost:8080. Three.js 0.188.0 and official addons load from jsDelivr. Canvas covers startup and unavailable WebGL2. The HUD stays separate from post-processing.

## Changes by phase

1. Added rolling frame percentiles, draw calls, memory estimates and optional automatic quality. The simulation still steps at 120 Hz.
2. Added procedural HDR lighting, material maps, moving daylight, night pools, wet pavement, grading and exposure transitions.
3. Added velocity blur, temporal history, selective bloom, top-tier SSAO and cinematic focus during the intro and replay.
4. Added screen-space reflections. Off-screen objects are missing. Optional WebGPU ray tracing and tier 10 are omitted.
5. Added varied instanced scenery, distance detail levels, atmospheric haze, water normals and a bounded 192-pair skid buffer. Oldest marks recycle when full.
6. Built original car geometry in code with rotating wheels, brakes, cabin and visual suspension. The high desktop shell has 84,828 triangles from tier 7. The reduced shell has 4,836.
7. Added chase damping, speed-dependent FOV, cockpit view, skippable intro and finish replay isolated from race results.
8. Added tier-limited particles, exhaust effects, speed lines and optional flashes.
9. Layered synthesized engines, rivals with Doppler, wind, tires, echo and original music with volume controls.
10. Changed rival lines, aggression and mistakes deliberately. Results against AI may differ from V3. Contact freeze is visual. Added start lights and finish feedback.
11. Auto quality reduces resolution to 85% before dropping a tier after sustained overload. Recovery is slower. Mobile maps are capped at 1024.
12. Added camera and effects controls, HUD sizing, input remapping and gamepad support. String extraction is partial. Some static English labels remain.

## Chrome sample

640 × 360 viewport, software WebGL2, manual selection. Counts are single samples and vary with visibility. MP estimates approximate raster work, including three 1024² shadow operations where enabled. They do not measure GPU time, texture taps, overdraw or shader complexity.

|Tier|Render size|Calls|Passes|AA|Added cost or feature|Particles|Approx MP|
|---|---|---|---|---|---|---|---|
|0|272×153|32|3|None|Base|32|0.12|
|1|306×172|32|3|None|Resolution|56|0.16|
|2|340×191|32|3|None|Resolution|80|0.19|
|3|385×217|33|4|FXAA|Edge filtering|110|0.33|
|4|419×236|56|7|FXAA|VSM shadows|160|3.54|
|5|453×255|84|8|FXAA|SSR|230|3.72|
|6|487×274|111|9|FXAA|Bloom|320|3.85|
|7|521×293|111|9|FXAA|Desktop detailed shell|480|3.95|
|8|566×319|114|9|TAA|Desktop HDR history|840|4.09|
|9|640×360|114|9|TAA|SSAO in composite|1536|4.36|

Mobile caps particles at 400 and uses FXAA on high settings. Inspect `window.solarStats` during play. Expect webgl2 on the 3D path, positive draw counts, finite rolling FPS after warmup and ordered p50 ≤ p95 ≤ p99 frame intervals. Aim for 16.7 ms at 60 Hz. Memory estimates should stabilize after warmup. GPU timing depends on timer-query support.

## Evidence and reproduction

Run Node 22+ with `node systems-test.cjs`. The original `node smoke.cjs` and `node compare.cjs` use @napi-rs/canvas for fallback tests. Run `node browser-test.cjs` with google-chrome on PATH and the server running on port 8080. Test tools are separate from the game.

Local systems and fallback scripts exited successfully. Headless Chromium 133 with SwiftShader used sandbox-specific launch flags. Both tracks finished via accelerated simulation, with boost and a daytime contact. Replay state, best saving, graphics tiers, resize, context recovery and touch emulation were exercised. No GL errors were reported at sampled checks. A numerical sweep across both tracks sampled 281,970 road rows and checked nearby shadow bounds at 0, 15, 45, 68 and 91 m/s. Maximum tested lateral extent was 17.002 m within 26 m. This does not assess visual quality.

## Manual acceptance checklist

- Check startup and garage with normal, slow and blocked CDN loading. Try each car.
- Drive both tracks in real time. Skip and watch intros, use nitro, hit a rival, pause and resume, check replay and finish, then reload to confirm best times.
- Use the graphics button and keys 0–9. Record frame percentiles per tier after warmup. Check road alignment, shadow shimmer, light leaks, bloom isolation, AO halos, SSR edges and temporal trails. Toggle auto quality and observe sustained load and recovery.
- Resize while racing. Rotate a phone both ways. Check touch, remapping, a physical gamepad, cockpit, HUD scale, reduced effects and audio balance.
- In Chrome DevTools during a race run `const loss=world.getContext('webgl2').getExtension('WEBGL_lose_context'); loss?.loseContext()`. Confirm pause. Run `loss?.restoreContext()`, resume, and repeat while monitoring memory.
- On physical Android and desktop hardware repeat races for 30 minutes. Record device, FPS, GPU time, memory trend, battery drain and thermal changes. These results, visual artifacts and listening quality remain unknown. Software rendering cannot certify 60 FPS.

Next work is physical device profiling and visual review. Tune budgets from measurements and complete English string extraction.
