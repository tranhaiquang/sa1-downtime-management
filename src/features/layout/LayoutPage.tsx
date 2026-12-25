import { useEffect, useMemo, useRef, useState } from 'react';
import type * as THREE from 'three';
import { Plus, RotateCw, Trash2 } from 'lucide-react';
import { plannedMinutesPerDay } from '../../domain/analytics';
import { isPlannedMode } from '../../domain/constants';
import { calcDurationMinutes } from '../../domain/duration';
import type { AppConfig, DowntimeRecord, LayoutItem } from '../../domain/types';
import type { Translations } from '../../i18n/translations';
import { Card, PageHeader } from '../../components/UiPrimitives';

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function LayoutPage({
  records,
  config,
  t,
  onSaveConfig,
}: {
  records: DowntimeRecord[];
  config: AppConfig;
  t: Translations;
  onSaveConfig: (next: AppConfig, patch: Record<string, unknown>) => Promise<void>;
}) {
  const ly = t.layout;
  const items = config.layout ?? [];
  const containerRef = useRef<HTMLDivElement>(null);
  const [edit, setEdit] = useState(false);
  const [selId, setSelId] = useState<string | null>(null);
  const [newCode, setNewCode] = useState('');
  const [redAt, setRedAt] = useState(10);
  const [err, setErr] = useState('');
  const camRef = useRef({ az: -0.7, pol: 0.95, dist: 36 });
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const editRef = useRef(edit);
  editRef.current = edit;
  const selRef = useRef(selId);
  selRef.current = selId;

  const dtByCode = useMemo(() => {
    const planned = plannedMinutesPerDay(config.shifts);
    const map = new Map<string, { minutes: number; days: Set<string> }>();
    for (const r of records) {
      if (r.deletedAt || isPlannedMode(r.md)) continue;
      for (const code of [r.m, r.l]) {
        if (!code) continue;
        const cur = map.get(code) ?? { minutes: 0, days: new Set<string>() };
        cur.minutes += calcDurationMinutes(r.s, r.e);
        if (r.d) cur.days.add(r.d);
        map.set(code, cur);
      }
    }
    const out = new Map<string, { minutes: number; pct: number }>();
    for (const [code, v] of map) {
      const denom = Math.max(1, planned * Math.max(1, v.days.size));
      out.set(code, { minutes: v.minutes, pct: Math.round((v.minutes / denom) * 1000) / 10 });
    }
    return out;
  }, [records, config.shifts]);

  const dtRef = useRef(dtByCode);
  dtRef.current = dtByCode;
  const redAtRef = useRef(redAt);
  redAtRef.current = redAt;

  const save = async (nextItems: LayoutItem[]) => {
    const next: AppConfig = { ...config, layout: nextItems };
    await onSaveConfig(next, { 'cfg|g': next });
  };

  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      let T: typeof import('three');
      try {
        T = await import('three');
      } catch {
        if (!cancelled) setErr('3D library failed to load');
        return;
      }
      const host = containerRef.current;
      if (!host || cancelled) return;

      const renderer = new T.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      host.appendChild(renderer.domElement);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.touchAction = 'none';

      const scene = new T.Scene();
      scene.background = new T.Color('#eceef2');
      const camera = new T.PerspectiveCamera(45, 1, 0.1, 500);
      scene.add(new T.AmbientLight(0xffffff, 0.9));
      const sun = new T.DirectionalLight(0xffffff, 1.4);
      sun.position.set(18, 30, 12);
      scene.add(sun);

      const floor = new T.Mesh(
        new T.PlaneGeometry(44, 28),
        new T.MeshStandardMaterial({ color: '#f8fafc' })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.name = 'floor';
      scene.add(floor);
      const grid = new T.GridHelper(44, 22, '#cbd5e1', '#e2e8f0');
      grid.position.y = 0.01;
      scene.add(grid);

      const group = new T.Group();
      scene.add(group);
      const rebuild = () => {
        while (group.children.length) {
          const c = group.children[0];
          group.remove(c);
          c.traverse((o) => {
            const mesh = o as THREE.Mesh;
            if (mesh.geometry) mesh.geometry.dispose();
            const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
            if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
            else mat?.dispose();
          });
        }
        for (const it of itemsRef.current) {
          const dt = dtRef.current.get(it.code);
          const pct = dt?.pct ?? 0;
          const mins = dt?.minutes ?? 0;
          const barH = Math.min(6, 0.3 + mins / 60);
          const barColor = pct >= redAtRef.current ? '#e11d48' : pct >= redAtRef.current / 2 ? '#f5a524' : '#0f766e';
          const body = new T.Mesh(
            new T.BoxGeometry(2.2, 1.1, 1.5),
            new T.MeshStandardMaterial({ color: selRef.current === it.id ? '#fde68a' : '#334155', roughness: 0.6 })
          );
          body.position.set(it.x, 0.55, it.z);
          body.rotation.y = (it.rot * Math.PI) / 180;
          body.userData.itemId = it.id;
          body.name = 'machine';
          const bar = new T.Mesh(
            new T.BoxGeometry(1.6, barH, 0.5),
            new T.MeshStandardMaterial({ color: barColor, roughness: 0.4 })
          );
          bar.position.set(it.x, 1.1 + barH / 2, it.z);
          bar.rotation.y = (it.rot * Math.PI) / 180;
          bar.userData.itemId = it.id;
          bar.name = 'machine';
          group.add(body, bar);
        }
      };
      rebuild();

      const resize = () => {
        const w = host.clientWidth || 800;
        const h = host.clientHeight || 520;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      const applyCam = () => {
        const { az, pol, dist } = camRef.current;
        camera.position.set(
          dist * Math.sin(pol) * Math.sin(az),
          dist * Math.cos(pol),
          dist * Math.sin(pol) * Math.cos(az)
        );
        camera.lookAt(0, 0, 0);
      };
      applyCam();

      const ray = new T.Raycaster();
      const ndc = new T.Vector2();
      const pick = (ev: PointerEvent): THREE.Object3D | null => {
        const rect = renderer.domElement.getBoundingClientRect();
        ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        const hits = ray.intersectObjects(group.children, false);
        return hits.length ? hits[0].object : null;
      };

      let dragMode: 'rotate' | 'move' | null = null;
      let lastX = 0, lastY = 0;
      let movedItem: LayoutItem | null = null;

      const onDown = (ev: PointerEvent) => {
        renderer.domElement.setPointerCapture(ev.pointerId);
        lastX = ev.clientX; lastY = ev.clientY;
        const hit = pick(ev);
        if (hit?.userData.itemId) {
          setSelId(String(hit.userData.itemId));
          if (editRef.current) {
            dragMode = 'move';
            movedItem = itemsRef.current.find((i) => i.id === hit.userData.itemId) ?? null;
            return;
          }
        } else {
          setSelId(null);
        }
        dragMode = 'rotate';
      };
      const onMove = (ev: PointerEvent) => {
        if (!dragMode) return;
        const dx = ev.clientX - lastX, dy = ev.clientY - lastY;
        lastX = ev.clientX; lastY = ev.clientY;
        if (dragMode === 'rotate') {
          camRef.current.az -= dx * 0.008;
          camRef.current.pol = Math.min(1.45, Math.max(0.12, camRef.current.pol - dy * 0.008));
        } else if (movedItem) {
          const rect = renderer.domElement.getBoundingClientRect();
          ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
          ray.setFromCamera(ndc, camera);
          const plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
          const pt = new T.Vector3();
          if (ray.ray.intersectPlane(plane, pt)) {
            movedItem = { ...movedItem, x: Math.round(pt.x * 2) / 2, z: Math.round(pt.z * 2) / 2 };
            const mi = movedItem;
            group.children.forEach((c) => {
              if (mi && c.userData.itemId === mi.id && c.name === 'machine') {
                const isBody = (c as THREE.Mesh).geometry.type === 'BoxGeometry' && ((c as THREE.Mesh).geometry as THREE.BoxGeometry).parameters.width > 2;
                c.position.set(mi.x, isBody ? 0.55 : c.position.y, mi.z);
              }
            });
          }
        }
        applyCam();
      };
      const onUp = () => {
        if (dragMode === 'move' && movedItem) {
          const finalItem = movedItem;
          void save(itemsRef.current.map((i) => (i.id === finalItem.id ? finalItem : i)));
        }
        dragMode = null;
        movedItem = null;
        rebuild();
      };
      const onWheel = (ev: WheelEvent) => {
        camRef.current.dist = Math.min(90, Math.max(10, camRef.current.dist + ev.deltaY * 0.05));
        applyCam();
      };

      renderer.domElement.addEventListener('pointerdown', onDown);
      renderer.domElement.addEventListener('pointermove', onMove);
      renderer.domElement.addEventListener('pointerup', onUp);
      renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

      let raf = 0;
      const loop = () => { renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
      loop();

      dispose = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onDown);
        renderer.domElement.removeEventListener('pointermove', onMove);
        renderer.domElement.removeEventListener('pointerup', onUp);
        renderer.domElement.removeEventListener('wheel', onWheel);
        renderer.dispose();
        host.removeChild(renderer.domElement);
      };
      (host as unknown as { __rebuild?: () => void }).__rebuild = rebuild;
    })();
    return () => { cancelled = true; dispose?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const host = containerRef.current as (HTMLDivElement & { __rebuild?: () => void }) | null;
    host?.__rebuild?.();
  }, [items, dtByCode, redAt, selId]);

  const viewBtn = (label: string, fn: () => void) => (
    <button type="button" onClick={fn} className="h-9 px-3 rounded-full bg-black/[0.05] text-sm font-medium text-[#18181b] dark:text-slate-100 hover:bg-black/[0.09] transition-colors">
      {label}
    </button>
  );

  const selected = items.find((i) => i.id === selId);
  const selDt = selected ? dtByCode.get(selected.code) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title={ly.title}
        subtitle={ly.subtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#18181b] dark:text-slate-100 h-9 px-3 rounded-full bg-black/[0.05] cursor-pointer">
              <input type="checkbox" checked={edit} onChange={(e) => setEdit(e.target.checked)} className="accent-[#0f766e] w-4 h-4" />
              {ly.edit}
            </label>
            {viewBtn(ly.rotate, () => { camRef.current.az -= Math.PI / 4; } )}
            {viewBtn(ly.top, () => { camRef.current.pol = 0.12; } )}
            {viewBtn(ly.persp, () => { camRef.current.pol = 0.95; camRef.current.az = -0.7; } )}
            {viewBtn(ly.fit, () => { camRef.current.dist = 36; camRef.current.pol = 0.95; } )}
          </div>
        }
      />

      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const code = newCode.trim();
              if (!code) return;
              const idx = items.length;
              const item: LayoutItem = { id: uid(), code, x: -16 + (idx % 8) * 4.5, z: Math.floor(idx / 8) * 5 - 6, rot: 0 };
              setSelId(item.id);
              setNewCode('');
              void save([...items, item]);
            }}
            className="flex items-end gap-2"
          >
            <label className="block text-xs font-medium text-[#52525b] dark:text-slate-400">
              {ly.addMachine}
              <input
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder={ly.namePh}
                className="mt-1 w-44 h-11 rounded-xl border border-[#d4d4d8] dark:border-slate-600 bg-white dark:bg-slate-900 px-3 text-sm text-[#18181b] dark:text-slate-100"
              />
            </label>
            <button type="submit" className="inline-flex items-center gap-1.5 h-11 rounded-xl bg-[#0f766e] hover:bg-[#115e59] px-4 text-sm font-semibold text-white">
              <Plus className="w-4 h-4" aria-hidden="true" /> {ly.addMachine}
            </button>
          </form>

          <label className="block text-xs font-medium text-[#52525b] dark:text-slate-400">
            {ly.redAt}
            <input
              type="number" min={0} max={100} value={redAt}
              onChange={(e) => setRedAt(Number(e.target.value))}
              className="mt-1 w-24 h-11 rounded-xl border border-[#d4d4d8] dark:border-slate-600 bg-white dark:bg-slate-900 px-3 text-sm tabular-nums text-[#18181b] dark:text-slate-100"
            />
          </label>

          <button
            type="button"
            onClick={() =>
              void save(items.map((it, i) => ({ ...it, x: -16 + (i % 8) * 4.5, z: Math.floor(i / 8) * 5 - 6 })))
            }
            className="inline-flex items-center gap-1.5 h-11 rounded-xl border border-[#d4d4d8] dark:border-slate-600 px-4 text-sm font-medium text-[#18181b] dark:text-slate-100"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" /> {ly.reset}
          </button>

          {selected && (
            <button
              type="button"
              onClick={() => { void save(items.filter((i) => i.id !== selected.id)); setSelId(null); }}
              className="inline-flex items-center gap-1.5 h-11 rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 px-4 text-sm font-medium text-rose-700 dark:text-rose-300"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" /> {ly.deleteItem}: {selected.code}
            </button>
          )}
        </div>

        <p className="text-xs text-[#71717a] mt-3">
          {ly.selectHint}
          {selected && (
            <span className="font-semibold text-[#18181b] dark:text-slate-100 tabular-nums">
              {' '}· {selected.code}: {selDt ? `${selDt.minutes} ${t.common.minutes} · ${selDt.pct}%` : `0 ${t.common.minutes}`}
            </span>
          )}
        </p>

        {err && <p className="text-sm text-rose-600 mt-2">{err}</p>}
        {items.length === 0 && <p className="text-sm text-[#71717a] py-4">{ly.empty}</p>}

        <div
          ref={containerRef}
          className="mt-3 w-full h-[520px] rounded-[14px] overflow-hidden border border-[#e4e4e7] dark:border-slate-700 bg-[#eceef2]"
          aria-label={ly.title}
        />
      </Card>
    </div>
  );
}
