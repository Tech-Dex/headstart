<!-- PROTOTYPE, throwaway: how far should the cheekbone stand out, and do its marks read well? -->
<script lang="ts">
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
	import { Line2 } from 'three/addons/lines/Line2.js';
	import { LineGeometry } from 'three/addons/lines/LineGeometry.js';

	type Vec3 = [number, number, number];
	type Group = 'soft' | 'bone' | 'loomis' | 'reilly';
	const VARIANTS = [
		{ key: 'now', name: 'Now (hard side, no cheekbone)', soft: false, bump: 0 },
		{ key: 'A', name: 'A: soft side, 0.03 R', soft: true, bump: 0.03 },
		{ key: 'B', name: 'B: soft side, 0.05 R', soft: true, bump: 0.05 },
		{ key: 'C', name: 'C: soft side, 0.08 R', soft: true, bump: 0.08 }
	];
	const COLOURS: Record<Group, string> = { soft: '#1d6fd1', bone: '#d1451d', loomis: '#7a2fb5', reilly: '#0a8a5f' };
	const query = new URLSearchParams(globalThis.location?.search);
	let variant = $state(query.get('variant') ?? 'all');
	let yaw = $state(Number(query.get('yaw') ?? 45));
	let up = $state(Number(query.get('up') ?? 0));
	let light = $state(Number(query.get('light') ?? -50));
	let form = $state(query.get('form') ?? 'ears-inside');
	let groups = $state((query.get('lines') ?? '').split(',').filter(Boolean) as Group[]);
	let ready = $state(0);
	let canvas: HTMLCanvasElement;
	const shown = $derived(variant === 'all' ? VARIANTS : VARIANTS.filter(({ key }) => key === variant));

	type Head = { group: THREE.Group; marks: Record<Group, THREE.Group> };
	const heads: Record<string, Head> = {};
	const materials = Object.fromEntries(
		Object.entries(COLOURS).map(([k, color]) => [k, new LineMaterial({ color, linewidth: 3 })])
	) as Record<Group, LineMaterial>;
	const skin = new THREE.MeshLambertMaterial({ color: '#dfe3ea' });
	const rim = new THREE.MeshBasicMaterial({ color: '#17324d', side: THREE.BackSide });

	function load(v: (typeof VARIANTS)[number], which: string) {
		const id = `${v.key}/${which}`;
		if (heads[id]) return;
		const worker = new Worker(new URL('./cheek.worker.ts', import.meta.url), { type: 'module' });
		worker.onerror = (e) => console.error('worker', e.message);
		worker.onmessage = ({ data }) => {
			const geometry = new THREE.BufferGeometry();
			geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
			geometry.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
			geometry.setIndex(new THREE.BufferAttribute(data.index, 1));
			const fat = geometry.clone();
			const at = fat.getAttribute('position');
			for (let i = 0; i < at.count; i++)
				at.setXYZ(i, at.getX(i) + 0.012 * data.normals[3 * i], at.getY(i) + 0.012 * data.normals[3 * i + 1], at.getZ(i) + 0.012 * data.normals[3 * i + 2]);
			const group = new THREE.Group();
			group.add(new THREE.Mesh(geometry, skin), new THREE.Mesh(fat, rim));
			const marks = {} as Head['marks'];
			for (const name of Object.keys(COLOURS) as Group[]) {
				const holder = (marks[name] = new THREE.Group());
				for (const side of [1, -1]) {
					for (const line of data.lines[name] as Vec3[][])
						holder.add(new Line2(new LineGeometry().setPositions(line.flatMap(([x, y, z]) => [side * x, y, z])), materials[name]));
					for (const [x, y, z] of data.dots[name] as Vec3[]) {
						const dot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), new THREE.MeshBasicMaterial({ color: COLOURS[name] }));
						dot.position.set(side * x, y, z);
						holder.add(dot);
					}
				}
				group.add(holder);
			}
			heads[id] = { group, marks };
			ready++;
			worker.terminate();
		};
		worker.postMessage({ soft: v.soft, bump: v.bump, form: which });
	}

	let draw = $state<() => void>();
	onMount(() => {
		const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
		renderer.setPixelRatio(devicePixelRatio);
		renderer.setClearColor('#ffffff');
		const camera = new THREE.OrthographicCamera();
		draw = () => {
			const [w, h] = [canvas.clientWidth, canvas.clientHeight];
			renderer.setSize(w, h, false);
			renderer.setScissorTest(true);
			const columns = shown.length > 1 ? (w > 1000 ? 4 : 2) : 1;
			const rows = Math.ceil(shown.length / columns);
			const [cw, ch] = [w / columns, h / rows];
			shown.forEach((v, i) => {
				const [x, y] = [(i % columns) * cw, h - ch * (1 + Math.floor(i / columns))];
				renderer.setViewport(x, y, cw, ch);
				renderer.setScissor(x, y, cw, ch);
				const scene = new THREE.Scene();
				const lamp = new THREE.DirectionalLight(undefined, 2.4);
				const turn = (light * Math.PI) / 180;
				lamp.position.set(3 * Math.sin(turn), 1.6, 3 * Math.cos(turn));
				scene.add(new THREE.AmbientLight(undefined, 0.9), lamp);
				const head = heads[`${v.key}/${form}`];
				if (head) {
					head.group.rotation.set((-up * Math.PI) / 180, (yaw * Math.PI) / 180, 0, 'XYZ');
					for (const name of Object.keys(COLOURS) as Group[]) head.marks[name].visible = groups.includes(name);
					scene.add(head.group);
				}
				const size = Math.max(1.35, (1.42 * ch) / cw);
				camera.left = (-size * cw) / ch;
				camera.right = -camera.left;
				camera.top = size - 0.16;
				camera.bottom = -size - 0.16;
				camera.position.set(0, 0, 5);
				camera.updateProjectionMatrix();
				renderer.render(scene, camera);
			});
		};
		const resize = new ResizeObserver(() => draw?.());
		resize.observe(canvas);
		return () => resize.disconnect();
	});
	$effect(() => VARIANTS.forEach((v) => load(v, form)));
	$effect(() => {
		void [ready, yaw, up, light, form, groups.length, shown];
		draw?.();
	});
	function drag(e: PointerEvent) {
		if (!e.buttons) return;
		yaw = Math.max(-180, Math.min(180, yaw + e.movementX / 2));
		up = Math.max(-60, Math.min(60, up - e.movementY / 2));
	}
