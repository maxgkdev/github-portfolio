import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  EDGE_ORIGIN,
  EDGE_POPS,
  generateLandPoints,
  getMidpointLatLon,
  getRotationForLatLon,
  latLonToVec3,
} from "@/lib/worldGeo";

interface HeroGlobeSceneProps {
  focusedPopId: string | null;
  introReady: boolean;
  scrollProgressRef: React.MutableRefObject<number>;
}

const GLOBE_RADIUS = 2.04;
const LAND_RADIUS = 2.082;
const PIN_RADIUS = 2.095;

const LABEL_OFFSETS: Record<string, [number, number]> = {
  "eu-south-2": [-50, -145],
  "eu-central-1": [12, -110],
  "eu-west-2": [-115, -140],
  "us-east-1": [-50, -155],
  "sa-east-1": [-50, 35],
  "ap-southeast-1": [-50, -145],
  "ap-northeast-1": [-50, -150],
};

function getIsDark() {
  return (
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark")
  );
}

function shortestAngleDelta(from: number, to: number) {
  const twoPi = Math.PI * 2;
  return ((((to - from) % twoPi) + twoPi * 1.5) % twoPi) - Math.PI;
}

function buildGreatCircleArc(
  latA: number,
  lonA: number,
  latB: number,
  lonB: number,
  baseRadius: number,
  segments = 48
) {
  const aRaw = latLonToVec3(latA, lonA, 1);
  const bRaw = latLonToVec3(latB, lonB, 1);
  const vA = new THREE.Vector3(aRaw.x, aRaw.y, aRaw.z).normalize();
  const vB = new THREE.Vector3(bRaw.x, bRaw.y, bRaw.z).normalize();
  const angle = Math.acos(THREE.MathUtils.clamp(vA.dot(vB), -1, 1));
  const arcLift = 0.24 + (angle / Math.PI) * 0.92;

  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = new THREE.Vector3();
    if (angle < 0.001) {
      p.copy(vA);
    } else {
      const sinA = Math.sin(angle);
      const wA = Math.sin((1 - t) * angle) / sinA;
      const wB = Math.sin(t * angle) / sinA;
      p.addScaledVector(vA, wA).addScaledVector(vB, wB).normalize();
    }
    const r = baseRadius + Math.sin(t * Math.PI) * arcLift;
    p.multiplyScalar(r);
    pts.push(p);
  }
  return new THREE.CatmullRomCurve3(pts);
}

