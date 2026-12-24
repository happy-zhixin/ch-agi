/**
 * 硅基创世纪 2.0 · 3D 街机交互芯片实验室渲染引擎
 * - 所有 3D 芯片/炮塔头顶配备高清 3D 悬浮数字与中文标牌（一眼秒懂！）
 * - 支持直接鼠标点击 3D 开关（LV.1）与 3D 能量炮塔（LV.2）
 * - 支持 3D 粗壮激光炮束、满 2 进 1 金色进位火球、芯片过热红闪与 16-bit 寄存器升起组装！
 */
(function (global) {
  if (!global.THREE) return;
  const THREE = global.THREE;

  // 高清芯片顶面贴图
  function makeChipTexture(title, subtitle, accent = "#38bdf8", bg = "#0b1220") {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, 464, 464);

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(68, 68, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 76px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 256, 224);

    ctx.fillStyle = accent;
    ctx.font = "bold 36px Segoe UI, sans-serif";
    ctx.fillText(subtitle, 256, 318);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }

  // PCB 主板纹理
  function makePcbTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#060d18";
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.strokeStyle = "rgba(34, 211, 238, 0.085)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 1024; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(1024, i);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
    ctx.lineWidth = 3;
    for (let k = 0; k < 24; k++) {
      const x = (k * 107) % 880 + 60;
      const y = (k * 179) % 880 + 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 75, y);
      ctx.lineTo(x + 115, y + 36);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }

  // 3D 悬浮高清标签 Sprite（始终面向摄像机，让玩家一眼秒懂每个部件！）
  function createFloatingSprite(mainText, subText = "", borderColor = "#22d3ee", widthScale = 2.6, heightScale = 1.15) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 224;
    const ctx = canvas.getContext("2d");
    const texture = new THREE.CanvasTexture(canvas);

    function draw(text, sub, color) {
      ctx.clearRect(0, 0, 512, 224);
      // 圆角胶囊背景
      ctx.fillStyle = "rgba(7, 13, 28, 0.88)";
      ctx.strokeStyle = color;
      ctx.lineWidth = 8;
      const r = 34;
      ctx.beginPath();
      ctx.moveTo(14 + r, 14);
      ctx.lineTo(498 - r, 14);
      ctx.quadraticCurveTo(498, 14, 498, 14 + r);
      ctx.lineTo(498, 210 - r);
      ctx.quadraticCurveTo(498, 210, 498 - r, 210);
      ctx.lineTo(14 + r, 210);
      ctx.quadraticCurveTo(14, 210, 14, 210 - r);
      ctx.lineTo(14, 14 + r);
      ctx.quadraticCurveTo(14, 14, 14 + r, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (sub) {
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 78px Consolas, 'Microsoft YaHei', sans-serif";
        ctx.fillText(text, 256, 86);
        ctx.fillStyle = color;
        ctx.font = "bold 40px 'Microsoft YaHei', sans-serif";
        ctx.fillText(sub, 256, 162);
      } else {
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 88px Consolas, 'Microsoft YaHei', sans-serif";
        ctx.fillText(text, 256, 114);
      }
      texture.needsUpdate = true;
    }

    draw(mainText, subText, borderColor);
    const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(widthScale, heightScale, 1);
    sprite.renderOrder = 20;
    return { sprite, update: draw };
  }

  function createPackagedChip({ w = 2.6, h = 0.65, d = 2.6, pinsPerSide = 4, title = "CHIP", sub = "SILICON", accent = "#38bdf8" }) {
    const group = new THREE.Group();
    const topTex = makeChipTexture(title, sub, accent);
    const bodyMatSide = new THREE.MeshStandardMaterial({ color: 0x111a2c, metalness: 0.55, roughness: 0.35 });
    const bodyMatTop = new THREE.MeshStandardMaterial({
      map: topTex,
      metalness: 0.35,
      roughness: 0.35,
      emissive: new THREE.Color(accent),
      emissiveIntensity: 0.08,
    });
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      [bodyMatSide, bodyMatSide, bodyMatTop, bodyMatSide, bodyMatSide, bodyMatSide]
    );
    body.position.y = h / 2 + 0.15;
    body.castShadow = true;
    group.add(body);

    const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(accent), transparent: true, opacity: 0.45 });
    const glowBase = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.09, d + 0.12), glowMat);
    glowBase.position.y = 0.12;
    group.add(glowBase);

    const pinMat = new THREE.MeshStandardMaterial({ color: 0xf5b942, metalness: 0.9, roughness: 0.22 });
    const pinGeoFB = new THREE.BoxGeometry(0.14, 0.22, 0.34);
    const pinGeoLR = new THREE.BoxGeometry(0.34, 0.22, 0.14);

    for (let i = 0; i < pinsPerSide; i++) {
      const ratio = pinsPerSide === 1 ? 0 : i / (pinsPerSide - 1) - 0.5;
      const ox = ratio * (w * 0.72);
      const oz = ratio * (d * 0.72);

      const pf = new THREE.Mesh(pinGeoFB, pinMat);
      pf.position.set(ox, 0.14, d / 2 + 0.12);
      const pb = new THREE.Mesh(pinGeoFB, pinMat);
      pb.position.set(ox, 0.14, -d / 2 - 0.12);
      const pl = new THREE.Mesh(pinGeoLR, pinMat);
      pl.position.set(-w / 2 - 0.12, 0.14, oz);
      const pr = new THREE.Mesh(pinGeoLR, pinMat);
      pr.position.set(w / 2 + 0.12, 0.14, oz);
      group.add(pf, pb, pl, pr);
    }

    return { group, body, bodyMatTop, glowMat };
  }

  class ChipLab3D {
    constructor(containerEl, callbacks = {}) {
      this.container = containerEl;
      this.callbacks = callbacks;
      this.currentLevel = 1;
      this.clock = new THREE.Clock();

      this.orbit = {
        theta: 0.3,
        phi: 0.96,
        radius: 15.2,
        targetTheta: 0.3,
        targetPhi: 0.96,
        targetRadius: 15.2,
        targetLook: new THREE.Vector3(0, 1.1, 0),
        look: new THREE.Vector3(0, 1.1, 0),
        autoOrbit: false, // 默认稳定正面视角，方便直接点击 3D 炮塔/开关，随时可一键开启自动巡航
        dragging: false,
        lastX: 0,
        lastY: 0,
        movedDist: 0,
      };

      this.pulses = [];
      this.sparks = [];
      this.lasers = [];
      this.clickables = { 1: [], 2: [] };
      this.shakeTime = 0;

      this.initRenderer();
      this.initEnvironment();
      this.buildLevel1();
      this.buildLevel2Cannon();
      this.buildLevel3Adder();
      this.buildLevel4BossMac();
      this.setLevel(1);
      this.bindInteractions();
      this.animate();
    }

    initRenderer() {
      const w = this.container.clientWidth || 900;
      const h = this.container.clientHeight || 360;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x050914);
      this.scene.fog = new THREE.FogExp2(0x050914, 0.02);

      this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);
      this.renderer = new THREE.WebGLRenderer({ antialias: true });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.2;

      this.container.appendChild(this.renderer.domElement);
      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();
      window.addEventListener("resize", () => this.resize());
    }

    resize() {
      if (!this.container) return;
      const w = this.container.clientWidth || 900;
      const h = this.container.clientHeight || 360;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    initEnvironment() {
      this.scene.add(new THREE.AmbientLight(0x88b4e6, 0.72));
      const dirLight = new THREE.DirectionalLight(0xe0f2fe, 1.05);
      dirLight.position.set(8, 16, 10);
      this.scene.add(dirLight);

      const cyanLight = new THREE.PointLight(0x22d3ee, 2.2, 34);
      cyanLight.position.set(-7, 6, 5);
      this.scene.add(cyanLight);

      const purpleLight = new THREE.PointLight(0xa78bfa, 1.6, 32);
      purpleLight.position.set(8, 5, -6);
      this.scene.add(purpleLight);

      this.eventLight = new THREE.PointLight(0x22d3ee, 0, 24);
      this.eventLight.position.set(0, 4, 1.5);
      this.scene.add(this.eventLight);

      const pcbTex = makePcbTexture();
      const boardMats = [
        new THREE.MeshStandardMaterial({ color: 0x0f1d33, metalness: 0.7, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ color: 0x0f1d33, metalness: 0.7, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ map: pcbTex, metalness: 0.35, roughness: 0.45 }),
        new THREE.MeshStandardMaterial({ color: 0x070d19 }),
        new THREE.MeshStandardMaterial({ color: 0x0f1d33, metalness: 0.7, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ color: 0x0f1d33, metalness: 0.7, roughness: 0.35 }),
      ];
      const board = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.42, 10.2), boardMats);
      board.position.y = -0.21;
      this.scene.add(board);

      const rim = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(18.6, 0.46, 10.3)),
        new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.5 })
      );
      rim.position.y = -0.21;
      this.scene.add(rim);

      const starGeo = new THREE.BufferGeometry();
      const pos = new Float32Array(160 * 3);
      for (let i = 0; i < 160; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 40;
        pos[i * 3 + 1] = Math.random() * 14 - 1;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 30;
      }
      starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      this.starField = new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.09, transparent: true, opacity: 0.5 })
      );
      this.scene.add(this.starField);

      this.groups = { 1: new THREE.Group(), 2: new THREE.Group(), 3: new THREE.Group(), 4: new THREE.Group() };
      Object.values(this.groups).forEach((g) => {
        g.visible = false;
        this.scene.add(g);
      });
    }

    createWire(points, color = 0x334155) {
      const curve = new THREE.CatmullRomCurve3(points);
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.25,
        metalness: 0.4,
        roughness: 0.3,
      });
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.09, 8, false), mat);
      return { mesh, mat, curve };
    }

    spawnPulseAlongCurve(curve, color = 0x22d3ee, duration = 0.4) {
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 14, 14),
        new THREE.MeshBasicMaterial({ color })
      );
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.44, 12, 12),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35 })
      );
      sphere.add(halo);
      this.scene.add(sphere);
      this.pulses.push({ mesh: sphere, curve, t: 0, duration });
    }

    // 发射 3D 粗壮激光束（从起点射向终点）
    spawnLaserBeam(fromVec, toVec, color = 0x22d3ee, duration = 0.42) {
      const dir = new THREE.Vector3().subVectors(toVec, fromVec);
      const len = dir.length();
      const geo = new THREE.CylinderGeometry(0.14, 0.14, len, 12);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
      const beam = new THREE.Mesh(geo, mat);

      beam.position.copy(fromVec).addScaledVector(dir, 0.5);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      this.scene.add(beam);
      this.lasers.push({ mesh: beam, mat, life: duration, maxLife: duration });
    }

    spawn3DSparks(origin, colorList = [0xfb7185, 0xfbbf24, 0xffffff], count = 48, power = 0.26) {
      const geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colorList[i % colorList.length] }));
        mesh.position.copy(origin);
        const angle = Math.random() * Math.PI * 2;
        const up = 0.08 + Math.random() * power;
        const spd = 0.05 + Math.random() * power * 0.9;
        this.scene.add(mesh);
        this.sparks.push({
          mesh,
          vx: Math.cos(angle) * spd,
          vy: up,
          vz: Math.sin(angle) * spd,
          life: 1.0,
          decay: 0.015 + Math.random() * 0.015,
        });
      }
    }

    // =======================================================================
    // LV.1: 3D 创世开关 NAND（带高清头顶浮标）
    // =======================================================================
    buildLevel1() {
      const g = this.groups[1];

      const makeSwitch = (x, z, title, key) => {
        const swGroup = new THREE.Group();
        swGroup.position.set(x, 0, z);

        const base = new THREE.Mesh(
          new THREE.BoxGeometry(1.8, 0.36, 1.5),
          new THREE.MeshStandardMaterial({ color: 0x162238, metalness: 0.6, roughness: 0.35 })
        );
        base.position.y = 0.18;
        base.userData = { action: "toggleL1", key };
        this.clickables[1].push(base);
        swGroup.add(base);

        const pivot = new THREE.Group();
        pivot.position.set(0, 0.36, 0);
        const lever = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.15, 1.05, 14),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 })
        );
        lever.position.y = 0.52;
        lever.userData = { action: "toggleL1", key };
        this.clickables[1].push(lever);

        const capMat = new THREE.MeshStandardMaterial({ color: 0x475569, emissive: 0x1e293b, emissiveIntensity: 0.3 });
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), capMat);
        cap.position.y = 1.08;
        cap.userData = { action: "toggleL1", key };
        this.clickables[1].push(cap);

        pivot.add(lever, cap);
        pivot.rotation.z = 0.45;
        swGroup.add(pivot);

        const ringMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.06, 10, 24), ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.37;
        swGroup.add(ring);

        const label = createFloatingSprite(`${title} = 0`, "点击切换", "#64748b", 2.1, 0.92);
        label.sprite.position.set(0, 2.2, 0);
        swGroup.add(label.sprite);

        g.add(swGroup);
        return { pivot, capMat, ringMat, label, title };
      };

      const swA = makeSwitch(-5.6, -1.9, "输入 A", "a");
      const swB = makeSwitch(-5.6, 1.9, "输入 B", "b");

      const nandChip = createPackagedChip({
        w: 3.1,
        h: 0.85,
        d: 3.1,
        pinsPerSide: 5,
        title: "NAND",
        sub: "4 晶体管开关",
        accent: "#22d3ee",
      });
      g.add(nandChip.group);

      const outGroup = new THREE.Group();
      outGroup.position.set(5.6, 0, 0);
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.4, 0.45, 24),
        new THREE.MeshStandardMaterial({ color: 0x162238, metalness: 0.7, roughness: 0.3 })
      );
      pedestal.position.y = 0.22;
      outGroup.add(pedestal);

      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x22d3ee,
        emissiveIntensity: 1.4,
        roughness: 0.15,
      });
      const coreBall = new THREE.Mesh(new THREE.IcosahedronGeometry(0.88, 2), coreMat);
      coreBall.position.y = 1.65;
      outGroup.add(coreBall);

      const gyro1 = new THREE.Mesh(
        new THREE.TorusGeometry(1.28, 0.055, 12, 42),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.85 })
      );
      gyro1.position.y = 1.65;
      outGroup.add(gyro1);

      const outLabel = createFloatingSprite("输出 Y = 1", "高电平通电!", "#22d3ee", 2.5, 1.08);
      outLabel.sprite.position.set(0, 3.35, 0);
      outGroup.add(outLabel.sprite);

      g.add(outGroup);

      const wireA = this.createWire([
        new THREE.Vector3(-4.7, 0.22, -1.9),
        new THREE.Vector3(-3.0, 0.22, -1.9),
        new THREE.Vector3(-1.6, 0.22, -0.7),
      ]);
      const wireB = this.createWire([
        new THREE.Vector3(-4.7, 0.22, 1.9),
        new THREE.Vector3(-3.0, 0.22, 1.9),
        new THREE.Vector3(-1.6, 0.22, 0.7),
      ]);
      const wireY = this.createWire(
        [new THREE.Vector3(1.6, 0.22, 0), new THREE.Vector3(4.6, 0.22, 0)],
        0x22d3ee
      );
      g.add(wireA.mesh, wireB.mesh, wireY.mesh);

      this.l1Objs = { swA, swB, wireA, wireB, wireY, coreBall, coreMat, gyro1, outLabel, yOn: true };
    }

    updateLevel1(a, b, y, animate = true) {
      const o = this.l1Objs;
      o.yOn = y === 1;
      const setSw = (sw, val) => {
        sw.pivot.rotation.z = val === 1 ? -0.45 : 0.45;
        sw.capMat.color.setHex(val === 1 ? 0x22d3ee : 0x475569);
        sw.capMat.emissive.setHex(val === 1 ? 0x22d3ee : 0x0f172a);
        sw.capMat.emissiveIntensity = val === 1 ? 1.2 : 0.2;
        sw.ringMat.color.setHex(val === 1 ? 0x22d3ee : 0x334155);
        sw.label.update(`${sw.title} = ${val}`, val === 1 ? "已通电 ⚡" : "点击切换", val === 1 ? "#22d3ee" : "#64748b");
      };
      setSw(o.swA, a);
      setSw(o.swB, b);

      const setWire = (w, on) => {
        w.mat.color.setHex(on ? 0x22d3ee : 0x334155);
        w.mat.emissive.setHex(on ? 0x22d3ee : 0x0f172a);
        w.mat.emissiveIntensity = on ? 1.1 : 0.15;
      };
      setWire(o.wireA, a === 1);
      setWire(o.wireB, b === 1);
      setWire(o.wireY, y === 1);

      o.coreMat.color.setHex(y === 1 ? 0x67e8f9 : 0x1e293b);
      o.coreMat.emissive.setHex(y === 1 ? 0x22d3ee : 0x090f1c);
      o.coreMat.emissiveIntensity = y === 1 ? 1.6 : 0.15;
      o.outLabel.update(`输出 Y = ${y}`, y === 1 ? "高电平通电!" : "全1熄灭!", y === 1 ? "#22d3ee" : "#fbbf24");

      if (animate && this.currentLevel === 1) {
        if (a === 1) this.spawnPulseAlongCurve(o.wireA.curve, 0x22d3ee, 0.35);
        if (b === 1) this.spawnPulseAlongCurve(o.wireB.curve, 0x22d3ee, 0.35);
        setTimeout(() => {
          if (this.currentLevel === 1) this.spawnPulseAlongCurve(o.wireY.curve, y === 1 ? 0x22d3ee : 0xfbbf24, 0.35);
        }, 150);
      }
    }

    // =======================================================================
    // LV.2: 全新街机小游戏 — 3D 二进制能量炮（8 / 4 / 2 / 1 轰碎目标靶！）
    // =======================================================================
    buildLevel2Cannon() {
      const g = this.groups[2];
      const towers = [];
      const weights = [8, 4, 2, 1];
      const xPositions = [-5.1, -1.7, 1.7, 5.1];

      weights.forEach((weight, idx) => {
        const bitIndex = 3 - idx; // 8->bit3, 4->bit2, 2->bit1, 1->bit0
        const x = xPositions[idx];
        const tGroup = new THREE.Group();
        tGroup.position.set(x, 0, 2.1);

        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(1.05, 1.25, 0.5, 20),
          new THREE.MeshStandardMaterial({ color: 0x162238, metalness: 0.7, roughness: 0.3 })
        );
        base.position.y = 0.25;
        base.userData = { action: "toggleCannonBit", bitIndex };
        this.clickables[2].push(base);
        tGroup.add(base);

        const barrelMat = new THREE.MeshStandardMaterial({
          color: 0x334155,
          emissive: 0x0f172a,
          emissiveIntensity: 0.25,
          metalness: 0.5,
          roughness: 0.25,
        });
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.55, 1.9, 16), barrelMat);
        barrel.position.set(0, 1.35, -0.15);
        barrel.rotation.x = -0.35; // 炮口对准前方靶心！
        barrel.userData = { action: "toggleCannonBit", bitIndex };
        this.clickables[2].push(barrel);
        tGroup.add(barrel);

        const orbMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), orbMat);
        orb.position.set(0, 2.3, -0.5);
        orb.userData = { action: "toggleCannonBit", bitIndex };
        this.clickables[2].push(orb);
        tGroup.add(orb);

        const label = createFloatingSprite(`+${weight}`, "关 (0)", "#64748b", 2.0, 0.92);
        label.sprite.position.set(0, 3.35, -0.4);
        tGroup.add(label.sprite);

        g.add(tGroup);
        towers.push({
          bitIndex,
          weight,
          muzzlePos: new THREE.Vector3(x, 2.3, 1.6),
          barrelMat,
          orbMat,
          orb,
          label,
          active: false,
        });
      });

      // 前方悬浮旋转的 3D 护盾目标核心
      const targetGroup = new THREE.Group();
      targetGroup.position.set(0, 2.4, -3.2);

      const targetMat = new THREE.MeshStandardMaterial({
        color: 0xfb7185,
        emissive: 0xe11d48,
        emissiveIntensity: 1.0,
        metalness: 0.35,
        roughness: 0.2,
      });
      const targetCore = new THREE.Mesh(new THREE.IcosahedronGeometry(1.18, 1), targetMat);
      targetGroup.add(targetCore);

      const shieldWire = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.58, 1),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: true, transparent: true, opacity: 0.6 })
      );
      targetGroup.add(shieldWire);

      const targetLabel = createFloatingSprite("🎯 13", "护盾目标值", "#fb7185", 2.75, 1.2);
      targetLabel.sprite.position.set(0, 2.35, 0);
      targetGroup.add(targetLabel.sprite);

      g.add(targetGroup);

      this.l2Cannon = { towers, targetGroup, targetCore, targetMat, shieldWire, targetLabel };
    }

    syncLevel2Cannon(bitsVal, targetVal) {
      const o = this.l2Cannon;
      o.towers.forEach((t) => {
        const on = ((bitsVal >> t.bitIndex) & 1) === 1;
        t.active = on;
        t.barrelMat.color.setHex(on ? 0x22d3ee : 0x334155);
        t.barrelMat.emissive.setHex(on ? 0x06b6d4 : 0x0f172a);
        t.barrelMat.emissiveIntensity = on ? 1.1 : 0.2;
        t.orbMat.color.setHex(on ? 0x67e8f9 : 0x475569);
        t.label.update(`+${t.weight}`, on ? "已充能 ⚡(1)" : "点击开启 (0)", on ? "#22d3ee" : "#64748b");
      });
      o.targetLabel.update(`🎯 ${targetVal}`, "凑齐能量击破!", "#fb7185");
    }

    fireLevel2Cannon(bitsVal, isHit) {
      const o = this.l2Cannon;
      const targetPos = new THREE.Vector3(0, 2.4, -3.2);
      let fired = false;
      o.towers.forEach((t) => {
        if (((bitsVal >> t.bitIndex) & 1) === 1) {
          fired = true;
          this.spawnLaserBeam(t.muzzlePos, targetPos, isHit ? 0x22d3ee : 0xfbbf24, 0.48);
        }
      });
      if (!fired) return;

      if (isHit) {
        this.eventLight.color.setHex(0x34d399);
        this.eventLight.intensity = 4.8;
        this.triggerShake(0.35);
        this.spawn3DSparks(targetPos, [0x22d3ee, 0x34d399, 0xfbbf24, 0xffffff], 75, 0.34);
      } else {
        this.triggerShake(0.2);
        this.spawn3DSparks(targetPos, [0xfb7185, 0xfbbf24], 24, 0.16);
      }
    }

    // =======================================================================
    // LV.3: 满 2 进 1 连击多米诺（4 位大号超清晰芯片 + 头顶实时数值浮标！）
    // =======================================================================
    buildLevel3Adder() {
      const g = this.groups[3];
      const cells = [];
      const bridges = [];
      const weights = [1, 2, 4, 8]; // i=0 最右(1), i=3 靠左(8)

      for (let i = 0; i < 4; i++) {
        const x = (1.5 - i) * 3.15 + 1.45;
        const w = weights[i];
        const chip = createPackagedChip({
          w: 2.15,
          h: 0.68,
          d: 2.3,
          pinsPerSide: 4,
          title: `×${w}`,
          sub: `第 ${i + 1} 档`,
          accent: "#38bdf8",
        });
        chip.group.position.set(x, 0, 0);
        g.add(chip.group);

        // 顶部霓虹能量柱
        const barMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          emissive: 0x0f172a,
          emissiveIntensity: 0.2,
        });
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 2.2, 18), barMat);
        bar.position.set(x, 0.9, 0);
        bar.scale.y = 0.08;
        g.add(bar);

        // 头顶悬浮清晰数字标牌！
        const label = createFloatingSprite(`档位 ${w}`, "等待通电", "#64748b", 2.25, 1.0);
        label.sprite.position.set(x, 3.45, 0);
        g.add(label.sprite);

        cells.push({ i, weight: w, x, chip, bar, barMat, targetScaleY: 0.08, label });
      }

      // 3 座金色立体进位跳台桥
      for (let i = 0; i < 3; i++) {
        const wire = this.createWire(
          [
            new THREE.Vector3(cells[i].x - 0.9, 0.65, -0.5),
            new THREE.Vector3((cells[i].x + cells[i + 1].x) / 2, 1.7, -0.5),
            new THREE.Vector3(cells[i + 1].x + 0.9, 0.65, -0.5),
          ],
          0x475569
        );
        g.add(wire.mesh);
        bridges.push(wire);
      }

      // 最左侧 16 爆表溢出警报塔
      const tower = new THREE.Group();
      tower.position.set(-6.4, 0, 0);
      const tBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 1.1, 1.4, 18),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 })
      );
      tBase.position.y = 0.7;
      tower.add(tBase);

      const beaconMat = new THREE.MeshStandardMaterial({ color: 0x475569, emissive: 0x1e293b, emissiveIntensity: 0.2 });
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.2, 18), beaconMat);
      beacon.position.y = 2.0;
      tower.add(beacon);

      const ovfLabel = createFloatingSprite("16 爆表区", "溢出警报 = 0", "#64748b", 2.45, 1.05);
      ovfLabel.sprite.position.set(0, 3.55, 0);
      tower.add(ovfLabel.sprite);

      const ovfBridge = this.createWire(
        [
          new THREE.Vector3(cells[3].x - 0.9, 0.65, -0.5),
          new THREE.Vector3(-4.9, 1.9, -0.2),
          new THREE.Vector3(-6.4, 2.1, 0),
        ],
        0x475569
      );
      g.add(tower, ovfBridge.mesh);

      this.l3Adder = { cells, bridges, ovfBridge, beaconMat, ovfLabel, alarm: false };
    }

    resetLevel3Adder() {
      const o = this.l3Adder;
      o.alarm = false;
      o.beaconMat.color.setHex(0x475569);
      o.beaconMat.emissive.setHex(0x1e293b);
      o.ovfLabel.update("16 爆表区", "溢出警报 = 0", "#64748b");
      o.bridges.forEach((b) => {
        b.mat.color.setHex(0x475569);
        b.mat.emissive.setHex(0x0f172a);
      });
      o.ovfBridge.mat.color.setHex(0x475569);
      o.ovfBridge.mat.emissive.setHex(0x0f172a);
      o.cells.forEach((c) => {
        c.targetScaleY = 0.08;
        c.barMat.color.setHex(0x1e293b);
        c.barMat.emissive.setHex(0x0f172a);
        c.chip.glowMat.color.setHex(0x38bdf8);
        c.label.update(`档位 ${c.weight}`, "等待通电", "#64748b");
      });
    }

    pulseLevel3Bit(bitIndex, sumBit, carryOut) {
      const o = this.l3Adder;
      const cell = o.cells[bitIndex];
      if (!cell) return;

      cell.targetScaleY = sumBit === 1 ? 1.0 : 0.14;
      cell.barMat.color.setHex(sumBit === 1 ? 0x22d3ee : 0x334155);
      cell.barMat.emissive.setHex(sumBit === 1 ? 0x22d3ee : 0x0f172a);
      cell.barMat.emissiveIntensity = sumBit === 1 ? 1.4 : 0.15;
      cell.chip.glowMat.color.setHex(carryOut === 1 ? 0xfbbf24 : 0x22d3ee);

      const mainTxt = sumBit === 1 ? `+${cell.weight} ✅` : `留 0`;
      const subTxt = carryOut === 1 ? "满2进1! 弹火球🔥" : "无进位";
      cell.label.update(mainTxt, subTxt, carryOut === 1 ? "#fbbf24" : sumBit === 1 ? "#22d3ee" : "#94a3b8");

      if (carryOut === 1) {
        if (bitIndex < 3) {
          const br = o.bridges[bitIndex];
          br.mat.color.setHex(0xfbbf24);
          br.mat.emissive.setHex(0xfbbf24);
          br.mat.emissiveIntensity = 1.2;
          this.spawnPulseAlongCurve(br.curve, 0xfbbf24, 0.34);
        } else {
          o.ovfBridge.mat.color.setHex(0xfb7185);
          o.ovfBridge.mat.emissive.setHex(0xfb7185);
          o.ovfBridge.mat.emissiveIntensity = 1.4;
          this.spawnPulseAlongCurve(o.ovfBridge.curve, 0xfb7185, 0.34);
          o.alarm = true;
          o.beaconMat.color.setHex(0xfb7185);
          o.beaconMat.emissive.setHex(0xfb7185);
          o.ovfLabel.update("💥 爆表 +16!", "4位装不下啦!", "#fb7185");
          this.triggerShake(0.45);
          this.spawn3DSparks(new THREE.Vector3(-6.4, 2.5, 0), [0xfb7185, 0xfbbf24, 0xffffff], 56, 0.28);
        }
      }
    }

    // =======================================================================
    // LV.4: AI 芯片过热大作战（3D MAC 堡垒 + 4-bit 缩放 + 零值护盾 + 16-bit 升起模块）
    // =======================================================================
    buildLevel4BossMac() {
      const g = this.groups[4];

      // 中央主芯片底座
      const coreChip = createPackagedChip({
        w: 4.2,
        h: 0.9,
        d: 4.2,
        pinsPerSide: 7,
        title: "AI CORE",
        sub: "MAC ENGINE",
        accent: "#a78bfa",
      });
      g.add(coreChip.group);

      // 悬浮旋转 3D 乘法器能量核（8-bit 紫核 vs 4-bit 精简翡翠绿核）
      const mulMat = new THREE.MeshStandardMaterial({
        color: 0xa78bfa,
        emissive: 0x8b5cf6,
        emissiveIntensity: 1.0,
        metalness: 0.35,
        roughness: 0.2,
      });
      const mulCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 1), mulMat);
      mulCore.position.set(0, 2.3, 0);
      g.add(mulCore);

      // 零值跳过翡翠护盾
      const shieldMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        wireframe: true,
        transparent: true,
        opacity: 0.0,
      });
      const shield = new THREE.Mesh(new THREE.SphereGeometry(1.75, 16, 12), shieldMat);
      shield.position.set(0, 2.3, 0);
      g.add(shield);

      // 顶部状态浮标（实时显示温度与模式）
      const statusLabel = createFloatingSprite("AI 芯片待命", "8-bit · 累加器 8-bit", "#a78bfa", 3.2, 1.15);
      statusLabel.sprite.position.set(0, 3.85, 0);
      g.add(statusLabel.sprite);

      // 左侧基础 8-bit 累加器模块
      const bank8 = createPackagedChip({
        w: 2.0,
        h: 0.78,
        d: 3.6,
        pinsPerSide: 5,
        title: "8-BIT",
        sub: "基础累加",
        accent: "#fb7185",
      });
      bank8.group.position.set(-4.8, 0, 0);
      g.add(bank8.group);

      // 右侧可升起的 16-bit 宽位宽救场模块！
      const bank16 = createPackagedChip({
        w: 2.0,
        h: 0.78,
        d: 3.6,
        pinsPerSide: 5,
        title: "+16-BIT",
        sub: "防爆缸扩展",
        accent: "#34d399",
      });
      bank16.group.position.set(4.8, -1.6, 0);
      g.add(bank16.group);

      const bankLabel = createFloatingSprite("16-bit 扩展槽", "未安装", "#64748b", 2.35, 1.0);
      bankLabel.sprite.position.set(4.8, 2.2, 0);
      g.add(bankLabel.sprite);

      this.l4Boss = {
        coreChip,
        mulCore,
        mulMat,
        shield,
        shieldMat,
        statusLabel,
        bank16,
        bankLabel,
        targetMulScale: 1.0,
        targetBank16Y: -1.6,
        shieldTarget: 0.0,
        overheat: false,
      };
    }

    syncLevel4Config({ inputWidth, zeroSkip, accWidth, titleText, subText, accent = "#a78bfa", overheat = false }) {
      const o = this.l4Boss;
      o.targetMulScale = inputWidth === 4 ? 0.62 : 1.0;
      o.targetBank16Y = accWidth >= 16 ? 0 : -1.6;
      o.shieldTarget = zeroSkip ? 0.45 : 0.0;
      o.overheat = overheat;

      const coreHex = overheat ? 0xfb7185 : inputWidth === 4 ? 0x34d399 : 0xa78bfa;
      o.mulMat.color.setHex(coreHex);
      o.mulMat.emissive.setHex(coreHex);
      o.coreChip.glowMat.color.setHex(coreHex);

      o.bankLabel.update(
        accWidth >= 16 ? "16-bit 已升起 ✅" : "16-bit 扩展槽",
        accWidth >= 16 ? "混合精度防爆缸!" : "当前仅 8-bit",
        accWidth >= 16 ? "#34d399" : "#fb7185"
      );

      if (titleText) {
        o.statusLabel.update(titleText, subText || "", accent);
      }
    }

    triggerLevel4Burst(isSuccess) {
      const origin = new THREE.Vector3(0, 2.3, 0);
      if (isSuccess) {
        this.eventLight.color.setHex(0x34d399);
        this.eventLight.intensity = 4.2;
        this.spawn3DSparks(origin, [0x34d399, 0x22d3ee, 0xfbbf24, 0xffffff], 72, 0.34);
      } else {
        this.eventLight.color.setHex(0xfb7185);
        this.eventLight.intensity = 5.5;
        this.triggerShake(0.6);
        this.spawn3DSparks(origin, [0xfb7185, 0xf97316, 0xfbbf24, 0xffffff], 85, 0.36);
      }
    }

    // =======================================================================
    // 关卡切换、交互拾取与相机渲染循环
    // =======================================================================
    setLevel(lvl) {
      this.currentLevel = lvl;
      Object.entries(this.groups).forEach(([k, g]) => {
        g.visible = Number(k) === lvl;
      });
      this.eventLight.intensity = 0;

      const presets = {
        1: { theta: 0.25, phi: 0.98, radius: 14.8, look: [0, 1.2, 0] },
        2: { theta: 0.0, phi: 0.96, radius: 15.6, look: [0, 1.5, -0.3] },
        3: { theta: 0.06, phi: 0.98, radius: 16.5, look: [-0.2, 1.3, 0] },
        4: { theta: 0.22, phi: 0.98, radius: 14.6, look: [0, 1.6, 0] },
      };
      const p = presets[lvl] || presets[1];
      this.orbit.targetTheta = p.theta;
      this.orbit.targetPhi = p.phi;
      this.orbit.targetRadius = p.radius;
      this.orbit.targetLook.set(...p.look);
    }

    resetCamera() {
      this.setLevel(this.currentLevel);
    }

    toggleAutoOrbit() {
      this.orbit.autoOrbit = !this.orbit.autoOrbit;
      return this.orbit.autoOrbit;
    }

    triggerShake(sec = 0.45) {
      this.shakeTime = Math.max(this.shakeTime, sec);
    }

    bindInteractions() {
      const dom = this.renderer.domElement;

      dom.addEventListener("pointerdown", (e) => {
        this.orbit.dragging = true;
        this.orbit.lastX = e.clientX;
        this.orbit.lastY = e.clientY;
        this.orbit.movedDist = 0;
        dom.setPointerCapture(e.pointerId);
      });

      dom.addEventListener("pointermove", (e) => {
        const rect = dom.getBoundingClientRect();
        this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        if (this.orbit.dragging) {
          const dx = e.clientX - this.orbit.lastX;
          const dy = e.clientY - this.orbit.lastY;
          this.orbit.movedDist += Math.hypot(dx, dy);
          this.orbit.lastX = e.clientX;
          this.orbit.lastY = e.clientY;
          this.orbit.targetTheta -= dx * 0.0075;
          this.orbit.targetPhi = Math.max(0.32, Math.min(1.42, this.orbit.targetPhi - dy * 0.006));
          this.orbit.autoOrbit = false;
        } else {
          const targets = this.clickables[this.currentLevel] || [];
          if (targets.length > 0) {
            this.raycaster.setFromCamera(this.pointer, this.camera);
            const hits = this.raycaster.intersectObjects(targets, false);
            dom.style.cursor = hits.length > 0 ? "pointer" : "grab";
          } else {
            dom.style.cursor = "grab";
          }
        }
      });

      dom.addEventListener("pointerup", (e) => {
        if (this.orbit.dragging && this.orbit.movedDist < 7) {
          const targets = this.clickables[this.currentLevel] || [];
          if (targets.length > 0) {
            const rect = dom.getBoundingClientRect();
            this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            this.raycaster.setFromCamera(this.pointer, this.camera);
            const hits = this.raycaster.intersectObjects(targets, false);
            if (hits.length > 0) {
              const ud = hits[0].object.userData;
              if (ud.action === "toggleL1" && this.callbacks.onToggleL1) {
                this.callbacks.onToggleL1(ud.key);
              } else if (ud.action === "toggleCannonBit" && this.callbacks.onToggleCannonBit) {
                this.callbacks.onToggleCannonBit(ud.bitIndex);
              }
            }
          }
        }
        this.orbit.dragging = false;
      });

      dom.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          this.orbit.targetRadius = Math.max(8.5, Math.min(25, this.orbit.targetRadius + e.deltaY * 0.01));
        },
        { passive: false }
      );
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const dt = Math.min(0.05, this.clock.getDelta());
      const elapsed = this.clock.elapsedTime;

      if (this.orbit.autoOrbit && !this.orbit.dragging) {
        this.orbit.targetTheta += dt * 0.14;
      }
      this.orbit.theta += (this.orbit.targetTheta - this.orbit.theta) * 0.1;
      this.orbit.phi += (this.orbit.targetPhi - this.orbit.phi) * 0.1;
      this.orbit.radius += (this.orbit.targetRadius - this.orbit.radius) * 0.1;
      this.orbit.look.lerp(this.orbit.targetLook, 0.1);

      let sx = 0, sy = 0;
      if (this.shakeTime > 0) {
        this.shakeTime -= dt;
        const mag = this.shakeTime * 0.45;
        sx = (Math.random() - 0.5) * mag;
        sy = (Math.random() - 0.5) * mag;
      }

      const sinPhi = Math.sin(this.orbit.phi);
      this.camera.position.set(
        this.orbit.look.x + this.orbit.radius * sinPhi * Math.sin(this.orbit.theta) + sx,
        this.orbit.look.y + this.orbit.radius * Math.cos(this.orbit.phi) + sy,
        this.orbit.look.z + this.orbit.radius * sinPhi * Math.cos(this.orbit.theta)
      );
      this.camera.lookAt(this.orbit.look);

      this.starField.rotation.y = elapsed * 0.025;
      if (this.eventLight.intensity > 0.02) this.eventLight.intensity *= 0.96;

      // LV.1 动画
      if (this.currentLevel === 1 && this.l1Objs) {
        const o = this.l1Objs;
        const spin = o.yOn ? 1.8 : 0.25;
        o.gyro1.rotation.x = elapsed * spin;
        o.gyro1.rotation.y = elapsed * spin * 0.7;
        o.coreBall.position.y = 1.65 + Math.sin(elapsed * 2.6) * 0.09;
      }

      // LV.2 能量炮动画
      if (this.currentLevel === 2 && this.l2Cannon) {
        const o = this.l2Cannon;
        o.targetCore.rotation.y = elapsed * 1.1;
        o.targetCore.rotation.x = elapsed * 0.6;
        o.shieldWire.rotation.y = -elapsed * 0.8;
        o.targetGroup.position.y = 2.4 + Math.sin(elapsed * 2.4) * 0.18;
        o.towers.forEach((t, idx) => {
          t.orb.scale.setScalar(t.active ? 1.05 + Math.sin(elapsed * 7 + idx) * 0.12 : 0.72);
        });
      }

      // LV.3 满 2 进 1 多米诺动画
      if (this.currentLevel === 3 && this.l3Adder) {
        this.l3Adder.cells.forEach((c) => {
          c.bar.scale.y += (c.targetScaleY - c.bar.scale.y) * 0.16;
          c.bar.position.y = 0.82 + (c.bar.scale.y * 2.2) / 2;
        });
        if (this.l3Adder.alarm) {
          this.l3Adder.beaconMat.emissiveIntensity = 1.2 + Math.abs(Math.sin(elapsed * 9)) * 1.4;
        }
      }

      // LV.4 AI 芯片过热大作战动画
      if (this.currentLevel === 4 && this.l4Boss) {
        const o = this.l4Boss;
        o.mulCore.rotation.y = elapsed * (o.overheat ? 4.2 : 1.3);
        o.mulCore.rotation.x = elapsed * 0.75;
        const sc = o.mulCore.scale.x + (o.targetMulScale - o.mulCore.scale.x) * 0.12;
        o.mulCore.scale.set(sc, sc, sc);
        o.mulCore.position.y = 2.3 + Math.sin(elapsed * 2.5) * 0.12;

        o.shieldMat.opacity += (o.shieldTarget - o.shieldMat.opacity) * 0.12;
        o.shield.rotation.y = -elapsed * 1.8;

        o.bank16.group.position.y += (o.targetBank16Y - o.bank16.group.position.y) * 0.12;
        o.coreChip.group.position.y = o.overheat ? Math.abs(Math.sin(elapsed * 24)) * 0.12 : 0;
      }

      // 更新 3D 脉冲球
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i];
        p.t += dt / p.duration;
        if (p.t >= 1) {
          this.scene.remove(p.mesh);
          this.pulses.splice(i, 1);
          continue;
        }
        p.curve.getPoint(p.t, p.mesh.position);
      }

      // 更新 3D 激光束
      for (let i = this.lasers.length - 1; i >= 0; i--) {
        const l = this.lasers[i];
        l.life -= dt;
        const ratio = Math.max(0, l.life / l.maxLife);
        l.mat.opacity = ratio;
        l.mesh.scale.set(ratio * 1.4, 1, ratio * 1.4);
        if (l.life <= 0) {
          this.scene.remove(l.mesh);
          this.lasers.splice(i, 1);
        }
      }

      // 更新 3D 粒子火花
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.mesh.position.x += sp.vx;
        sp.mesh.position.y += sp.vy;
        sp.mesh.position.z += sp.vz;
        sp.vy -= 0.0085;
        sp.mesh.rotation.x += 0.15;
        sp.life -= sp.decay;
        sp.mesh.scale.setScalar(Math.max(0.01, sp.life));
        if (sp.life <= 0) {
          this.scene.remove(sp.mesh);
          this.sparks.splice(i, 1);
        }
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  global.ChipLab3D = ChipLab3D;
})(window);