</script>

<svelte:head><title>PROTOTYPE cheekbone</title></svelte:head>
<main data-ready={VARIANTS.every((v) => ready >= 0 && heads[`${v.key}/${form}`])}>
	<div class="names" style:grid-template-columns="repeat({shown.length}, 1fr)">
		{#each shown as v (v.key)}<b>{v.name}</b>{/each}
	</div>
	<canvas bind:this={canvas} onpointermove={drag}></canvas>
	<div class="bar">
		<strong>PROTOTYPE</strong>
		<label>Show <select bind:value={variant}><option value="all">all four</option>{#each VARIANTS as v (v.key)}<option value={v.key}>{v.name}</option>{/each}</select></label>
		<label>Form <select bind:value={form}><option value="ears-inside">finished head</option><option value="jaw-shape">after the chin</option></select></label>
		<label>Yaw {Math.round(yaw)}° <input type="range" min="-180" max="180" bind:value={yaw} /></label>
		<label>Up {Math.round(up)}° <input type="range" min="-60" max="60" bind:value={up} /></label>
		<label>Light {light}° <input type="range" min="-90" max="90" bind:value={light} /></label>
		{#each [['soft', 'Soft side marks'], ['bone', 'Cheekbone marks'], ['loomis', 'Cheek line, Loomis'], ['reilly', 'Cheek line, Reilly']] as [id, text] (id)}
			<label style:color={COLOURS[id as Group]}><input type="checkbox" value={id} bind:group={groups} /> {text}</label>
		{/each}
	</div>
</main>

<style>
	main { position: fixed; inset: 0; z-index: 100; background: #fff; color: #17212e; display: flex; flex-direction: column; font: 14px sans-serif; }
	.names { display: grid; text-align: center; padding: 8px; }
	canvas { flex: 1; min-height: 0; width: 100%; touch-action: none; cursor: grab; }
	.bar { display: flex; flex-wrap: wrap; gap: 6px 18px; align-items: center; padding: 10px 14px; background: #eef1f6; }
	.bar label { display: flex; gap: 6px; align-items: center; }
</style>