export function HeroGlobeScene({
  focusedPopId,
  introReady,
  scrollProgressRef,
}: HeroGlobeSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const focusedRef = useRef<string | null>(focusedPopId);
  const introReadyRef = useRef(introReady);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    focusedRef.current = focusedPopId;
  }, [focusedPopId]);

  useEffect(() => {
    introReadyRef.current = introReady;
  }, [introReady]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    const initW = Math.max(container.clientWidth, 1);
    const initH = Math.max(container.clientHeight, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.1, 60);
    camera.position.set(0, 0, prefersReducedMotion ? 7.85 : 9.8);

    const globeGroup = new THREE.Group();
    const originRot = getRotationForLatLon(EDGE_ORIGIN.lat - 10, EDGE_ORIGIN.lon + 6);
    globeGroup.rotation.x = originRot.rotX;
    globeGroup.rotation.y = originRot.rotY;
    scene.add(globeGroup);

    const dark0 = getIsDark();
    let isDark = dark0;

    // 1. Fresnel-shaded Ocean Core Sphere (blocks back-hemisphere dot clutter)
    const oceanGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 64);
    const oceanMat = new THREE.ShaderMaterial({
      uniforms: {
        uCore: { value: new THREE.Color(dark0 ? 0x0e0f13 : 0xf6f7f9) },
        uRim: { value: new THREE.Color(dark0 ? 0x38bdf8 : 0xcbd5e1) },
        uRimStrength: { value: dark0 ? 0.24 : 0.42 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uCore;
        uniform vec3 uRim;
        uniform float uRimStrength;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 n = normalize(vNormal);
          vec3 v = normalize(vViewPos);
          float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.8);
          vec3 color = mix(uCore, uRim, fresnel * uRimStrength);
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    globeGroup.add(oceanMesh);

    // 2. Subtle Outer Atmospheric Rim Ring
    const haloGeo = new THREE.SphereGeometry(GLOBE_RADIUS + 0.14, 48, 48);
    const haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      uniforms: {
        uColor: { value: new THREE.Color(dark0 ? 0x38bdf8 : 0x94a3b8) },
        uOpacity: { value: dark0 ? 0.16 : 0.12 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          float rim = pow(max(0.68 - dot(normalize(vNormal), normalize(vViewPos)), 0.0), 3.0);
          gl_FragColor = vec4(uColor, rim * uOpacity);
        }
      `,
    });
    globeGroup.add(new THREE.Mesh(haloGeo, haloMat));

    // 3. Whisper-quiet Architectural Graticule Lines
    const gratMat = new THREE.LineBasicMaterial({
      color: dark0 ? 0x3f3f46 : 0xd4d4d8,
      transparent: true,
      opacity: dark0 ? 0.34 : 0.42,
    });
    const gratR = GLOBE_RADIUS + 0.012;

    // Latitude parallels
    [-60, -30, 0, 30, 60].forEach((lat) => {
      const pts: THREE.Vector3[] = [];
      for (let lon = -180; lon <= 180; lon += 4) {
        const p = latLonToVec3(lat, lon, gratR);
        pts.push(new THREE.Vector3(p.x, p.y, p.z));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      globeGroup.add(new THREE.Line(g, gratMat));
    });

    // Longitude meridians
    for (let lon = -180; lon < 180; lon += 30) {
      const pts: THREE.Vector3[] = [];
      for (let lat = -84; lat <= 84; lat += 4) {
        const p = latLonToVec3(lat, lon, gratR);
        pts.push(new THREE.Vector3(p.x, p.y, p.z));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      globeGroup.add(new THREE.Line(g, gratMat));
    }

    // 4. Crisp Antialiased Dot-Matrix Continents
    const landPositions = generateLandPoints(6200, LAND_RADIUS);
    const landGeo = new THREE.BufferGeometry();
    landGeo.setAttribute("position", new THREE.BufferAttribute(landPositions, 3));

    const landMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColor: { value: new THREE.Color(dark0 ? 0xd4d4d8 : 0x3f3f46) },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uSize: { value: 21.0 },
      },
      vertexShader: `
        uniform float uPixelRatio;
        uniform float uSize;
        varying float vFacing;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vec3 worldNormal = normalize(mat3(modelViewMatrix) * normalize(position));
          vec3 viewDir = normalize(-mvPos.xyz);
          vFacing = clamp(dot(worldNormal, viewDir), 0.0, 1.0);
          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = uSize * uPixelRatio * (1.0 / max(-mvPos.z, 1.0));
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vFacing;
        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          float alpha = smoothstep(0.5, 0.28, dist);
          if (alpha < 0.02) discard;
          float shade = mix(0.22, 0.92, pow(vFacing, 0.75));
          gl_FragColor = vec4(uColor, alpha * shade);
        }
      `,
    });
    const landPoints = new THREE.Points(landGeo, landMat);
    globeGroup.add(landPoints);

    // 5. Madrid Origin Beacon (eu-south-2) + Tangent Pulse Rings
    const originPosRaw = latLonToVec3(EDGE_ORIGIN.lat, EDGE_ORIGIN.lon, PIN_RADIUS);
    const originPos = new THREE.Vector3(originPosRaw.x, originPosRaw.y, originPosRaw.z);
    const originNormal = originPos.clone().normalize();

    const originCoreMat = new THREE.MeshBasicMaterial({
      color: dark0 ? 0xf97316 : 0xea580c,
    });
    const originCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 16, 16),
      originCoreMat
    );
    originCore.position.copy(originPos);
    globeGroup.add(originCore);

    const pulseRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
    const pulseGeo = new THREE.RingGeometry(0.09, 0.118, 32);
    const upVec = new THREE.Vector3(0, 0, 1);

    for (let i = 0; i < 2; i++) {
      const pMat = new THREE.MeshBasicMaterial({
        color: dark0 ? 0xf97316 : 0xea580c,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(pulseGeo, pMat);
      ring.position.copy(originPos.clone().multiplyScalar(1.003));
      ring.quaternion.setFromUnitVectors(upVec, originNormal);
      globeGroup.add(ring);
      pulseRings.push({ mesh: ring, mat: pMat, phase: i * 0.5 });
    }

    // 6. Edge PoP Markers, Curved Great-Circle Arcs, and Traveling Packets
    interface ArcVisual {
      id: string;
      featured: boolean;
      tubeMat: THREE.MeshBasicMaterial;
      pinMat: THREE.MeshBasicMaterial;
      pinMesh: THREE.Mesh;
      pinPos: THREE.Vector3;
      curve: THREE.CatmullRomCurve3;
      packets: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; speed: number; offset: number }[];
    }

    const packetGeo = new THREE.SphereGeometry(0.036, 10, 10);
    const arcs: ArcVisual[] = [];

    EDGE_POPS.forEach((pop, idx) => {
      const pRaw = latLonToVec3(pop.lat, pop.lon, PIN_RADIUS);
      const pinPos = new THREE.Vector3(pRaw.x, pRaw.y, pRaw.z);

      const pinMat = new THREE.MeshBasicMaterial({
        color: dark0 ? 0x38bdf8 : 0x0284c7,
      });
      const pinMesh = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), pinMat);
      pinMesh.position.copy(pinPos);
      globeGroup.add(pinMesh);

      const curve = buildGreatCircleArc(
        pop.lat,
        pop.lon,
        EDGE_ORIGIN.lat,
        EDGE_ORIGIN.lon,
        PIN_RADIUS,
        48
      );
      const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.011, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: dark0 ? 0x38bdf8 : 0x0284c7,
        transparent: true,
        opacity: dark0 ? 0.45 : 0.36,
      });
      globeGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

      const packets: ArcVisual["packets"] = [];
      for (let k = 0; k < 2; k++) {
        const pktMat = new THREE.MeshBasicMaterial({
          color: dark0 ? 0xf97316 : 0xea580c,
          transparent: true,
          opacity: 0.95,
        });
        const pktMesh = new THREE.Mesh(packetGeo, pktMat);
        globeGroup.add(pktMesh);
        packets.push({
          mesh: pktMesh,
          mat: pktMat,
          speed: 0.24 + (idx % 3) * 0.05,
          offset: k * 0.5 + idx * 0.14,
        });
      }

      arcs.push({
        id: pop.id,
        featured: Boolean(pop.featured),
        tubeMat,
        pinMat,
        pinMesh,
        pinPos,
        curve,
        packets,
      });
    });

    // Dynamic Light / Dark theme synchronization
    const syncTheme = () => {
      const dark = getIsDark();
      isDark = dark;
      oceanMat.uniforms.uCore.value.setHex(dark ? 0x0e0f13 : 0xf6f7f9);
      oceanMat.uniforms.uRim.value.setHex(dark ? 0x38bdf8 : 0xcbd5e1);
      oceanMat.uniforms.uRimStrength.value = dark ? 0.24 : 0.42;
      haloMat.uniforms.uColor.value.setHex(dark ? 0x38bdf8 : 0x94a3b8);
      haloMat.uniforms.uOpacity.value = dark ? 0.16 : 0.12;
      gratMat.color.setHex(dark ? 0x3f3f46 : 0xd4d4d8);
      gratMat.opacity = dark ? 0.34 : 0.42;
      landMat.uniforms.uColor.value.setHex(dark ? 0xd4d4d8 : 0x3f3f46);
      originCoreMat.color.setHex(dark ? 0xf97316 : 0xea580c);
      pulseRings.forEach((p) => p.mat.color.setHex(dark ? 0xf97316 : 0xea580c));
      arcs.forEach((a) => {
        a.pinMat.color.setHex(dark ? 0x38bdf8 : 0x0284c7);
        a.packets.forEach((pkt) => pkt.mat.color.setHex(dark ? 0xf97316 : 0xea580c));
      });
    };

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    // Tactile Drag-to-Orbit Physics
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let velX = 0;
    let velY = 0;
    let userOrbited = false;
    let lastFocusedId: string | null = null;
    let targetRotX: number | null = null;
    let targetRotY: number | null = null;

    const onPointerDown = (e: PointerEvent) => {
      // Allow vertical touch scrolling on phones/tablets instead of trapping gestures
      if (e.pointerType === "touch") return;
      isDragging = true;
      userOrbited = true;
      targetRotX = null;
      targetRotY = null;
      lastX = e.clientX;
      lastY = e.clientY;
      velX = 0;
      velY = 0;
      container.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = dx * 0.0065;
      velX = dy * 0.0052;
      globeGroup.rotation.y += velY;
      globeGroup.rotation.x = THREE.MathUtils.clamp(
        globeGroup.rotation.x + velX,
        -0.82,
        0.82
      );
    };
    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      try {
        container.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
    };

    container.addEventListener("pointerdown", onPointerDown);
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerup", onPointerUp);
    container.addEventListener("pointercancel", onPointerUp);

    // ResizeObserver for crisp responsive aspect & DPR
    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h);
      landMat.uniforms.uPixelRatio.value = dpr;
    });
    resizeObserver.observe(container);

    // Pause render loop offscreen
    let inView = true;
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(container);

    // Helper projecting 3D local sphere point -> 2D overlay pixel coordinates
    const tmpWorld = new THREE.Vector3();
    const tmpProj = new THREE.Vector3();
    const tmpNormal = new THREE.Vector3();
    const tmpToCam = new THREE.Vector3();
    const tmpScale = new THREE.Vector3();

    const updateLabelDOM = (
      id: string,
      localPos: THREE.Vector3,
      width: number,
      height: number,
      hiddenByDefault: boolean,
      alwaysDimmed: boolean,
      isProminent: boolean
    ) => {
      const el = labelRefs.current[id];
      if (!el) return;
      if (hiddenByDefault && !isProminent) {
        el.style.opacity = "0";
        return;
      }
      tmpWorld.copy(localPos).applyMatrix4(globeGroup.matrixWorld);
      tmpNormal.copy(tmpWorld).normalize();
      tmpToCam.subVectors(camera.position, tmpWorld).normalize();
      const facing = tmpNormal.dot(tmpToCam);

      if (facing < 0.14) {
        el.style.opacity = "0";
        return;
      }

      tmpProj.copy(tmpWorld).project(camera);
      const x = (tmpProj.x * 0.5 + 0.5) * width;
      const y = (-tmpProj.y * 0.5 + 0.5) * height;
      const baseAlpha = THREE.MathUtils.smoothstep(facing, 0.14, 0.42);
      const finalAlpha = alwaysDimmed ? baseAlpha * 0.18 : baseAlpha;
      const [ox, oy] = LABEL_OFFSETS[id] ?? [-50, -145];

      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(${ox}%, ${oy}%)`;
      el.style.opacity = String(isProminent ? Math.max(finalAlpha, facing > 0.08 ? 0.96 : 0) : finalAlpha);
      el.style.zIndex = isProminent ? "20" : "10";
    };

    let rafId = 0;
    let prevTime = performance.now();
    let elapsed = 0;
    let cameraZ = prefersReducedMotion ? 7.85 : 9.8;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.max(0, Math.min((now - prevTime) / 1000, 0.05));
      prevTime = now;
      if (!inView) return;

      if (!prefersReducedMotion) elapsed += dt;

      const dark = isDark;
      const focused = focusedRef.current;
      const ready = introReadyRef.current || prefersReducedMotion;
      const scrollP = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);

      // Update orbit target whenever user picks a route pill
      if (focused !== lastFocusedId) {
        lastFocusedId = focused;
        userOrbited = false;
        if (focused) {
          const pop = EDGE_POPS.find((p) => p.id === focused);
          if (pop) {
            const mid = getMidpointLatLon(
              EDGE_ORIGIN.lat,
              EDGE_ORIGIN.lon,
              pop.lat,
              pop.lon
            );
            const r = getRotationForLatLon(mid.lat, mid.lon);
            targetRotX = r.rotX;
            targetRotY = r.rotY;
          }
        } else {
          const r = getRotationForLatLon(EDGE_ORIGIN.lat - 10, EDGE_ORIGIN.lon + 6);
          targetRotX = r.rotX;
          targetRotY = r.rotY;
        }
      }

      // Smooth intro camera zoom-in & scroll pullback
      const goalZ = (ready ? 7.85 : 9.8) + scrollP * 0.9;
      cameraZ = THREE.MathUtils.lerp(cameraZ, goalZ, Math.min(dt * 3.6, 1));
      camera.position.z = cameraZ;

      // Apply drag inertia, route focus easing, or calm idle auto-spin
      if (!isDragging) {
        if (targetRotX !== null && targetRotY !== null) {
          const dy = shortestAngleDelta(globeGroup.rotation.y, targetRotY);
          globeGroup.rotation.y += dy * Math.min(dt * 4.5, 1);
          globeGroup.rotation.x = THREE.MathUtils.lerp(
            globeGroup.rotation.x,
            targetRotX,
            Math.min(dt * 4.5, 1)
          );
          if (
            Math.abs(dy) < 0.008 &&
            Math.abs(globeGroup.rotation.x - targetRotX) < 0.008
          ) {
            targetRotX = null;
            targetRotY = null;
          }
        } else if (Math.abs(velX) > 0.0002 || Math.abs(velY) > 0.0002) {
          globeGroup.rotation.y += velY;
          globeGroup.rotation.x = THREE.MathUtils.clamp(
            globeGroup.rotation.x + velX,
            -0.82,
            0.82
          );
          velY *= 0.93;
          velX *= 0.9;
        } else if (!focused && !userOrbited && !prefersReducedMotion) {
          globeGroup.rotation.y += dt * 0.075;
        }
      }

      // Update expanding pulse rings on Madrid origin
      pulseRings.forEach((p) => {
        const cycle = (elapsed * 0.65 + p.phase) % 1;
        const scale = 0.9 + cycle * 2.6;
        p.mesh.scale.set(scale, scale, 1);
        p.mat.opacity = (1 - cycle) * 0.68;
      });

      // Animate glowing traffic arcs & packets
      arcs.forEach((a) => {
        const isSelected = focused === a.id;
        const isDimmed = focused !== null && !isSelected;

        const targetOpacity = isSelected ? 0.95 : isDimmed ? 0.14 : dark ? 0.48 : 0.36;
        a.tubeMat.opacity = THREE.MathUtils.lerp(a.tubeMat.opacity, targetOpacity, Math.min(dt * 6, 1));
        a.tubeMat.color.setHex(
          isSelected ? (dark ? 0xf97316 : 0xea580c) : dark ? 0x38bdf8 : 0x0284c7
        );

        const pinScale = isSelected ? 1.45 : isDimmed ? 0.78 : 1.0;
        tmpScale.set(pinScale, pinScale, pinScale);
        a.pinMesh.scale.lerp(tmpScale, Math.min(dt * 6, 1));

        a.packets.forEach((pkt) => {
          const t = (((elapsed * pkt.speed + pkt.offset) % 1) + 1) % 1;
          a.curve.getPointAt(t, pkt.mesh.position);
          pkt.mat.opacity = isDimmed ? 0.18 : 0.96;
        });
      });

      globeGroup.updateMatrixWorld();
      renderer.render(scene, camera);

      // Update crisp HTML projected pins (zero React re-renders)
      const w = container.clientWidth;
      const h = container.clientHeight;
      updateLabelDOM(EDGE_ORIGIN.id, originPos, w, h, false, false, true);
      arcs.forEach((a) => {
        const isSelected = focused === a.id;
        const isDimmed = focused !== null && !isSelected;
        const hideWhenUnfocused = !a.featured;
        updateLabelDOM(a.id, a.pinPos, w, h, hideWhenUnfocused, isDimmed, isSelected);
      });
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      resizeObserver.disconnect();
      io.disconnect();
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("pointercancel", onPointerUp);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });

      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgressRef]);

  if (webglFailed) {
    return (
      <div className="flex h-full w-full items-center justify-center p-6">
        <svg viewBox="0 0 320 320" className="h-64 w-64" fill="none" aria-label="Global edge network centered on eu-south-2 Madrid">
          <circle cx="160" cy="160" r="118" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.5" />
          <ellipse cx="160" cy="160" rx="118" ry="44" stroke="currentColor" strokeOpacity="0.14" />
          <ellipse cx="160" cy="160" rx="52" ry="118" stroke="currentColor" strokeOpacity="0.14" />
          <path d="M 86 124 Q 130 92 172 122" stroke="#ea580c" strokeWidth="1.8" strokeDasharray="4 4" className="flow-path" />
          <path d="M 172 122 Q 214 96 244 134" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="4 4" className="flow-path" />
          <circle cx="172" cy="122" r="6" fill="#ea580c" />
          <text x="172" y="109" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="currentColor">eu-south-2</text>
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full touch-pan-y select-none sm:cursor-grab sm:active:cursor-grabbing"
      aria-label="Interactive 3D CloudFront edge network globe centered on Madrid eu-south-2"
    >
      {/* Projected HTML Region Labels (updated directly via RAF transforms) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          ref={(el) => {
            labelRefs.current[EDGE_ORIGIN.id] = el;
          }}
          className="absolute left-0 top-0 opacity-0 will-change-transform"
        >
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-orange-500/40 bg-background/90 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-foreground shadow-sm backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-cloud-amber" aria-hidden="true" />
            <span>{EDGE_ORIGIN.region}</span>
            <span className="font-normal text-muted-foreground">Madrid</span>
          </span>
        </div>

        {EDGE_POPS.map((pop) => (
          <div
            key={pop.id}
            ref={(el) => {
              labelRefs.current[pop.id] = el;
            }}
            className="absolute left-0 top-0 opacity-0 will-change-transform"
          >
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-[2px] border border-border/90 bg-background/85 px-2 py-0.5 font-mono text-[9.5px] font-medium text-foreground shadow-xs backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-500" aria-hidden="true" />
              <span>{pop.city}</span>
              <span className="text-muted-foreground">{pop.latencyMs}ms</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
