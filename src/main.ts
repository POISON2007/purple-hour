import * as THREE from 'three';
import { createLevel } from './world/Level';
import { createRain } from './world/Rain';
import { createInput } from './input/Input';
import { createPhysics } from './physics/Physics';
import { createPlaceholder } from './player/Player';
import { createGraphics, type Quality } from './effects/Post';
import { createAudio } from './core/Audio';
import { nearest, type Target } from './interaction/Interaction';
import { createUI } from './ui/UI';

const SAVE = 'purple-hour-save-v1';
interface Save { note: boolean; key: boolean; open: boolean; ledger: boolean }
const fresh = (): Save => ({ note: false, key: false, open: false, ledger: false });

function loadSave(): Save | null {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE) ?? 'null');
    return s && typeof s === 'object' ? { ...fresh(), ...s } : null;
  } catch {
    return null;
  }
}

const ui = createUI();
const { $ } = ui;

function fail(err: unknown) {
  console.error(err);
  $('loading').hidden = false;
  $('loading').textContent = 'The game could not start. Try reloading, or update Chrome.';
}

async function boot() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  document.body.prepend(renderer.domElement);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 140);

  const level = createLevel();
  const { scene } = level;
  const rain = createRain();
  scene.add(rain.lines);
  const gfx = createGraphics(renderer, scene, camera, level.moon);
  gfx.setQuality('balanced');

  const physics = await createPhysics();
  level.solids.forEach((b) => physics.addSolid(b));
  let doorCollider: ReturnType<typeof physics.addSolid> | null = physics.addSolid(level.doorSolid);
  physics.settle();

  const player = createPlaceholder();
  scene.add(player);
  const input = createInput(renderer.domElement);
  const audio = createAudio();

  let state = fresh();
  let playing = false, sensitivity = 1;
  let yaw = 0, pitch = 0.22, facing = Math.PI, heading = Math.PI, speed = 0, walked = 0;
  let doorAngle = 0, flash = 0, nextThunder = 9, scare = 0, inside = false;

  const save = () => {
    try { localStorage.setItem(SAVE, JSON.stringify(state)); } catch { /* private mode */ }
  };
  const objective = () =>
    ui.objective(
      state.ledger ? 'End of this test build' :
      state.open ? 'Search the entrance hall' :
      state.key ? 'Open the front door' :
      state.note ? 'Search where the water stopped' : 'Find a way into the house',
    );
  const refresh = () => {
    level.glints.note.visible = !state.note;
    level.glints.key.visible = state.note && !state.key;
    level.glints.ledger.visible = !state.ledger;
    objective();
  };

  /** Show a document; the world waits while it is open. */
  const read = (title: string, body: string, after: () => void) => {
    playing = false;
    input.reset();
    audio.paper();
    ui.read(title, body, () => { playing = true; after(); });
  };

  const openDoor = () => {
    state.open = true;
    if (doorCollider) { physics.removeSolid(doorCollider); doorCollider = null; }
  };

  const targets: Target[] = [
    {
      x: -4.6, z: 4, radius: 1.8, label: 'Read note',
      use: () => read('A rain-spotted note',
        'Mr Vale,\n\nThe house keeps its lights on now. I no longer touch the switches.\n\nI have left the front key where the water stopped. If you are reading this, I did not come back for it.\n\n— M. Harrow, housekeeper',
        () => {
          if (!state.note) { state.note = true; save(); refresh(); ui.say('"Where the water stopped." Dramatic. There is a dry fountain right there.'); }
        }),
    },
    {
      x: 0, z: 0, radius: 2.7, label: 'Search fountain', active: () => !state.key,
      use: () => {
        if (!state.note) return ui.say('Dead leaves and old stone. Nothing I have a reason to dig through. Yet.');
        state.key = true; save(); refresh(); audio.pickup();
        ui.say('One brass key. Cold as a bad first date.');
      },
    },
    {
      x: 0, z: -13.4, radius: 1.9, label: 'Front door', active: () => !state.open,
      use: () => {
        if (!state.key) { audio.locked(); return ui.say('Locked. Every light on, and nobody answers. Charming.'); }
        openDoor(); save(); refresh(); audio.creak();
        ui.say('After you. Oh, right. There is no one else.');
      },
    },
    { x: 0, z: 15.4, radius: 1.6, label: 'Gate', use: () => ui.say('I did not come all this way to leave before the screaming starts.') },
    {
      x: -6.6, z: -20, radius: 1.8, label: 'Library door',
      use: () => { audio.locked(); ui.say('The library. Locked, naturally. That is for the next visit.'); },
    },
    { x: 0, z: -22.3, radius: 1.4, label: 'Stairs', use: () => ui.say('Those stairs would not hold a polite cat.') },
    { x: 6.4, z: -20, radius: 1.8, label: 'Portraits', use: () => ui.say('Three portraits, and every face painted out. Someone had opinions.') },
    {
      x: 3.5, z: -19, radius: 1.9, label: 'Read ledger',
      use: () => read('The household ledger',
        '14 October. Guests: one.\n15 October. Guests: none.\n2 November. Guests: one.\n3 November. Guests: none.\n\nThe last line is still wet:\n\nTonight. Guests: one. A woman, sarcastic.',
        () => {
          if (state.ledger) return;
          state.ledger = true; save(); refresh(); audio.sting(); scare = 2.5;
          ui.say('...I have been described worse. Not by a book.', 6);
        }),
    },
  ];

  const start = (resume: Save | null) => {
    state = resume ?? fresh();
    if (!resume) save();
    // Reset the world to match the save.
    if (state.open) openDoor();
    else if (!doorCollider) doorCollider = physics.addSolid(level.doorSolid);
    doorAngle = state.open ? 1 : 0;
    const inHall = state.open;
    physics.teleport(0, inHall ? -15.5 : 13);
    yaw = 0; pitch = 0.22; facing = heading = Math.PI; speed = 0; scare = 0;
    refresh();
    $('menu').hidden = true;
    $('hud').hidden = false;
    playing = true;
    audio.start();
    if (!resume) ui.say('A mansion, a rainstorm and no doorbell. I should charge double.', 6);
  };

  const openMenu = () => {
    playing = false;
    input.reset();
    audio.pause();
    $('menu').hidden = false;
    $('hud').hidden = true;
    $('resume').hidden = false;
    $('continue').hidden = true;
  };

  $('new').addEventListener('click', () => start(null));
  $('continue').addEventListener('click', () => start(loadSave()));
  $('resume').addEventListener('click', () => {
    $('menu').hidden = true;
    $('hud').hidden = false;
    playing = true;
    audio.start();
  });
  $('pause').addEventListener('click', openMenu);
  $('continue').hidden = !loadSave();
  $<HTMLSelectElement>('quality').addEventListener('change', (e) => gfx.setQuality((e.target as HTMLSelectElement).value as Quality));
  $<HTMLInputElement>('volume').addEventListener('input', (e) => audio.setVolume(Number((e.target as HTMLInputElement).value)));
  $<HTMLInputElement>('sense').addEventListener('input', (e) => (sensitivity = Number((e.target as HTMLInputElement).value)));
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) openMenu(); });

  let current: Target | null = null;
  const use = () => { if (playing) current?.use(); };
  $('use').addEventListener('pointerdown', (e) => { e.preventDefault(); use(); });
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyE' && !e.repeat) use();
    if (e.code === 'Escape' && playing) openMenu();
  });

  const target = new THREE.Vector3(), dir = new THREE.Vector3();
  let last = performance.now(), frames = 0, since = last;

  renderer.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    rain.update(dt);

    const look = input.look();
    if (playing) {
      yaw -= look.dx * 0.005 * sensitivity;
      pitch = THREE.MathUtils.clamp(pitch + look.dy * 0.004 * sensitivity, -0.25, 1.1);
    }
    const m = playing ? input.move() : { x: 0, y: 0 };
    const amount = Math.hypot(m.x, m.y);
    speed = THREE.MathUtils.damp(speed, amount * (input.running() ? 4.6 : 2.2), 10, dt);
    if (amount > 0.05) {
      heading = Math.atan2(m.x, m.y) + yaw;
      facing += Math.atan2(Math.sin(heading - facing), Math.cos(heading - facing)) * Math.min(1, dt * 12);
    }
    const step = playing ? speed * dt : 0;
    const p = physics.move(Math.sin(heading) * step, Math.cos(heading) * step, dt);
    player.position.set(p.x, p.y, p.z);
    player.rotation.y = facing;
    walked += step;
    if (walked > 0.85) { walked = 0; audio.step(); }

    target.set(p.x + Math.cos(yaw) * 0.35, p.y + 0.65, p.z - Math.sin(yaw) * 0.35);
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const dist = Math.max(0.3, physics.cast(target, dir, 3.6) - 0.25);
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.position.y = Math.max(0.2, camera.position.y);
    camera.lookAt(target);
    player.visible = dist > 1;

    const nowInside = p.z < -14;
    if (nowInside !== inside) { inside = nowInside; audio.setIndoors(inside); }
    rain.lines.visible = !inside || camera.position.z > -14;

    current = playing ? nearest(targets, p.x, p.z) : null;
    ui.prompt(current?.label ?? null);

    // Doors swing inward.
    doorAngle = THREE.MathUtils.damp(doorAngle, state.open ? 1 : 0, 2.5, dt);
    level.doors[0].rotation.y = doorAngle * 1.7;
    level.doors[1].rotation.y = -doorAngle * 1.7;

    for (const g of Object.values(level.glints)) g.rotation.y += dt * 2;

    // Lightning, candle flicker and the ledger scare.
    if (playing && (nextThunder -= dt) < 0) { nextThunder = 14 + Math.random() * 16; flash = 0.5; audio.thunder(); }
    flash = Math.max(0, flash - dt);
    scare = Math.max(0, scare - dt);
    level.moon.intensity = 1.8 + (flash > 0.3 || (flash > 0.05 && flash < 0.15) ? 5 : 0);
    level.fountainLight.intensity = 16 + Math.sin(now * 0.003) * 3;
    level.hallViolet.intensity = scare > 0 ? 40 : 10;
    level.lights[3].intensity = scare > 0 ? (Math.random() < 0.5 ? 2 : 30) : 30 + Math.sin(now * 0.013) * 1.5;

    gfx.render();

    frames++;
    if (now - since > 1000) {
      $('fps').textContent = `v0.3  ${Math.round((frames * 1000) / (now - since))} FPS`;
      frames = 0;
      since = now;
    }
  });

  refresh();
  $('loading').hidden = true;
  $('menu').hidden = false;
}

boot().catch(fail);
