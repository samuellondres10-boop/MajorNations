import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Compass, RotateCcw } from 'lucide-react';
import {
  LEMANS_CORNERS,
  getCornerById,
  getCornerCameraPose,
  getNextCornerId,
  getOverviewCameraPose,
  getPrevCornerId,
} from '../data/lemansTrack';
import { CornerPinVisual, buildLeMansScene } from '../three/buildLeMansScene';
import { useI18n } from '../i18n/I18nContext';

interface ProjectedLabel {
  x: number;
  y: number;
  visible: boolean;
}

const _projVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function LeMans3DMap() {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);

  const [selectedCornerId, setSelectedCornerId] = useState<string | null>(null);
  const [hoveredCornerId, setHoveredCornerId] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);
  const [projectedLabel, setProjectedLabel] = useState<ProjectedLabel>({
    x: 0,
    y: 0,
    visible: false,
  });

  // Mutable refs so React UI updates never tear down the WebGLRenderer
  const selectedIdRef = useRef<string | null>(null);
  const hoveredIdRef = useRef<string | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const flyToCornerRef = useRef<((cornerId: string | null) => void) | null>(null);

  const selectCorner = useCallback((cornerId: string | null) => {
    selectedIdRef.current = cornerId;
    setSelectedCornerId(cornerId);
    flyToCornerRef.current?.(cornerId);
    requestRenderRef.current?.();
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    const container = containerRef.current;
    if (!mount || !container) return;

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initWidth = Math.max(mount.clientWidth, 300);
    const initHeight = Math.max(mount.clientHeight, 260);
    renderer.setSize(initWidth, initHeight, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute(
      'aria-label',
      'Circuit de la Sarthe 3D'
    );
    canvasElRef.current = renderer.domElement;
    mount.appendChild(renderer.domElement);

    // Scene & horizon-matched obsidian fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09090b);
    scene.fog = new THREE.FogExp2(0x09090b, 0.0125);

    // Mandatory studio environment map for brushed gold PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Camera positioned so the full Le Mans circuit fits cleanly above the bottom dock
    const initAspect = initWidth / initHeight;
    const camera = new THREE.PerspectiveCamera(35, initAspect, 0.2, 160);
    const overviewPose = getOverviewCameraPose(initAspect);
    camera.position.set(...overviewPose.position);

    // 3-point warm/cool studio lighting rig (high-contrast obsidian & gold)
    const hemiLight = new THREE.HemisphereLight(0x8ba2c7, 0x09090b, 0.58);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d4, 2.35);
    keyLight.position.set(10, 20, 12);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 52;
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe8ca6e, 1.15);
    rimLight.position.set(-14, 10, -12);
    scene.add(rimLight);

    // Build exact Le Mans 3D geometry & landmarks
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const bundle = buildLeMansScene(scene, maxAnisotropy);

    // OrbitControls (damping disabled on software WebGL for on-demand efficiency)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...overviewPose.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.minDistance = 4.2;
    controls.maxDistance = 48;
    controls.minPolarAngle = 0.12;
    controls.maxPolarAngle = Math.PI / 2 - 0.1;
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth camera fly-to transition state
    let transitionActive = false;
    let lastTransitionTs = 0;

    const startFlyTo = (cornerId: string | null) => {
      const corner = getCornerById(cornerId);
      const currentAspect =
        Math.max(mount.clientWidth, 260) / Math.max(mount.clientHeight, 240);
      const pose = corner
        ? getCornerCameraPose(corner)
        : getOverviewCameraPose(currentAspect);
      _targetCamPos.set(...pose.position);
      _targetLookAt.set(...pose.target);

      if (isSoftwareGl) {
        // Immediate clean settle on software WebGL so interactions stay snappy
        camera.position.copy(_targetCamPos);
        controls.target.copy(_targetLookAt);
        controls.update();
        transitionActive = false;
      } else {
        transitionActive = true;
        lastTransitionTs = performance.now();
      }
    };
    flyToCornerRef.current = startFlyTo;

    // Update pin visuals based on hover/selection
    const updatePinVisuals = () => {
      const activeId = selectedIdRef.current;
      const hoverId = hoveredIdRef.current;
      bundle.cornerPins.forEach((pin: CornerPinVisual) => {
        const isSelected = pin.id === activeId;
        const isHovered = pin.id === hoverId;

        if (isSelected) {
          pin.beaconMaterial.color.setHex(0xfff5d6);
          pin.beaconMaterial.emissive.setHex(0xe8ca6e);
          pin.beaconMaterial.emissiveIntensity = 1.65;
          pin.beacon.scale.set(1.35, 1.75, 1.35);
          pin.beacon.position.y = 0.72;
          pin.halo.scale.setScalar(1.65);
          pin.haloMaterial.opacity = 0.92;
          pin.haloMaterial.color.setHex(0xf6df92);
        } else if (isHovered) {
          pin.beaconMaterial.color.setHex(0xf0d57d);
          pin.beaconMaterial.emissive.setHex(0xd4af37);
          pin.beaconMaterial.emissiveIntensity = 1.1;
          pin.beacon.scale.set(1.18, 1.5, 1.18);
          pin.beacon.position.y = 0.64;
          pin.halo.scale.setScalar(1.35);
          pin.haloMaterial.opacity = 0.68;
          pin.haloMaterial.color.setHex(0xe8ca6e);
        } else {
          pin.beaconMaterial.color.setHex(0xd4af37);
          pin.beaconMaterial.emissive.setHex(0x5c460e);
          pin.beaconMaterial.emissiveIntensity = 0.42;
          pin.beacon.scale.set(0.95, 1.25, 0.95);
          pin.beacon.position.y = 0.56;
          pin.halo.scale.setScalar(1.0);
          pin.haloMaterial.opacity = 0.3;
          pin.haloMaterial.color.setHex(0xd4af37);
        }
      });
    };

    // Project active corner anchor to 2D canvas coordinates for floating callout
    let lastLabelEmit = 0;
    const updateProjectedCallout = (force = false) => {
      const now = performance.now();
      if (!force && now - lastLabelEmit < 60) return;
      lastLabelEmit = now;

      const activeId = selectedIdRef.current ?? hoveredIdRef.current;
      if (!activeId) {
        setProjectedLabel((prev) =>
          prev.visible ? { x: 0, y: 0, visible: false } : prev
        );
        return;
      }

      const pin = bundle.cornerPins.get(activeId);
      if (!pin) return;

      _projVec.copy(pin.anchorWorld).project(camera);
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      const inView =
        _projVec.z >= -1 &&
        _projVec.z <= 1 &&
        _projVec.x >= -0.98 &&
        _projVec.x <= 0.98 &&
        _projVec.y >= -0.95 &&
        _projVec.y <= 0.95;

      const px = Math.round(((_projVec.x + 1) / 2) * w);
      const py = Math.round(((-_projVec.y + 1) / 2) * h);

      setProjectedLabel((prev) => {
        if (
          prev.visible === inView &&
          Math.abs(prev.x - px) < 2 &&
          Math.abs(prev.y - py) < 2
        ) {
          return prev;
        }
        return { x: px, y: py, visible: inView };
      });
    };

    // On-demand coalesced rendering loop with software WebGL afterDraw gating
    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;

        let needsMoreFrames = false;

        if (transitionActive) {
          const now = performance.now();
          const dt = Math.min(0.05, Math.max(0.004, (now - lastTransitionTs) / 1000));
          lastTransitionTs = now;

          const lambda = 7.5;
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            _targetCamPos.x,
            lambda,
            dt
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            _targetCamPos.y,
            lambda,
            dt
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            _targetCamPos.z,
            lambda,
            dt
          );
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            _targetLookAt.x,
            lambda,
            dt
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            _targetLookAt.y,
            lambda,
            dt
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            _targetLookAt.z,
            lambda,
            dt
          );

          const camDist = camera.position.distanceTo(_targetCamPos);
          const tgtDist = controls.target.distanceTo(_targetLookAt);
          if (camDist < 0.03 && tgtDist < 0.03) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetLookAt);
            transitionActive = false;
          } else {
            needsMoreFrames = true;
          }
        }

        const dampingChanged = controls.update();
        if (!isSoftwareGl && dampingChanged) {
          needsMoreFrames = true;
        }

        updatePinVisuals();
        renderer.render(scene, camera);
        updateProjectedCallout(true);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || needsMoreFrames)) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    };

    requestRenderRef.current = requestRender;

    // Cancel camera fly-to if user takes manual control
    const handleControlStart = () => {
      transitionActive = false;
    };
    const handleControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    // High-performance Layer-1 raycasting for hover & click
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();

    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTs = 0;

    const pickCornerId = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(bundle.interactables, false);
      if (hits.length === 0) return null;
      const hitId = hits[0].object.userData.cornerId;
      return typeof hitId === 'string' ? hitId : null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y
      );
      if (moved > 8) return; // Ignore orbit drag releases
      const cornerId = pickCornerId(e.clientX, e.clientY);
      if (cornerId) {
        selectedIdRef.current = cornerId;
        setSelectedCornerId(cornerId);
        startFlyTo(cornerId);
        requestRender();
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTs < 45) return;
      lastHoverTs = now;

      const cornerId = pickCornerId(e.clientX, e.clientY);
      if (cornerId !== hoveredIdRef.current) {
        hoveredIdRef.current = cornerId;
        setHoveredCornerId(cornerId);
        renderer.domElement.style.cursor = cornerId ? 'pointer' : 'grab';
        requestRender();
      }
    };

    const handlePointerLeave = () => {
      if (hoveredIdRef.current !== null) {
        hoveredIdRef.current = null;
        setHoveredCornerId(null);
        renderer.domElement.style.cursor = 'grab';
        requestRender();
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    // ResizeObserver for crisp responsive framing (re-fits overview on viewport resize)
    const resizeObserver = new ResizeObserver(() => {
      if (disposed) return;
      const w = Math.max(mount.clientWidth, 260);
      const h = Math.max(mount.clientHeight, 240);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (selectedIdRef.current === null && !transitionActive) {
        const fitted = getOverviewCameraPose(aspect);
        camera.position.set(...fitted.position);
        controls.target.set(...fitted.target);
        controls.update();
      }
      requestRender();
    });
    resizeObserver.observe(mount);

    // Initial render
    requestRender();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      bundle.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      canvasElRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (canvasElRef.current) {
      canvasElRef.current.setAttribute('aria-label', t.lemans3d.canvasAriaLabel);
    }
  }, [t.lemans3d.canvasAriaLabel]);

  const activeCorner = getCornerById(selectedCornerId);
  const calloutCorner = getCornerById(selectedCornerId ?? hoveredCornerId);
  const activeCornerCopy = activeCorner ? t.lemans3d.corners[activeCorner.id] : null;
  const calloutCornerCopy = calloutCorner ? t.lemans3d.corners[calloutCorner.id] : null;

  if (webglFailed) {
    return (
      <div className="relative h-[420px] sm:h-[470px] lg:h-[520px] bg-[#121215] border border-white/10 flex flex-col items-center justify-center p-8 text-center">
        <p className="font-display text-2xl text-[#D4AF37] mb-2">
          {t.lemans3d.webglFallbackTitle}
        </p>
        <p className="text-sm text-[#A1A1AA] max-w-md">
          {t.lemans3d.webglFallbackBody}
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-testid="lemans-3d-viewer"
      data-selected-corner={selectedCornerId ?? 'overview'}
      className="relative h-[430px] sm:h-[480px] lg:h-[520px] w-full bg-[#09090B] border border-white/10 overflow-hidden select-none"
    >
      {/* Dedicated isolated WebGL canvas container (zero sibling React HUD inside) */}
      <div ref={canvasMountRef} className="absolute inset-0" />

      {/* Minimal Top-Left Title Badge (Zero viewport occlusion) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-col gap-0.5 bg-[#09090B]/90 border border-[#D4AF37]/25 px-3.5 py-2">
        <div className="flex items-center gap-2">
          <Compass className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#E8CA6E]">
            {t.lemans3d.badgeTitle}
          </span>
        </div>
        <span className="text-[11px] text-[#A1A1AA]">
          {t.lemans3d.badgeHint}
        </span>
      </div>

      {/* Reset Overview Button (only shown when focused on a corner) */}
      {activeCorner && (
        <button
          type="button"
          onClick={() => selectCorner(null)}
          aria-label={t.lemans3d.overviewBtnAria}
          className="absolute top-4 right-4 z-10 inline-flex items-center gap-1.5 bg-[#09090B]/92 hover:bg-[#16161B] text-[#E8CA6E] border border-[#D4AF37]/35 px-3 py-2 text-xs font-medium transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.lemans3d.overviewBtnLabel}</span>
        </button>
      )}

      {/* Projected 3D Callout Tag anchored above hovered/selected corner */}
      {calloutCorner && projectedLabel.visible && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full bg-[#09090B]/95 border border-[#D4AF37]/65 px-2.5 py-1 shadow-lg"
          style={{
            left: `${Math.min(Math.max(projectedLabel.x, 86), 880)}px`,
            top: `${Math.max(projectedLabel.y - 10, 56)}px`,
          }}
        >
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-mono text-[10px] text-[#D4AF37]">
              {calloutCorner.number}
            </span>
            <span className="font-display text-sm font-semibold tracking-wide text-[#F4F3EF]">
              {calloutCornerCopy?.name ?? calloutCorner.name}
            </span>
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero side-panel clutter, solid rgba surface) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-1.5rem)] max-w-[740px] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-expanded={dockOpen}
          aria-label={dockOpen ? t.lemans3d.hideCornersAria : t.lemans3d.showCornersAria}
          className="inline-flex items-center gap-1.5 bg-[#0E0E12]/95 hover:bg-[#17171D] border border-b-0 border-white/15 px-3 py-1 text-[11px] font-medium text-[#D4D4D8] transition-colors cursor-pointer"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
              <span>{t.lemans3d.hideCornersLabel}</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
              <span>{t.lemans3d.exploreCornersLabel}</span>
            </>
          )}
        </button>

        {dockOpen && (
          <div className="w-full bg-[#0B0B0E]/96 border border-white/12 px-3.5 py-3 shadow-2xl">
            {activeCorner ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 mb-2.5 border-b border-white/10">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <span className="font-mono text-xs text-[#D4AF37]">
                      {t.lemans3d.turnPrefix} {activeCorner.number}
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="text-[11px] text-[#A1A1AA]">
                      {activeCornerCopy?.sector ?? activeCorner.sector} ·{' '}
                      {activeCornerCopy?.speedProfile ?? activeCorner.speedProfile}
                    </span>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#F4F3EF] leading-tight">
                    {activeCornerCopy?.name ?? activeCorner.name}
                  </h3>
                  <p className="text-xs text-[#A1A1AA] mt-0.5 line-clamp-2">
                    {activeCornerCopy?.description ?? activeCorner.description}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => selectCorner(getPrevCornerId(selectedCornerId))}
                    aria-label={t.lemans3d.prevCornerAria}
                    className="p-2 bg-[#141419] hover:bg-[#1E1E25] border border-white/12 text-[#F4F3EF] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => selectCorner(getNextCornerId(selectedCornerId))}
                    aria-label={t.lemans3d.nextCornerAria}
                    className="p-2 bg-[#141419] hover:bg-[#1E1E25] border border-white/12 text-[#F4F3EF] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 pb-2 mb-2 border-b border-white/10">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#F4F3EF]">
                    {t.lemans3d.overviewTitle}
                  </p>
                  <p className="hidden sm:block text-[11px] text-[#A1A1AA]">
                    {t.lemans3d.overviewHint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => selectCorner(LEMANS_CORNERS[0].id)}
                  className="shrink-0 px-2.5 py-1.5 bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/40 text-[11px] font-medium text-[#E8CA6E] transition-colors cursor-pointer"
                >
                  {t.lemans3d.startTourBtn}
                </button>
              </div>
            )}

            {/* Compact Scrollable Corner Index Selector */}
            <div
              role="tablist"
              aria-label={t.lemans3d.cornersTablistAria}
              className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
            >
              {LEMANS_CORNERS.map((corner) => {
                const isActive = selectedCornerId === corner.id;
                const cornerCopy = t.lemans3d.corners[corner.id];
                return (
                  <button
                    key={corner.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => selectCorner(corner.id)}
                    className={`shrink-0 px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#D4AF37] text-[#09090B] border-[#E8CA6E]'
                        : 'bg-[#121216] text-[#D4D4D8] border-white/10 hover:border-[#D4AF37]/45 hover:text-[#F4F3EF]'
                    }`}
                  >
                    <span className="font-mono mr-1 opacity-75">{corner.number}</span>
                    <span>{cornerCopy?.name ?? corner.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
