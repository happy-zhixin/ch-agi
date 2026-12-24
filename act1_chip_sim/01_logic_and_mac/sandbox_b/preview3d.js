/**
 * B 计划 · 实时同步 3D PCB 芯片成型视图
 * 玩家在 2D 原理图上每放置/拖动一颗芯片、每连一根导线、每切换一次输入开关，
 * 这里 1:1 实时同步生成 3D 封装芯片与发光立体铜线，直观展现“原理图 -> 真实硅片”！
 */
(function (global) {
  if (!global.THREE) return;
  const THREE = global.THREE;

  function makeTopLabel(text, accent = "#38bdf8") {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#0e172a";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 232, 232);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 54px Consolas, 'Microsoft YaHei', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  class LiveChip3D {
    constructor(mountEl) {
      this.mount = mountEl;
      this.orbit = { theta: 0.25, phi: 0.92, radius: 13.5, dragging: false, lx: 0, ly: 0 };
      this.dynamicGroup = new THREE.Group();
      this.init();
      this.bindOrbit();
      this.animate();
    }

    init() {
      const w = this.mount.clientWidth || 380;
      const h = this.mount.clientHeight || 220;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x060b16);

      this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
      this.renderer = new THREE.WebGLRenderer({ antialias: true });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.mount.appendChild(this.renderer.domElement);

      this.scene.add(new THREE.AmbientLight(0x94b8e8, 0.8));
      const dir = new THREE.DirectionalLight(0xe0f2fe, 1.0);
      dir.position.set(6, 14, 8);
      this.scene.add(dir);

      const cyan = new THREE.PointLight(0x22d3ee, 1.6, 28);
      cyan.position.set(-5, 5, 4);
      this.scene.add(cyan);

      // 极简 PCB 底板
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(11.6, 0.3, 6.8),
        new THREE.MeshStandardMaterial({ color: 0x0b1528, metalness: 0.45, roughness: 0.45 })
      );
      board.position.y = -0.15;
      this.scene.add(board);

      const grid = new THREE.GridHelper(11.2, 14, 0x1e3a5f, 0x10203a);
      grid.position.y = 0.01;
      grid.scale.z = 6.4 / 11.2;
      this.scene.add(grid);

      const rim = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(11.66, 0.34, 6.86)),
        new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.45 })
      );
      rim.position.y = -0.15;
      this.scene.add(rim);

      this.scene.add(this.dynamicGroup);
      window.addEventListener("resize", () => this.resize());
    }

    resize() {
      if (!this.mount) return;
      const w = this.mount.clientWidth || 380;
      const h = this.mount.clientHeight || 220;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    // 把 2D 画布坐标 (0~680, 0~390) 精准映射到 3D PCB 坐标 (-5~5, -2.8~2.8)
    mapPos(x, y) {
      const mx = ((x / 680) - 0.5) * 10.2;
      const mz = ((y / 390) - 0.5) * 5.6;
      return new THREE.Vector3(mx, 0, mz);
    }

    sync(nodes, wires, outVals, specs) {
      // 清空并重建轻量 3D 元件（节点数仅 3~10 个，重建耗时 < 1ms）
      while (this.dynamicGroup.children.length > 0) {
        this.dynamicGroup.remove(this.dynamicGroup.children[0]);
      }

      const posMap = new Map();

      nodes.forEach((n) => {
        const spec = specs[n.type];
        const p = this.mapPos(n.x, n.y);
        posMap.set(n.id, p);

        const outs = outVals.get(n.id) || [0];
        const isHigh = outs.some((v) => v === 1);

        if (n.type === "INPUT" || n.type === "OUTPUT") {
          const base = new THREE.Mesh(
            new THREE.CylinderGeometry(0.45, 0.52, 0.25, 18),
            new THREE.MeshStandardMaterial({ color: 0x162238, metalness: 0.65, roughness: 0.3 })
          );
          base.position.set(p.x, 0.13, p.z);
          this.dynamicGroup.add(base);

          const orbCol = isHigh ? (n.type === "OUTPUT" ? 0x34d399 : 0x22d3ee) : 0x334155;
          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 16, 16),
            new THREE.MeshStandardMaterial({
              color: orbCol,
              emissive: orbCol,
              emissiveIntensity: isHigh ? 1.3 : 0.15,
            })
          );
          orb.position.set(p.x, 0.55, p.z);
          this.dynamicGroup.add(orb);
        } else {
          const topTex = makeTopLabel(spec.label, spec.color);
          const sideMat = new THREE.MeshStandardMaterial({ color: 0x111a2c, metalness: 0.6, roughness: 0.35 });
          const topMat = new THREE.MeshStandardMaterial({
            map: topTex,
            emissive: new THREE.Color(spec.color),
            emissiveIntensity: isHigh ? 0.35 : 0.06,
          });
          const chip = new THREE.Mesh(
            new THREE.BoxGeometry(1.35, 0.42, 1.1),
            [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
          );
          chip.position.set(p.x, 0.26, p.z);
          this.dynamicGroup.add(chip);

          // 底部光框
          const glow = new THREE.Mesh(
            new THREE.BoxGeometry(1.44, 0.07, 1.18),
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(isHigh ? "#22d3ee" : spec.color),
              transparent: true,
              opacity: isHigh ? 0.85 : 0.25,
            })
          );
          glow.position.set(p.x, 0.05, p.z);
          this.dynamicGroup.add(glow);
        }
      });

      // 绘制立体发光导线管道
      wires.forEach((w) => {
        const fromP = posMap.get(w.fromNode);
        const toP = posMap.get(w.toNode);
        if (!fromP || !toP) return;

        const srcOuts = outVals.get(w.fromNode) || [0];
        const on = srcOuts[w.fromPort] === 1;

        const start = new THREE.Vector3(fromP.x + 0.5, 0.22, fromP.z + (w.fromPort === 1 ? 0.22 : -0.05));
        const end = new THREE.Vector3(toP.x - 0.5, 0.22, toP.z + (w.toPort === 1 ? 0.22 : -0.12));
        const mid = start.clone().lerp(end, 0.5);
        mid.y = 0.45;

        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        const col = on ? 0x22d3ee : 0x334155;
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 16, on ? 0.06 : 0.045, 8, false),
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: on ? 1.2 : 0.15,
          })
        );
        this.dynamicGroup.add(tube);
      });
    }

    bindOrbit() {
      const dom = this.renderer.domElement;
      dom.addEventListener("pointerdown", (e) => {
        this.orbit.dragging = true;
        this.orbit.lx = e.clientX;
        this.orbit.ly = e.clientY;
        dom.setPointerCapture(e.pointerId);
      });
      dom.addEventListener("pointermove", (e) => {
        if (!this.orbit.dragging) return;
        this.orbit.theta -= (e.clientX - this.orbit.lx) * 0.01;
        this.orbit.phi = Math.max(0.35, Math.min(1.4, this.orbit.phi - (e.clientY - this.orbit.ly) * 0.008));
        this.orbit.lx = e.clientX;
        this.orbit.ly = e.clientY;
      });
      dom.addEventListener("pointerup", () => (this.orbit.dragging = false));
      dom.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          this.orbit.radius = Math.max(8, Math.min(20, this.orbit.radius + e.deltaY * 0.01));
        },
        { passive: false }
      );
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const { theta, phi, radius } = this.orbit;
      const sp = Math.sin(phi);
      this.camera.position.set(radius * sp * Math.sin(theta), radius * Math.cos(phi), radius * sp * Math.cos(theta));
      this.camera.lookAt(0, 0.2, 0);
      this.renderer.render(this.scene, this.camera);
    }
  }

  global.LiveChip3D = LiveChip3D;
})(window);
