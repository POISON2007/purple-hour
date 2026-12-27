# PURPLE HOUR: Project State (2026-12-27)

## Milestone
Test build 0.3: garden, mansion front, entrance hall, key puzzle, two documents, front doors, save/continue,
pause menu, settings (quality, volume, camera speed), bloom, synthesised sound, lightning, dialogue lines.
Full playthrough passed in headless phone-sized Chrome (teleport used between spots). NOT verified on Android
for this version; user reported good FPS on an earlier build. All art is procedural; body is a placeholder.
Missing: protagonist, animations, combat, enemies, bosses, rest of the mansion, ending, PWA, controller.
Stubs src/scene.ts and src/rain.ts can be deleted.

## Delivery method
GitHub App writes were refused (403). Claude sends update.zip; user uploads it to the repo root;
.github/workflows/unpack.yml (created by user by hand) unpacks and commits it. The zip never contains .github.

## Decisions (proposed, awaiting approval)
- New project: plain TypeScript + Three.js + Vite + Rapier. No React.
- Borrow selectively from mshaheerz/fpp-tpp-shooter-starter (MIT): camera, animator, spine aim, scope, melee. Re-read each file before reuse; keep the MIT notice.
- meadow: ideas only (no license). perspecta, haunted-house: reference only.
- Touch controls are written by us.

## Performance budgets (targets, unmeasured), Balanced preset
- 30 FPS floor; pixel ratio 1.0 to 1.5, adaptive
- <= 150 draw calls, <= 300k visible triangles
- Protagonist <= 40k triangles, 2K textures max; enemies <= 15k
- 1 shadow-casting light, 1024 map; <= 6 active dynamic lights
- Initial download <= 15 MB; whole game <= 60 MB
- Bloom at half resolution; no planar reflections; no SSAO

## Risks
1. No suitable protagonist model verified yet (largest risk).
2. Long skirt deforms badly with auto-rigging: prefer a short or slit skirt.
3. Claude's workspace is not guaranteed to persist: keep the code in a GitHub repo.
4. Claude cannot test on a real Android device; the user must.
5. Scope is large for the Free plan.

## Structure
```
purple-hour/
  index.html  package.json  tsconfig.json  vite.config.ts
  PROJECT_STATE.md  ASSET_MANIFEST.md  CHANGELOG.md  KNOWN_ISSUES.md  README.md
  .github/workflows/deploy.yml
  public/assets/{character,env,enemies,audio}/
  src/main.ts
  src/core/{Game,AssetManager,AudioManager,SaveManager,Quality}.ts
  src/input/{Input,KeyboardMouse,Touch,Gamepad}.ts
  src/player/{Player,Camera,Animator}.ts
  src/world/{Level,Lighting}.ts
  src/physics/Physics.ts
  src/combat/ enemies/ interaction/ ui/ effects/   (added when needed)
```

## Roadmap (one item per session or so)
1a. Scaffold, renderer, loading screen, deploy to Cloudflare Pages
1b. Camera, capsule movement, collision, touch + keyboard -> user tests on phone
2. Protagonist import and animations
3a. Garden and entrance. 3b. Interior, doors
4a. Rifle. 4b. Sword and dodge. 4c. Magic. 4d. Enemies. 4e. Bosses
5. Story, puzzles, UI, save, ending
6. Performance, PWA, controller, QA

## User setup (2026-12-27)
- Android phone only, no PC. No local terminal or desktop software.
- Has a GitHub account. Repo to create: purple-hour (private). Hosting: Cloudflare Pages.
- Protagonist: Route A (licensed existing model); appearance must not be compromised.

## Next exact task
User tests 0.3 on the phone. Then protagonist shortlist for approval, import and animate.
