"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import * as THREE from "three";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { useWorkspace } from "@/context/WorkspaceContext";
import { CARD_DEFS, CARD_PX_H, CARD_PX_W, setCardFont } from "./cardScreens";
import "./intro.css";

type Rect = { x: number; y: number; w: number; h: number; vw: number; vh: number; c: number; r: number };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - (1 - t) ** 3;
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

const VS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FS = `uniform sampler2D map;uniform vec2 cover;uniform float aspect,ready,radius;varying vec2 vUv;
void main(){
  vec2 q=(abs(vUv-.5)-.5)*vec2(aspect,1.)+radius;
  float d=length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
  float px=fwidth(d),a=1.-smoothstep(-px,px,d);
  if(a<.01)discard;
  vec2 uv=vUv;if(!gl_FrontFacing)uv.x=1.-uv.x;
  vec3 c=mix(vec3(.075),texture2D(map,(uv-.5)*cover+.5).rgb,ready);
  float edge=smoothstep(-.012-px,-.012,d);
  gl_FragColor=vec4(mix(c,vec3(1.),edge*.1),a);
}`;

export function RibbonHero() {
  const rootRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<(() => void) | null>(null);
  const { authUserEmail } = useWorkspace();
  const ctaHref = authUserEmail ? "/dashboard" : "/login";

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const $ = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector("#vx-" + id) as T;

    const isMobile = window.matchMedia("(max-width: 768px), (pointer: coarse)").matches;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const html = document.documentElement;
    const prevBg = html.style.background;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    html.style.background = "#0a0a0b";
    window.scrollTo(0, 0);
    setCardFont(getComputedStyle(document.body).fontFamily);

    const stage = $("stage");
    const track = $("track");
    const statusEl = $("status");

    /* ---------- renderer ---------- */
    const canvas = $<HTMLCanvasElement>("gl");
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isMobile,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    const scene = new THREE.Scene();
    const FOV = 35;
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

    /* ---------- ribbon path ---------- */
    let PATH_L = 1;
    const SAMPLES = 1200;
    const pathP: THREE.Vector3[] = [];
    const pathT: THREE.Vector3[] = [];
    const PH0 = -1.5;
    const PH1 = Math.PI * 2 + 1.35;
    const buildPath = () => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 160; i++) {
        const t = i / 160;
        const ph = mix(PH0, PH1, t);
        const cs = Math.cos(ph);
        const u = 2 * t - 1;
        // a shallow arc close to the camera, then long runs far behind it
        const depth = cs > 0 ? 7.6 + 16.4 * cs ** 0.9 : 7.6 + 2.2 * cs;
        const edge = 0.84 + 0.5 * span(0.14 - t, 0, 0.14) + 0.8 * span(t, 0.84, 1);
        pts.push(
          new THREE.Vector3(
            edge * Math.sin(ph) * depth * 0.561,
            0.5 * Math.sign(u) * Math.abs(u) ** 1.4 * depth * 0.63,
            -depth
          )
        );
      }
      const path = new THREE.CatmullRomCurve3(pts, false, "centripetal");
      path.arcLengthDivisions = 1500;
      PATH_L = path.getLength();
      pathP.length = pathT.length = 0;
      for (let i = 0; i <= SAMPLES; i++) {
        const u = i / SAMPLES;
        pathP.push(path.getPointAt(u));
        pathT.push(path.getTangentAt(u));
      }
    };
    const at = (s: number, op: THREE.Vector3, ot: THREE.Vector3) => {
      const f = clamp(s / PATH_L) * SAMPLES;
      const i = Math.min(SAMPLES - 1, Math.floor(f));
      const k = f - i;
      op.lerpVectors(pathP[i], pathP[i + 1], k);
      ot.lerpVectors(pathT[i], pathT[i + 1], k).normalize();
    };

    /* ---------- cards (live canvas screens) ---------- */
    const CARD_W = 2.1, CARD_H = 1.32, GAP = 0.03, STEP = CARD_W + GAP;
    const NX = isMobile ? 16 : 28;
    const NY = isMobile ? 2 : 3;
    const texScale = isMobile ? 0.5 : 1;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const cards = CARD_DEFS.map((def, i) => {
      const cv = document.createElement("canvas");
      cv.width = Math.round(CARD_PX_W * texScale);
      cv.height = Math.round(CARD_PX_H * texScale);
      const ctx = cv.getContext("2d") as CanvasRenderingContext2D;
      ctx.setTransform(texScale, 0, 0, texScale, 0, 0);
      def.draw(ctx, 0);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.NoColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.anisotropy = isMobile ? Math.min(2, maxAniso) : maxAniso;
      const geo = new THREE.PlaneGeometry(1, 1, NX, NY);
      const mat = new THREE.ShaderMaterial({
        vertexShader: VS,
        fragmentShader: FS,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          map: { value: tex },
          cover: { value: new THREE.Vector2(1, 1) },
          aspect: { value: CARD_W / CARD_H },
          ready: { value: 1 },
          radius: { value: 0.018 },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      scene.add(mesh);
      return { i, title: def.title, def, ctx, tex, geo, mat, mesh, rect: null as Rect | null };
    });

    /* ---------- layout ---------- */
    const GZ = 8;
    let W = 1, H = 1, asp = 1, cols = 3, rows = 2, tanH = 0.3153;
    let lastW = 0, maxScroll = 1, forceRender = true;
    const resize = () => {
      W = Math.max(1, stage.clientWidth || innerWidth);
      H = Math.max(1, stage.clientHeight || innerHeight);
      asp = W / H;
      renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
      renderer.setSize(W, H, false);
      camera.aspect = asp;
      camera.fov = asp < 16 / 9 ? (Math.atan(0.561 / asp) * 360) / Math.PI : FOV;
      camera.updateProjectionMatrix();
      tanH = Math.tan((camera.fov * Math.PI) / 360);
      cols = asp < 0.9 ? 2 : 3;
      rows = asp < 0.9 ? 3 : 2;
      lastW = window.innerWidth;
      maxScroll = Math.max(1, track.offsetHeight - H);
      forceRender = true;
    };
    const onResize = () => {
      if (isMobile && Math.abs(window.innerWidth - lastW) < 2) return;
      resize();
    };
    addEventListener("resize", onResize);
    resize();
    buildPath();

    let fontsDone = false;
    document.fonts?.ready.then(() => {
      if (fontsDone) return;
      setCardFont(getComputedStyle(document.body).fontFamily);
      for (const c of cards) {
        c.ctx.setTransform(texScale, 0, 0, texScale, 0, 0);
        c.def.draw(c.ctx, 0);
        c.tex.needsUpdate = true;
      }
      forceRender = true;
    });

    const grid = (i: number): Rect => {
      const vh = 2 * GZ * tanH, vw = vh * asp, gw = vw * (cols === 3 ? 0.74 : 0.88), gap = gw * 0.017;
      const cw = (gw - gap * (cols - 1)) / cols, ch = cw / (CARD_W / CARD_H), gh = ch * rows + gap * 1.6 * (rows - 1);
      const c = i % cols, r = Math.floor(i / cols);
      return { x: -gw / 2 + cw / 2 + c * (cw + gap), y: gh / 2 - ch / 2 - r * (ch + gap * 1.6), w: cw, h: ch, vw, vh, c, r };
    };

    /* ---------- scroll & autoplay ---------- */
    const AUTO_DURATION = 6.2;
    const autoEase = (u: number) => mix(u, u * u * (3 - 2 * u), 0.35);
    let target = 0, p = 0;
    let autoPlaying = !prefersReduced;
    let autoElapsed = 0;

    const lockScroll = () => {
      html.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
      stage.setAttribute("data-playing", "true");
      if (statusEl) statusEl.textContent = "ข้ามอินโทร";
    };
    const unlockScroll = (jumpToEnd: boolean) => {
      html.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      stage.removeAttribute("data-playing");
      if (statusEl) statusEl.textContent = "เลื่อนขึ้นเพื่อย้อนดู";
      maxScroll = Math.max(1, track.offsetHeight - H);
      if (jumpToEnd) {
        window.scrollTo(0, maxScroll);
        target = 1;
        p = 1;
        forceRender = true;
      }
    };
    const finishAutoplay = () => {
      if (!autoPlaying && !prefersReduced) return;
      unlockScroll(true);
      autoPlaying = false;
      skipRef.current = null;
    };
    skipRef.current = () => {
      if (autoPlaying) finishAutoplay();
    };

    const readScroll = () => {
      if (autoPlaying) return;
      target = clamp(scrollY / maxScroll);
    };
    addEventListener("scroll", readScroll, { passive: true });
    if (autoPlaying) {
      lockScroll();
    } else {
      unlockScroll(true);
      skipRef.current = null;
    }

    /* ---------- pose ---------- */
    const op = new THREE.Vector3(), ot = new THREE.Vector3(), up = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), vp = new THREE.Vector3();
    const poseRibbon = (c: (typeof cards)[number], head: number) => {
      const pos = c.geo.attributes.position as THREE.BufferAttribute;
      const centre = head - c.i * STEP;
      const stride = NX + 1;
      for (let ix = 0; ix <= NX; ix++) {
        const lu = ix / NX - 0.5;
        at(centre + lu * CARD_W, op, ot);
        up.copy(Y).addScaledVector(ot, -Y.dot(ot)).normalize();
        for (let iy = 0; iy <= NY; iy++) {
          const lv = 0.5 - iy / NY;
          vp.copy(op).addScaledVector(up, lv * CARD_H);
          pos.setXYZ(iy * stride + ix, vp.x, vp.y, vp.z);
        }
      }
      pos.needsUpdate = true;
    };
    const poseGrid = (c: (typeof cards)[number], q: number) => {
      const g = grid(c.i);
      const pos = c.geo.attributes.position as THREE.BufferAttribute;
      const dx = (g.c - (cols - 1) / 2) * 1.2, dy = g.r < rows / 2 ? 1 : -1;
      const ox = dx * g.vw * 0.62 * (1 - q), oy = dy * g.vh * (g.c === 1 ? 0.95 : 0.34) * (1 - q), tilt = (1 - q) * 0.22 * (g.c - 1 || 0.5) * dy;
      const cs = Math.cos(tilt), sn = Math.sin(tilt);
      const stride = NX + 1;
      const zCurve = (1 - q) * 0.6;
      for (let ix = 0; ix <= NX; ix++) {
        const u = ix / NX;
        const x = (u - 0.5) * g.w;
        const z = -GZ - zCurve * Math.sin(u * Math.PI);
        for (let iy = 0; iy <= NY; iy++) {
          const y = (0.5 - iy / NY) * g.h;
          pos.setXYZ(iy * stride + ix, g.x + ox + x * cs - y * sn, g.y + oy + x * sn + y * cs, z);
        }
      }
      pos.needsUpdate = true;
      c.rect = g;
    };

    const l1 = $("l1"), l2 = $("l2"), cap = $("cap"), rule = $("rule"), cta = $("cta");
    const introEls = ["hint", "pager", "cross", "glow"].map((id) => $(id));
    const RIB_A = 0.14, RIB_B = 0.63;
    const render = () => {
      const pp = p;
      // headline runs right across the page in opposite directions
      const rise = 1 - out(span(pp, 0, 0.12));
      const run = mix(-50, 76, span(pp, 0, 0.58));
      const hlA = String(1 - span(pp, 0.56, 0.66));
      l1.style.transform = `translate3d(${run}vw,${rise * 34}vh,0)`;
      l2.style.transform = `translate3d(${-run}vw,${rise * 34}vh,0)`;
      l1.style.opacity = hlA;
      l2.style.opacity = hlA;
      cap.style.opacity = String(1 - span(pp, 0.52, 0.57));
      cap.style.transform = `translate(-50%,calc(-50% + ${rise * 34}vh))`;
      const intro = String(1 - span(pp, 0, 0.05));
      for (const el of introEls) el.style.opacity = intro;
      rule.style.transform = `scaleX(${ease(span(pp, 0.72, 0.86))})`;
      const ctaA = span(pp, 0.88, 0.96);
      cta.style.opacity = String(ctaA);
      cta.style.pointerEvents = ctaA > 0.5 ? "auto" : "none";
      cta.style.transform = `translate(-50%,${(1 - ctaA) * 14}px)`;
      // ribbon, then the grid
      const pr = span(pp, RIB_A, RIB_B), head = mix(0, PATH_L + cards.length * STEP, pr);
      for (const c of cards) {
        const s = head - c.i * STEP, end = PATH_L - CARD_W;
        if (s < end) {
          c.mesh.visible = s > CARD_W;
          c.rect = null;
          if (c.mesh.visible) poseRibbon(c, head);
        } else if (c.i < cols * rows) {
          // each card flies to its slot the moment it leaves the rail
          const st = mix(RIB_A, RIB_B, (end + c.i * STEP) / (PATH_L + cards.length * STEP));
          const q = out(span(pp, st, st + 0.13));
          c.mesh.visible = q > 0.001;
          if (c.mesh.visible) poseGrid(c, q);
        } else {
          c.mesh.visible = false;
          c.rect = null;
        }
      }
      renderer.render(scene, camera);
    };

    /* ---------- hover (desktop only) ---------- */
    const nameEl = $("name");
    const onMove = (e: PointerEvent) => {
      let hit: (typeof cards)[number] | null = null;
      if (p > 0.86) {
        const nx = e.clientX / W - 0.5, ny = 0.5 - e.clientY / H;
        for (const c of cards) {
          const g = c.rect;
          if (!g) continue;
          const x = nx * g.vw, y = ny * g.vh;
          if (Math.abs(x - g.x) < g.w / 2 && Math.abs(y - g.y) < g.h / 2) hit = c;
        }
      }
      nameEl.style.opacity = hit ? "1" : "0";
      if (hit) {
        nameEl.textContent = hit.title;
        nameEl.style.transform = `translate(${e.clientX + 14}px,${e.clientY + 16}px)`;
      }
    };
    if (!isMobile) stage.addEventListener("pointermove", onMove);

    /* ---------- loop ---------- */
    let raf = 0;
    const t0 = performance.now();
    let lastNow = t0;
    let lastDrawNow = 0;
    let drawCursor = 0;
    let lastRenderedP = -1;
    const drawInterval = isMobile ? 120 : 45;
    const loop = (now: number) => {
      const dt = Math.min(Math.max((now - lastNow) / 1000, 0.001), 0.05);
      lastNow = now;
      if (autoPlaying) {
        autoElapsed += dt;
        const u = clamp(autoElapsed / AUTO_DURATION, 0, 1);
        p = autoEase(u);
        target = p;
        if (u >= 1) {
          finishAutoplay();
        }
      } else {
        const alpha = 1 - Math.exp(-5.8 * dt);
        p += (target - p) * alpha;
        if (Math.abs(target - p) < 0.00005) p = target;
      }

      const isMoving = autoPlaying || Math.abs(target - p) > 0.006;
      let texDirty = false;
      if ((!isMobile || !isMoving) && now - lastDrawNow >= drawInterval) {
        const time = (now - t0) / 1000;
        for (let tries = 0; tries < cards.length; tries++) {
          const c = cards[drawCursor % cards.length];
          drawCursor++;
          if (c.mesh.visible) {
            c.def.draw(c.ctx, time);
            c.tex.needsUpdate = true;
            texDirty = true;
            lastDrawNow = now;
            break;
          }
        }
      }

      if (forceRender || texDirty || Math.abs(p - lastRenderedP) > 0.00002) {
        render();
        lastRenderedP = p;
        forceRender = false;
      }
      raf = requestAnimationFrame(loop);
    };
    loop(t0);

    return () => {
      fontsDone = true;
      cancelAnimationFrame(raf);
      removeEventListener("resize", onResize);
      removeEventListener("scroll", readScroll);
      if (!isMobile) stage.removeEventListener("pointermove", onMove);
      for (const c of cards) {
        c.geo.dispose();
        c.mat.dispose();
        c.tex.dispose();
      }
      renderer.dispose();
      html.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      html.style.background = prevBg;
      stage.removeAttribute("data-playing");
      skipRef.current = null;
    };
  }, []);

  const scrollByScreen = (dir: number) => {
    if (skipRef.current) return;
    window.scrollBy({ top: dir * window.innerHeight, behavior: "smooth" });
  };
  const scrollToEnd = () => {
    if (skipRef.current) {
      skipRef.current();
      return;
    }
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
  };

  return (
    <div className="vx" ref={rootRef}>
      <div className="vx-track" id="vx-track">
        <main className="vx-stage" id="vx-stage">
          <h1 className="vx-h1" aria-label="All work in one place">
            <div className="vx-hl" id="vx-l1" aria-hidden="true">
              <span>ALL WORK IN</span>
            </div>
            <div className="vx-hl" id="vx-l2" aria-hidden="true">
              <span>ONE PLACE</span>
            </div>
          </h1>
          <div id="vx-cap">รวมงาน แชท ไฟล์ และทีม ไว้ในที่เดียว</div>
          <div id="vx-glow" />
          <div id="vx-cross">
            <i>+</i>
          </div>
          <div id="vx-rule" />
          <canvas id="vx-gl" />
          <Link href={ctaHref} id="vx-hint">
            เริ่มสร้างทีมของคุณ <ArrowRight size={14} />
          </Link>
          <header className="vx-top">
            <Link href="/" className="vx-logo">
              <BrandMark size={34} className="rounded-lg ring-1 ring-white/15" />
              WORKSPACE
            </Link>
            <div id="vx-pager">
              <button type="button" aria-label="ย้อนกลับ" onClick={() => scrollByScreen(-1)}>
                <ArrowLeft size={14} />
              </button>
              <button type="button" aria-label="ถัดไป" onClick={() => scrollByScreen(1)}>
                <ArrowRight size={14} />
              </button>
            </div>
            <nav className="vx-acts">
              <Link href={ctaHref}>
                <i />
                {authUserEmail ? "เข้าสู่พื้นที่ทำงาน" : "เข้าสู่ระบบ"}
              </Link>
              <button type="button" className="vx-hide-sm" onClick={scrollToEnd}>
                ฟีเจอร์
                <em />
              </button>
            </nav>
          </header>
          <footer className="vx-bot">
            <p>ระบบจัดการงานสำหรับทีม มหาวิทยาลัย และบริษัท ติดตามงาน คุยงาน และเก็บไฟล์ได้ครบในที่เดียว</p>
            <div className="vx-mid">
              งาน<s>/</s>แชท<s>/</s>ไฟล์<s>/</s>AI
            </div>
            <button type="button" id="vx-status" className="vx-r" onClick={() => skipRef.current?.()}>
              ข้ามอินโทร
            </button>
          </footer>
          <Link href={ctaHref} id="vx-cta">
            เริ่มใช้งาน WORKSPACE <ArrowRight size={18} />
          </Link>
          <div id="vx-name" />
        </main>
      </div>
    </div>
  );
}
