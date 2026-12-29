import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { setupStudio, STUDIO_PRESETS } from './studio.js';
import { EXHIBITION_SECONDS } from './exhibition.js';
import { SWITCH_DURATION } from './galleryWall.js';
import { instruments as collection, loadInstrument } from '../collection.js';
import { createQuality, pixelRatio } from './quality.js';
import { createModelCache } from './modelCache.js';
import { optimizeModel } from './optimizeModel.js';
import { createLuthierRig } from './luthierRig.js';
import { cameraTargets, fitView, hotspotAnchors, interpolateView } from './cameraPresets.js';
import { disposeTextureWorker } from '../lib/textureForge.js';

export function createStage(canvas, context, { navigate, hideHint, onReady, onFailure, onModelFailure, onHotspotsUpdate }) {
  const container = canvas.parentElement;
  const compact = matchMedia('(pointer: coarse)').matches || navigator.deviceMemory <= 4;
  const quality = createQuality(compact);
  const cache = createModelCache(compact ? 4 : 6);

  const renderer = new THREE.WebGLRenderer({
    canvas, context,
    antialias: false, // MSAA is applied to the HDR scene target.
    powerPreference: 'high-performance'
  });
  renderer.domElement.style.width = renderer.domElement.style.height = '100%';
  renderer.info.autoReset = false;
  renderer.setClearColor(0x040507, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.debug.onShaderError = () => { throw new Error('Shader compilation failed'); };

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    34,
    window.innerWidth / window.innerHeight,
    0.02,
    30
  );
  const centerY = 0.14;
  camera.position.set(0, centerY + 0.06, 2.32);

  const controls = new OrbitControls(camera, renderer.domElement);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  controls.enableDamping = !motion.matches;
  controls.dampingFactor = 0.06;
  controls.enableRotate = false;
  controls.enablePan = false;
  controls.minDistance = 0.38;
  controls.maxDistance = 3.8;
  controls.zoomSpeed = 0.9;
  controls.target.set(0, centerY, -0.01);
  controls.update();
  controls.saveState();
  const homeDistance = controls.position0.distanceTo(controls.target0);
  const visibleHeight = 2 * homeDistance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const focus = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const interpolated = { focus: new THREE.Vector3() };
  let view = 'home';
  let transition = null;
  let entering = null;
  let exiting = null;
  let cameraBlend = null;
  let rig = null;
  const FULL_BODY_VIEWS = new Set(['home', 'front', 'rear', 'threeQuarter']);
  const switchEase = t => THREE.MathUtils.smoothstep(t, 0, 1);

  controls.addEventListener('start', () => {
    if (transition) transition.manualZoom = true;
    if (cameraBlend) cameraBlend.manualZoom = true;
    cancelIdleWork();
    hideHint();
    requestRender(false);
  });

  const studio = setupStudio(renderer, scene, camera, {
    onBackdropUpdate: () => requestRender(false)
  });
  if (new URLSearchParams(location.search).has('stats')) {
    window.guitarStats = () => ({
      tier: quality.tier.name, dpr: renderer.getPixelRatio(),
      ...renderer.info.memory, ...cache.stats(),
      calls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
      view, transitioning: Boolean(transition), switching: Boolean(entering || exiting || cameraBlend),
      hotspots: hotspotsEnabled, rotating, yaw: collection[current].slot?.rotation.y,
      lighting: studio.getPreset(), optics: studio.getOpticsEnabled()
    });
  }

  let rafId = 0;
  let wasMoving = false;
  let lastTime = 0;
  const frame = document.getElementById('preview');
  let showNeighbors = false;
  let hotspotsEnabled = false;
  let current = 0;
  let lastStep = 1;
  let hasSelected = false;
  let targetSpinX = 0;
  let targetSpinY = 0;
  let autoRotate = false;
  let rotating = false;
  let pending = false;
  let stopped = false;
  let paused = false;
  let idleHandle = 0;
  let idleIsRic = false;
  const warmupTextures = [];
  const warmupSlots = [];
  const projectedPos = new THREE.Vector3();
  const worldPos = new THREE.Vector3();
  const worldNormal = new THREE.Vector3();
  const toCamera = new THREE.Vector3();
  const hotspotOutput = new Map();

  function guard(fn) {
    return (...args) => {
      if (stopped) return;
      try {
        fn(...args);
      } catch (error) {
        onFailure(error);
      }
    };
  }

  function cancelIdleWork() {
    if (!idleHandle) return;
    if (idleIsRic && typeof cancelIdleCallback === 'function') cancelIdleCallback(idleHandle);
    else clearTimeout(idleHandle);
    idleHandle = 0;
    idleIsRic = false;
  }

  function queueGpuWarmup(slot) {
    if (!slot || slot.userData.warmed) return;
    const seen = new Set();
    slot.traverse(obj => {
      if (!obj.isMesh || !obj.material) return;
      for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        for (const val of Object.values(mat)) {
          if (val?.isTexture && !val.userData?.gpuWarmed && !seen.has(val)) {
            seen.add(val);
            warmupTextures.push({ slot, tex: val });
          }
        }
      }
    });
    warmupSlots.push(slot);
  }

  // A steady exhibition turn can run indefinitely. Keep loading and warming
  // the adjacent guitars between frames once the handoff is complete.
  function busy() {
    return rafId && !rotating;
  }

  function trimCacheIfIdle() {
    if (!busy() && !exiting && !entering) cache.trim();
  }

  function scheduleIdleWork(delayMs = motion.matches ? 0 : 32) {
    if (idleHandle || paused || stopped || busy()) return;
    const run = guard(() => {
      idleHandle = 0;
      idleIsRic = false;
      if (stopped || paused || busy()) return;
      runIdleStep();
    });
    if (delayMs > 0) {
      idleIsRic = false;
      idleHandle = setTimeout(() => {
        idleHandle = 0;
        if (stopped || paused || busy()) return;
        if (typeof requestIdleCallback === 'function') {
          idleIsRic = true;
          idleHandle = requestIdleCallback(run, { timeout: 120 });
        } else {
          run();
        }
      }, delayMs);
    } else {
      idleIsRic = false;
      idleHandle = setTimeout(run, 0);
    }
  }

  function loadOffstageSlot(idx) {
    ensureSlot(idx).then(guard(loaded => {
      if (!loaded) return;
      const liveRoles = getActiveRoles();
      if (!liveRoles.has(idx)) {
        trimCacheIfIdle();
        scheduleIdleWork(0);
        return;
      }
      const liveRole = liveRoles.get(idx);
      placeSlot(idx, liveRole, 0);
      if (!liveRole) {
        frameStage();
        trimCacheIfIdle();
      } else {
        loaded.slot.visible = showNeighbors;
        queueGpuWarmup(loaded.slot);
        trimCacheIfIdle();
        if (showNeighbors) requestRender(true);
        else scheduleIdleWork(motion.matches ? 0 : 16);
      }
    }));
  }

  function runIdleStep() {
    cache.trim();

    // Upload a small slice of offstage procedural textures so the next switch
    // avoids a Frame-1 WebGL texture upload hitch.
    let budget = 2;
    while (budget > 0 && warmupTextures.length) {
      const item = warmupTextures.shift();
      if (!item.slot.parent || item.tex.userData?.gpuWarmed || !item.tex.image) continue;
      renderer.initTexture(item.tex);
      if (item.tex.userData) item.tex.userData.gpuWarmed = true;
      budget--;
    }
    if (warmupTextures.length) {
      scheduleIdleWork(motion.matches ? 0 : 16);
      return;
    }

    // Pre-compile offstage shaders while idle so newly introduced material
    // variants never stall the first animation frame.
    while (warmupSlots.length) {
      const slot = warmupSlots.shift();
      if (!slot.parent || slot.userData.warmed) continue;
      renderer.compile(slot, camera, scene);
      slot.userData.warmed = true;
      scheduleIdleWork(motion.matches ? 0 : 16);
      return;
    }

    // Preload one offstage neighbor at a time, prioritizing the direction of travel.
    const n = collection.length;
    const primary = lastStep < 0 ? (current - 1 + n) % n : (current + 1) % n;
    const secondary = lastStep < 0 ? (current + 1) % n : (current - 1 + n) % n;
    for (const idx of [primary, secondary]) {
      const entry = collection[idx];
      if (entry.slot || entry.slotPromise) continue;
      loadOffstageSlot(idx);
      return;
    }
  }

  function requestRender(dirtyShadows = false, forceShadow = false) {
    if (dirtyShadows) studio.markShadowsDirty(forceShadow);
    if (!rafId && !paused && !stopped) {
      lastTime = 0;
      rafId = requestAnimationFrame(animate);
    }
  }

  const presetKeys = Object.keys(STUDIO_PRESETS);
  let previousStudio = studio.getPreset();
  const studioLabelEl = document.getElementById('studio-label');
  function setStudio(key) {
    clearNeighborHover();
    if (key === 'inspection') previousStudio = studio.getPreset();
    studio.applyPreset(key);
    studioLabelEl.textContent = STUDIO_PRESETS[key].label;
    studioLabelEl.parentElement.classList.toggle('inspection', key === 'inspection');
    requestRender(true);
  }

  function ensureSlot(index) {
    const entry = collection[index];
    if (entry.slot) return Promise.resolve(entry);
    if (!entry.slotPromise) {
      entry.slotPromise = loadInstrument(entry)
        .then(model => {
          if (stopped) return null;
          optimizeModel(model);
          const slot = new THREE.Group();
          // Pivot around the instrument itself so rotation and zoom stay centered.
          const bounds = new THREE.Box3().setFromObject(model, true);
          const pivot = new THREE.Group();
          bounds.getCenter(pivot.position).negate();
          pivot.add(model);
          slot.add(pivot);
          slot.rotation.order = 'ZXY';
          slot.userData.views = cameraTargets(entry.id, model.matrix, pivot.position, bounds.max.y - bounds.min.y);
          slot.userData.hotspots = hotspotAnchors(entry.id, model.matrix, pivot.position);
          slot.userData.collectionIndex = index;
          slot.userData.bounds = bounds.translate(pivot.position);
          entry.slot = slot;
          cache.touch(entry);
          return entry;
        })
        .catch(err => {
          entry.slotPromise = null;
          console.warn(`Failed to load instrument "${entry.id}"`, err);
          return null;
        });
    }
    return entry.slotPromise;
  }

  function slotTransform(role) {
    if (role === 0) return { x: 0, y: centerY, z: 0, rotX: 0, rotY: 0, scale: 1 };
    return {
      x: role * Math.min(0.8, camera.aspect * 0.54),
      y: centerY - 0.065,
      z: -0.68,
      rotX: 0,
      rotY: -role * 0.28,
      scale: 0.76
    };
  }

  function finishExiting() {
    if (!exiting) return;
    const { slot, index } = exiting;
    exiting = null;
    const liveRoles = getActiveRoles();
    if (!liveRoles.has(index)) {
      slot.visible = false;
      if (slot.parent === scene) scene.remove(slot);
    } else if (liveRoles.get(index) !== 0) {
      slot.visible = showNeighbors;
      const t = slotTransform(liveRoles.get(index));
      slot.position.set(t.x, t.y, t.z);
      slot.rotation.set(t.rotX, t.rotY, 0);
      slot.scale.setScalar(t.scale);
    }
  }

  function frameStage(animateView = false, blendCamera = false) {
    clearNeighborHover();
    const rect = frame.getBoundingClientRect();
    const { innerWidth: w, innerHeight: h } = window;
    const slot = collection[current].slot;
    camera.setViewOffset(w, h, (w - rect.width) / 2 - rect.left, (h - rect.height) / 2 - rect.top, w, h);
    for (const [idx, role] of getActiveRoles()) {
      const entry = collection[idx];
      if (!entry.slot) continue;
      if (exiting && entry.slot === exiting.slot) continue;
      entry.slot.visible = !role || showNeighbors;
      if (role) {
        entry.slot.rotation.z = 0;
        entry.target = slotTransform(role);
      }
    }
    if (slot) {
      const to = fitView(slot.userData.views, view, rect, w <= h, showNeighbors);
      const zoom = visibleHeight * to.pixelsPerMeter / h;
      if (animateView) {
        cameraBlend = null;
        const from = {
          focus: focus.clone(), zoom: camera.zoom, distance: controls.getDistance(),
          pitch: slot.rotation.x, yaw: slot.rotation.y, roll: slot.rotation.z
        };
        transition = { from, to: { ...to, zoom, distance: homeDistance }, elapsed: 0 };
      } else if (blendCamera && !motion.matches) {
        cameraBlend = {
          fromFocus: focus.clone(),
          toFocus: to.focus.clone(),
          fromZoom: camera.zoom,
          toZoom: zoom,
          elapsed: 0,
          duration: SWITCH_DURATION,
          manualZoom: false
        };
        if (entering && entering.slot === slot) entering.toRotZ = to.roll;
        else slot.rotation.z = to.roll;
      } else {
        cameraBlend = null;
        focus.copy(to.focus);
        if (entering && entering.slot === slot) entering.toRotZ = to.roll;
        else slot.rotation.z = to.roll;
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
      }
    }
    requestRender(true, blendCamera);
  }

  function changeView(key) {
    finishExiting();
    entering = null;
    cameraBlend = null;
    cancelIdleWork();
    view = key;
    hideHint();
    frameStage(true);
  }

  function advanceView(slot, dt) {
    const { from, to } = transition;
    transition.elapsed += dt;
    const progress = motion.matches ? 1 : Math.min(1, transition.elapsed / 0.8);
    const pose = interpolateView(from, to, progress, interpolated);
    focus.copy(pose.focus);
    // Let the user take over either control without stopping the pan halfway.
    if (!transition.manualRotation) {
      targetSpinX = slot.rotation.x = pose.pitch;
      targetSpinY = slot.rotation.y = pose.yaw;
    }
    if (!transition.manualZoom) {
      camera.position.sub(controls.target).setLength(pose.distance).add(controls.target);
    }
    slot.rotation.z = pose.roll;
    camera.zoom = pose.zoom;
    camera.updateProjectionMatrix();
    if (progress === 1) transition = null;
  }

  function getActiveRoles() {
    const n = collection.length;
    const prevIdx = (current - 1 + n) % n;
    const nextIdx = (current + 1) % n;
    // Put current guitar first so it always loads and renders ahead of neighbors.
    return new Map([[current, 0], [prevIdx, -1], [nextIdx, 1]]);
  }

  function placeSlot(idx, role, step, resumeTransform = null, bay = null) {
    const entry = collection[idx];
    if (!entry.slot) return;
    cache.touch(entry);
    const target = slotTransform(role);
    entry.target = target;
    const wasInScene = entry.slot.parent === scene;
    const slot = entry.slot;
    if (!wasInScene) scene.add(slot);
    if (!role && view !== 'home') {
      const pose = slot.userData.views[view];
      camera.position.sub(controls.target).setLength(homeDistance).add(controls.target);
      targetSpinX = pose.pitch;
      targetSpinY = pose.yaw;
    }
    if (!role && step && !motion.matches && !showNeighbors && FULL_BODY_VIEWS.has(view)) {
      const pose = slot.userData.views[view];
      const dir = Math.sign(step);
      const start = resumeTransform ?? (bay ? {
        ...bay, rotX: 0, rotY: 0, rotZ: 0, scale: bay.height / pose.height
      } : {
        x: dir * 0.26, y: centerY - 0.02, z: -0.26,
        rotX: pose.pitch, rotY: pose.yaw - dir * 0.28, rotZ: pose.roll * 0.5, scale: 0.88
      });
      slot.position.set(start.x, start.y, start.z);
      slot.rotation.set(start.rotX, start.rotY, start.rotZ);
      slot.scale.setScalar(start.scale);
      entering = {
        slot,
        fromX: start.x, fromY: start.y, fromZ: start.z,
        fromRotX: start.rotX, fromRotY: start.rotY, fromRotZ: start.rotZ,
        fromScale: start.scale,
        toX: target.x, toY: target.y, toZ: target.z,
        toRotX: pose.pitch, toRotY: pose.yaw, toRotZ: pose.roll,
        toScale: 1,
        elapsed: 0,
        duration: SWITCH_DURATION,
        manualRotation: false
      };
    } else if (!step || motion.matches || !showNeighbors) {
      slot.position.set(target.x, target.y, target.z);
      slot.rotation.set(role ? target.rotX : targetSpinX, role ? target.rotY : targetSpinY, slot.rotation.z);
      slot.scale.setScalar(target.scale);
    } else if (!wasInScene) {
      const start = slotTransform(role + Math.sign(step));
      slot.position.set(start.x * 1.45, start.y - 0.04, start.z - 0.45);
      slot.rotation.set(0, start.rotY, 0);
      slot.scale.setScalar(0.62);
    }
  }

  function select(index, step = 0) {
    clearRig();
    cancelIdleWork();
    rotating = false;
    transition = null;
    entering = null;
    cameraBlend = null;

    const prevIndex = current;
    const prevEntry = hasSelected ? collection[prevIndex] : null;
    const incomingCached = Boolean(collection[index].slot);
    if (step) lastStep = Math.sign(step);

    // If reversing mid-transition back onto the exiting guitar, resume seamlessly
    // from its current live transform rather than snapping.
    let resumeTransform = null;
    if (exiting && exiting.index === index) {
      const s = exiting.slot;
      resumeTransform = {
        x: s.position.x, y: s.position.y, z: s.position.z,
        rotX: s.rotation.x, rotY: s.rotation.y, rotZ: s.rotation.z,
        scale: s.scale.x
      };
      exiting = null;
    } else {
      finishExiting();
    }

    // Adjacent full-body switches exchange the models with the corresponding wall cases.
    const canGlide = Boolean(
      hasSelected && step && !motion.matches && !showNeighbors &&
      incomingCached && index !== prevIndex && FULL_BODY_VIEWS.has(view) &&
      prevEntry?.slot && prevEntry.slot.visible && prevEntry.slot.parent === scene
    );
    const immediateSwitch = !hasSelected || !step || motion.matches || !incomingCached;
    const transfer = studio.selectBackdrop(index, step, immediateSwitch, canGlide);
    if (canGlide) {
      const bay = transfer?.outgoing;
      const s = prevEntry.slot;
      const dir = Math.sign(step);
      exiting = {
        index: prevIndex,
        slot: s,
        fromX: s.position.x, fromY: s.position.y, fromZ: s.position.z,
        fromRotX: s.rotation.x, fromRotY: s.rotation.y, fromRotZ: s.rotation.z,
        fromScale: s.scale.x,
        toX: bay?.x ?? -dir * 0.48, toY: bay?.y ?? centerY - 0.035, toZ: bay?.z ?? -0.58,
        toRotX: 0, toRotY: bay ? Math.round(s.rotation.y / (2 * Math.PI)) * 2 * Math.PI : dir * 0.42, toRotZ: 0,
        toScale: bay ? bay.height / s.userData.views.home.height : 0.72,
        elapsed: 0,
        duration: SWITCH_DURATION
      };
    }

    current = index;
    hasSelected = true;
    studio.setInstrument(collection[index].id, immediateSwitch);
    targetSpinX = 0;
    targetSpinY = 0;
    pending = true;
    const n = collection.length;
    const activeRoles = getActiveRoles();

    // Remove guitars no longer in the active window (except an actively exiting slot).
    for (let i = 0; i < n; i++) {
      const entry = collection[i];
      if (entry.slot && !activeRoles.has(i) && entry.slot !== exiting?.slot && entry.slot.parent === scene) {
        scene.remove(entry.slot);
      }
    }

    // Place cached active guitars immediately. Only load the selected guitar eagerly;
    // offstage neighbors build and warm up on the GPU once the transition settles.
    for (const [idx, role] of activeRoles.entries()) {
      const entry = collection[idx];
      if (entry.slot) {
        if (entry.slot !== exiting?.slot) {
          placeSlot(idx, role, step, resumeTransform, transfer?.incoming);
        }
      } else if (!role) {
        ensureSlot(idx).then(guard(loaded => {
          if (!loaded) {
            if (idx === current && pending) {
              pending = false;
              onModelFailure();
            }
            return;
          }
          const liveRoles = getActiveRoles();
          if (!liveRoles.has(idx)) {
            trimCacheIfIdle();
            return;
          }
          const liveRole = liveRoles.get(idx);
          // Place directly at the resting pose so the loading poster crossfades
          // into the 3D model without a sideways jump.
          placeSlot(idx, liveRole, 0);
          if (!liveRole) {
            frameStage();
            trimCacheIfIdle();
          } else {
            loaded.slot.visible = showNeighbors;
            queueGpuWarmup(loaded.slot);
            trimCacheIfIdle();
            if (showNeighbors) requestRender(true);
          }
        }));
      }
    }

    frameStage(false, !immediateSwitch);
  }

  // Drag rotates ONLY the active center guitar; clicking side guitars switches to them
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const activePointers = new Set();
  let dragState = null;

  const localRay = new THREE.Ray();
  const inverseSlot = new THREE.Matrix4();
  function hitNeighborStep(clientX, clientY) {
    if (pending || paused || rig || transition || entering || exiting) return 0;
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    if (!showNeighbors) {
      const step = studio.hitBackdropNeighbor(raycaster.ray);
      const slot = collection[current].slot;
      if (!step || !slot) return 0;
      // A rotated or enlarged foreground guitar can cover part of a case.
      localRay.copy(raycaster.ray).applyMatrix4(inverseSlot.copy(slot.matrixWorld).invert());
      if (localRay.intersectsBox(slot.userData.bounds) && raycaster.intersectObject(slot, true).length) return 0;
      return step;
    }
    const n = collection.length;
    const neighborIndices = [(current - 1 + n) % n, (current + 1) % n];
    const targets = neighborIndices
      .map(idx => collection[idx].slot)
      .filter(slot => slot && slot.parent === scene);
    const hits = raycaster.intersectObjects(targets, true);
    if (!hits.length) return 0;
    let obj = hits[0].object;
    while (obj && obj.userData.collectionIndex === undefined) obj = obj.parent;
    if (!obj) return 0;
    return obj.userData.collectionIndex === neighborIndices[0] ? -1 : 1;
  }

  function clearNeighborHover() {
    delete container.dataset.neighbor;
  }

  canvas.addEventListener('pointerleave', clearNeighborHover);
  canvas.addEventListener('wheel', clearNeighborHover, { passive: true });
  renderer.domElement.addEventListener('pointerdown', e => {
    clearNeighborHover();
    activePointers.add(e.pointerId);
    if (activePointers.size > 1) {
      dragState = null;
      return;
    }
    renderer.domElement.setPointerCapture(e.pointerId);
    dragState = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false
    };
  });

  renderer.domElement.addEventListener('pointermove', e => {
    if (activePointers.size > 1) {
      requestRender(false);
      return;
    }
    if (dragState && dragState.id === e.pointerId) {
      const dx = e.clientX - dragState.lastX;
      const dy = e.clientY - dragState.lastY;
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;
      if (!dragState.moved) {
        const totalDx = e.clientX - dragState.startX;
        const totalDy = e.clientY - dragState.startY;
        if (totalDx * totalDx + totalDy * totalDy > 16) {
          dragState.moved = true;
          hideHint();
        }
      }
      if (dragState.moved) {
        cancelIdleWork();
        if (transition) transition.manualRotation = true;
        if (entering && !entering.manualRotation) {
          entering.manualRotation = true;
          targetSpinX = entering.slot.rotation.x;
          targetSpinY = entering.slot.rotation.y;
        }
        targetSpinY += dx * 0.0085;
        targetSpinX = THREE.MathUtils.clamp(targetSpinX + dy * 0.0065, -1.15, 1.15);
        requestRender(true);
      }
      return;
    }
    if (e.buttons) return;
    const step = hitNeighborStep(e.clientX, e.clientY);
    if (step) container.dataset.neighbor = step < 0 ? 'prev' : 'next';
    else clearNeighborHover();
  });

  function endDrag(e) {
    activePointers.delete(e.pointerId);
    if (autoRotate && !activePointers.size) requestRender();
    if (!dragState || dragState.id !== e.pointerId) return;
    const wasClick = e.type === 'pointerup' && e.button === 0 && !dragState.moved;
    dragState = null;
    if (!wasClick) return;
    const step = hitNeighborStep(e.clientX, e.clientY);
    if (step) navigate(step);
  }

  renderer.domElement.addEventListener('pointerup', endDrag);
  renderer.domElement.addEventListener('pointercancel', endDrag);
  renderer.domElement.addEventListener('dblclick', () => {
    if (transition) return changeView(view);
    const pose = collection[current].slot?.userData.views[view];
    if (!pose) return;
    targetSpinX = pose.pitch;
    targetSpinY = pose.yaw;
    requestRender(true);
  });

  // =========================================================================
  // DEMAND-DRIVEN RENDER LOOP & RESIZE HANDLING
  // =========================================================================
  function resizeBuffers() {
    const { innerWidth: w, innerHeight: h, devicePixelRatio } = window;
    const ratio = pixelRatio(quality.tier, w, h, devicePixelRatio);
    renderer.setDrawingBufferSize(w, h, ratio);
    studio.resize(quality.tier);
  }

  function onResize() {
    resizeBuffers();
    frameStage(Boolean(transition));
  }
  const resize = guard(onResize);
  const animate = guard(draw);
  function syncMotion() {
    controls.enableDamping = !motion.matches;
    if (motion.matches) finishExiting();
    requestRender(true);
  }

  function projectHotspots(slot) {
    if (!onHotspotsUpdate || !hotspotsEnabled || showNeighbors || !slot || slot.parent !== scene) return;
    const anchors = slot.userData.hotspots;
    if (!anchors) return;
    const { innerWidth: w, innerHeight: h } = window;
    worldNormal.copy(anchors.normal).applyQuaternion(slot.quaternion).normalize();
    for (const item of anchors.points) {
      worldPos.copy(item.position).applyMatrix4(slot.matrixWorld);
      projectedPos.copy(worldPos).project(camera);
      const x = Math.round((projectedPos.x * 0.5 + 0.5) * w * 2) / 2;
      const y = Math.round((-projectedPos.y * 0.5 + 0.5) * h * 2) / 2;
      const visible = projectedPos.z >= -1 && projectedPos.z <= 1 &&
        x >= 18 && x <= w - 18 && y >= 18 && y <= h - 18;
      toCamera.subVectors(camera.position, worldPos).normalize();
      const behind = !item.doubleSided && worldNormal.dot(toCamera) < -0.15;
      let out = hotspotOutput.get(item.key);
      if (!out) {
        out = { x: 0, y: 0, visible: false, behind: false };
        hotspotOutput.set(item.key, out);
      }
      out.x = x;
      out.y = y;
      out.visible = visible;
      out.behind = behind;
    }
    onHotspotsUpdate(hotspotOutput, w);
  }

  function draw(now = performance.now()) {
    rafId = 0;
    if (paused) { wasMoving = false; lastTime = 0; return; }

    const rawElapsed = lastTime ? Math.max(0.001, (now - lastTime) / 1000) : 1 / 60;
    const dt = Math.min(0.033, rawElapsed);
    lastTime = now;
    const alpha = motion.matches ? 1 : 1 - Math.exp(-10 * dt);
    let stageMoving = false;
    const slot = collection[current].slot;
    let stageChanged = Boolean(transition || entering || exiting);
    if (transition && slot) advanceView(slot, rawElapsed);

    if (cameraBlend && !transition) {
      cameraBlend.elapsed += dt;
      const p = motion.matches ? 1 : Math.min(1, cameraBlend.elapsed / cameraBlend.duration);
      const e = switchEase(p);
      focus.lerpVectors(cameraBlend.fromFocus, cameraBlend.toFocus, e);
      if (!cameraBlend.manualZoom) {
        camera.zoom = THREE.MathUtils.lerp(cameraBlend.fromZoom, cameraBlend.toZoom, e);
        camera.updateProjectionMatrix();
      }
      if (p === 1) cameraBlend = null;
      else stageMoving = true;
    }

    if (entering) {
      const s = entering.slot;
      entering.elapsed += dt;
      const p = motion.matches ? 1 : Math.min(1, entering.elapsed / entering.duration);
      const e = switchEase(p);
      s.position.set(
        THREE.MathUtils.lerp(entering.fromX, entering.toX, e),
        THREE.MathUtils.lerp(entering.fromY, entering.toY, e),
        THREE.MathUtils.lerp(entering.fromZ, entering.toZ, e)
      );
      s.rotation.z = THREE.MathUtils.lerp(entering.fromRotZ, entering.toRotZ, e);
      s.scale.setScalar(THREE.MathUtils.lerp(entering.fromScale, entering.toScale, e));
      if (!entering.manualRotation) {
        s.rotation.x = THREE.MathUtils.lerp(entering.fromRotX, entering.toRotX, e);
        s.rotation.y = THREE.MathUtils.lerp(entering.fromRotY, entering.toRotY, e);
      } else {
        s.rotation.x += (targetSpinX - s.rotation.x) * alpha;
        s.rotation.y += (targetSpinY - s.rotation.y) * alpha;
      }
      if (p === 1) entering = null;
      else stageMoving = true;
    }

    if (exiting) {
      const s = exiting.slot;
      exiting.elapsed += dt;
      const p = motion.matches ? 1 : Math.min(1, exiting.elapsed / exiting.duration);
      const e = switchEase(p);
      s.position.set(
        THREE.MathUtils.lerp(exiting.fromX, exiting.toX, e),
        THREE.MathUtils.lerp(exiting.fromY, exiting.toY, e),
        THREE.MathUtils.lerp(exiting.fromZ, exiting.toZ, e)
      );
      s.rotation.set(
        THREE.MathUtils.lerp(exiting.fromRotX, exiting.toRotX, e),
        THREE.MathUtils.lerp(exiting.fromRotY, exiting.toRotY, e),
        THREE.MathUtils.lerp(exiting.fromRotZ, exiting.toRotZ, e)
      );
      s.scale.setScalar(THREE.MathUtils.lerp(exiting.fromScale, exiting.toScale, e));
      if (p === 1) finishExiting();
      else stageMoving = true;
    }

    const wasRotating = rotating;
    rotating = Boolean(autoRotate && slot && !activePointers.size && !transition && !entering && !exiting && !cameraBlend);
    if (rotating) {
      // Turn once per display, allowing time for the wall transition. Keep
      // the target and actual yaw together so stopping has no residual drift.
      const turn = Math.PI * 2;
      const delta = Math.min(rawElapsed, 0.25) * turn / (EXHIBITION_SECONDS - SWITCH_DURATION);
      const step = targetSpinY + delta > Math.PI ? delta - turn : delta;
      targetSpinY += step;
      slot.rotation.y += step;
      stageChanged = true;
      stageMoving = true;
    }

    for (let i = 0; i < collection.length; i++) {
      const entry = collection[i];
      if (!entry.slot?.visible || entry.slot.parent !== scene || !entry.target) continue;
      const s = entry.slot;
      if (s === entering?.slot || s === exiting?.slot) continue;
      const t = entry.target;
      const isCurrent = i === current;
      const goalRotX = isCurrent ? targetSpinX : t.rotX;
      const goalRotY = isCurrent ? targetSpinY : t.rotY;

      const dx = t.x - s.position.x;
      const dy = t.y - s.position.y;
      const dz = t.z - s.position.z;
      const drx = goalRotX - s.rotation.x;
      const dry = goalRotY - s.rotation.y;
      const dsc = t.scale - s.scale.x;
      const maxDelta = Math.max(
        Math.abs(dx), Math.abs(dy), Math.abs(dz),
        Math.abs(drx), Math.abs(dry), Math.abs(dsc)
      );

      if (maxDelta > 1e-4) {
        stageChanged = true;
        if (alpha >= 1) {
          s.position.set(t.x, t.y, t.z);
          s.rotation.set(goalRotX, goalRotY, s.rotation.z);
          s.scale.setScalar(t.scale);
        } else {
          s.position.x += dx * alpha;
          s.position.y += dy * alpha;
          s.position.z += dz * alpha;
          s.rotation.x += drx * alpha;
          s.rotation.y += dry * alpha;
          s.scale.setScalar(s.scale.x + dsc * alpha);
          stageMoving = true;
        }
      } else if (maxDelta > 0) {
        s.position.set(t.x, t.y, t.z);
        s.rotation.set(goalRotX, goalRotY, s.rotation.z);
        s.scale.setScalar(t.scale);
        stageChanged = true;
      }
    }

    if (rig) {
      const { changed, moving } = rig.update(dt, motion.matches);
      stageChanged ||= changed;
      stageMoving ||= moving;
    }
    if (stageChanged) studio.markShadowsDirty();
    // Pan the camera and its orbit target together. Manual wheel and pinch
    // zoom remain relative to the selected part as the instrument rotates.
    if (slot) {
      offset.subVectors(camera.position, controls.target);
      controls.target.copy(focus).applyQuaternion(slot.quaternion).add(controls.target0);
      camera.position.copy(controls.target).add(offset);
    }
    const wallMoving = studio.updateBackdrop(dt, motion.matches);
    const lightMoving = studio.updateLighting(dt, motion.matches);
    const controlsMoved = controls.update();
    const moving = Boolean(transition || entering || exiting || cameraBlend) || stageMoving || wallMoving || lightMoving || controlsMoved;
    if (wasMoving && moving && quality.sample(Math.min(0.05, rawElapsed) * 1000)) resizeBuffers();
    wasMoving = moving;
    renderer.info.reset();
    studio.render(moving);
    if (context.isContextLost()) throw new Error('WebGL context lost');
    if (pending && collection[current].slot?.parent === scene) {
      pending = false;
      collection[current].slot.userData.warmed = true;
      onReady(view);
    }
    projectHotspots(slot);
    rig?.project(camera, window.innerWidth, window.innerHeight);

    if (moving) {
      rafId = requestAnimationFrame(animate);
      if (rotating && !wasRotating) scheduleIdleWork();
    } else {
      lastTime = 0;
      scheduleIdleWork();
    }
  }

  function clearRig() {
    if (!rig) return;
    rig.restore();
    rig = null;
    requestRender(true);
  }

  onResize();
  window.addEventListener('resize', resize);
  motion.addEventListener('change', syncMotion);

  return {
    select: guard(select),
    setView: guard(changeView),
    setAutoRotate(enabled) {
      if (autoRotate === enabled) return;
      autoRotate = enabled;
      requestRender();
    },
    openLuthier: guard((setup, onProject) => {
      finishExiting();
      entering = null;
      cameraBlend = null;
      rig = createLuthierRig(collection[current].slot, setup, onProject);
    }),
    adjustHardware: guard(state => {
      rig?.set(state);
      requestRender();
    }),
    closeLuthier: guard(clearRig),
    cycleStudio: guard(() => {
      const next = (presetKeys.indexOf(studio.getPreset()) + 1) % presetKeys.length;
      setStudio(presetKeys[next]);
    }),
    toggleInspection: guard(() => setStudio(studio.getPreset() === 'inspection' ? previousStudio : 'inspection')),
    setHotspotsEnabled: guard(enabled => {
      hotspotsEnabled = enabled;
      if (enabled) requestRender(false);
    }),
    setNeighbors: guard(show => {
      showNeighbors = show;
      finishExiting();
      entering = null;
      cameraBlend = null;
      studio.setNeighborsBackdrop(show, motion.matches);
      if (show && (view !== 'home' || transition)) {
        view = 'home';
        transition = null;
        targetSpinX = targetSpinY = 0;
        controls.reset();
      }
      if (show) {
        for (const [idx, role] of getActiveRoles()) {
          if (role && !collection[idx].slot && !collection[idx].slotPromise) loadOffstageSlot(idx);
        }
      }
      frameStage();
    }),
    zoom: guard(factor => {
      if (transition) transition.manualZoom = true;
      if (cameraBlend) cameraBlend.manualZoom = true;
      camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);
      hideHint();
      requestRender();
    }),
    reset: guard(() => changeView('home')),
    setPaused(value) {
      clearNeighborHover();
      paused = value;
      if (paused) cancelIdleWork();
      else requestRender();
    },
    stop() {
      clearNeighborHover();
      stopped = true;
      cancelIdleWork();
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      motion.removeEventListener('change', syncMotion);
      scene.clear();
      studio.dispose();
      cache.trim(0);
      disposeTextureWorker();
      controls.dispose();
      renderer.dispose();
      delete window.guitarStats;
    }
  };
}
