/**
 * 硅基创世纪 · 3D 交互式 AI 芯片实验室渲染引擎 (基于本地离线 Three.js)
 * 支持 360° 阻尼旋转、缩放、Raycaster 3D 点击交互、3D 电流脉冲球、物理火花粒子
 * 以及 LV.1 ~ LV.4 四个实时联动的立体芯片硬件实景！
 */
(function (global) {
  if (!global.THREE) {
    console.warn("Three.js not loaded, 3D stage disabled.");
    return;
  }

  const THREE = global.THREE;

  // 程序化生成芯片表面高清激光雕刻贴图
  function makeChipTexture(title, subtitle, accent = "#38bdf8", bg = "#0b1220") {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // 细腻拉丝微纹理
    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // 芯片外框和定位圆点（Pin 1 标识）
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, 464, 464);

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(68, 68, 14, 0, Math.PI * 2);
    ctx.fill();

    // 内部电路装饰线
    ctx.strokeStyle = "rgba(56,189,248,0.22)";
    ctx.lineWidth = 4;
    ctx.strokeRect(56, 56, 400, 400);

    // 激光铭文
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 74px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 256, 228);

    ctx.fillStyle = accent;
    ctx.font = "bold 36px Segoe UI, sans-serif";
    ctx.fillText(subtitle, 256, 316);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }

  // 程序化生成 PCB 主板铜箔网格贴图
  function makePcbTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#060d18";
    ctx.fillRect(0, 0, 1024, 1024);

    // 细网格
    ctx.strokeStyle = "rgba(34, 211, 238, 0.08)";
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

    // 粗装饰走线
    ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
    ctx.lineWidth = 3;
    for (let k = 0; k < 28; k++) {
      const x = (k * 97) % 900 + 60;
      const y = (k * 173) % 900 + 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 80, y);
      ctx.lineTo(x + 120, y + 40);
      ctx.stroke();
      ctx.fillStyle = "rgba(251, 191, 36, 0.35)";
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  // 创建带金色弯折引脚的 3D 芯片封装
  function createPackagedChip({ w = 2.6, h = 0.65, d = 2.6, pinsPerSide = 4, title = "CHIP", sub = "SILICON", accent = "#38bdf8" }) {
    const group = new THREE.Group();

    const topTex = makeChipTexture(title, sub, accent);
    const bodyMatSide = new THREE.MeshStandardMaterial({
      color: 0x111a2c,
      metalness: 0.55,
      roughness: 0.35,
    });
    const bodyMatTop = new THREE.MeshStandardMaterial({
      map: topTex,
      metalness: 0.35,
      roughness: 0.35,
      emissive: new THREE.Color(accent),
      emissiveIntensity: 0.08,
    });

    const materials = [bodyMatSide, bodyMatSide, bodyMatTop, bodyMatSide, bodyMatSide, bodyMatSide];
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), materials);
    body.position.y = h / 2 + 0.15;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // 底部发光边缘
    const glowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(accent),
      transparent: true,
      opacity: 0.4,
    });
    const glowBase = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.08, d + 0.1), glowMat);
    glowBase.position.y = 0.12;
    group.add(glowBase);

    // 金色引脚
    const pinMat = new THREE.MeshStandardMaterial({
      color: 0xf5b942,
      metalness: 0.9,
      roughness: 0.22,
    });
    const pinGeo = new THREE.BoxGeometry(0.14, 0.22, 0.34);

    for (let i = 0; i < pinsPerSide; i++) {
      const ratio = pinsPerSide === 1 ? 0 : (i / (pinsPerSide - 1) - 0.5);
      const offsetX = ratio * (w * 0.72);
      const offsetZ = ratio * (d * 0.72);

      // 前后排引脚
      const pFront = new THREE.Mesh(pinGeo, pinMat);
      pFront.position.set(offsetX, 0.14, d / 2 + 0.12);
      group.add(pFront);

      const pBack = new THREE.Mesh(pinGeo, pinMat);
      pBack.position.set(offsetX, 0.14, -d / 2 - 0.12);
      group.add(pBack);

      // 左右排引脚
      const pLeft = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.14), pinMat);
      pLeft.position.set(-w / 2 - 0.12, 0.14, offsetZ);
      group.add(pLeft);

      const pRight = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.14), pinMat);
      pRight.position.set(w / 2 + 0.12, 0.14, offsetZ);
      group.add(pRight);
    }

    return { group, body, bodyMatTop, glowMat };
  }

  class ChipLab3D {
    constructor(containerEl, callbacks = {}) {
      this.container = containerEl;
      this.callbacks = callbacks;
      this.currentLevel = 1;
      this.clock = new THREE.Clock();

      // 相机轨道参数（带平滑阻尼）
      this.orbit = {
        theta: 0.42,
        phi: 0.96,
        radius: 15.5,
        targetTheta: 0.42,
        targetPhi: 0.96,
        targetRadius: 15.5,
        targetLook: new THREE.Vector3(0, 0.9, 0),
        look: new THREE.Vector3(0, 0.9, 0),
        autoOrbit: true,
        dragging: false,
        lastX: 0,
        lastY: 0,
        movedDist: 0,
      };

      this.pulses = [];
      this.sparks = [];
      this.clickables = [];
      this.shakeTime = 0;

      this.initRenderer();
      this.initEnvironment();
      this.buildLevel1();
      this.buildLevel2();
      this.buildLevel3();
      this.buildLevel4();
      this.setLevel(1);
      this.bindInteractions();
      this.animate();
    }

    initRenderer() {
      const w = this.container.clientWidth || 900;
      const h = this.container.clientHeight || 380;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x050914);
      this.scene.fog = new THREE.FogExp2(0x050914, 0.022);

      this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.18;

      this.container.appendChild(this.renderer.domElement);

      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();

      window.addEventListener("resize", () => this.resize());
    }

    resize() {
      if (!this.container) return;
      const w = this.container.clientWidth || 900;
      const h = this.container.clientHeight || 380;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    initEnvironment() {
      // 主环境光与多色赛博补光
      this.scene.add(new THREE.AmbientLight(0x88b4e6, 0.68));

      const dirLight = new THREE.DirectionalLight(0xe0f2fe, 1.05);
      dirLight.position.set(8, 16, 10);
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.width = 1024;
      dirLight.shadow.mapSize.height = 1024;
      this.scene.add(dirLight);

      const cyanLight = new THREE.PointLight(0x22d3ee, 2.2, 32);
      cyanLight.position.set(-7, 6, 5);
      this.scene.add(cyanLight);

      const purpleLight = new THREE.PointLight(0xa78bfa, 1.6, 30);
      purpleLight.position.set(8, 5, -6);
      this.scene.add(purpleLight);

      // 动态事件灯光（用于脉冲闪耀/警报红光）
      this.eventLight = new THREE.PointLight(0x22d3ee, 0, 22);
      this.eventLight.position.set(0, 3.8, 1.5);
      this.scene.add(this.eventLight);

      // 3D PCB 硅基主板底座
      const pcbTex = makePcbTexture();
      const boardGeo = new THREE.BoxGeometry(18.5, 0.42, 10.2);
      const boardMats = [
        new THREE.MeshStandardMaterial({ color: 0x0f1d33, metalness: 0.7, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ color: 0x0f1d33, metalness: 0.7, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ map: pcbTex, metalness: 0.35, roughness: 0.45 }),
        new THREE.MeshStandardMaterial({ color: 0x070d19 }),
        new THREE.MeshStandardMaterial({ color: 0x0f1d33, metalness: 0.7, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ color: 0x0f1d33, metalness: 0.7, roughness: 0.35 }),
      ];
      this.board = new THREE.Mesh(boardGeo, boardMats);
      this.board.position.y = -0.21;
      this.board.receiveShadow = true;
      this.scene.add(this.board);

      // 主板外圈霓虹金属包边
      const rimGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(18.62, 0.46, 10.32));
      const rimMat = new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.5 });
      const rim = new THREE.LineSegments(rimGeo, rimMat);
      rim.position.y = -0.21;
      this.scene.add(rim);

      // 四角金色固定铜柱
      const boltGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.25, 16);
      const boltMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 });
      [
        [-8.6, 0.08, -4.5],
        [8.6, 0.08, -4.5],
        [-8.6, 0.08, 4.5],
        [8.6, 0.08, 4.5],
      ].forEach(([x, y, z]) => {
        const bolt = new THREE.Mesh(boltGeo, boltMat);
        bolt.position.set(x, y, z);
        this.scene.add(bolt);
      });

      // 悬浮背景数据星尘
      const starGeo = new THREE.BufferGeometry();
      const starCount = 180;
      const positions = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 42;
        positions[i * 3 + 1] = Math.random() * 14 - 1;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 32;
      }
      starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const starMat = new THREE.PointsMaterial({
        color: 0x38bdf8,
        size: 0.09,
        transparent: true,
        opacity: 0.55,
      });
      this.starField = new THREE.Points(starGeo, starMat);
      this.scene.add(this.starField);

      // 四个关卡的 3D 场景分组
      this.groups = {
        1: new THREE.Group(),
        2: new THREE.Group(),
        3: new THREE.Group(),
        4: new THREE.Group(),
      };
      Object.values(this.groups).forEach((g) => {
        g.visible = false;
        this.scene.add(g);
      });
    }

    // -----------------------------------------------------------------------
    // 辅助：创建 3D 发光弯曲导线管道
    // -----------------------------------------------------------------------
    createWire(points, color = 0x334155) {
      const curve = new THREE.CatmullRomCurve3(points);
      const geo = new THREE.TubeGeometry(curve, 24, 0.085, 8, false);
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.25,
        metalness: 0.4,
        roughness: 0.3,
      });
      const mesh = new THREE.Mesh(geo, mat);
      return { mesh, mat, curve };
    }

    // 发射 3D 发光脉冲球沿曲线高速流动
    spawnPulseAlongCurve(curve, color = 0x22d3ee, duration = 0.45) {
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 14, 14),
        new THREE.MeshBasicMaterial({ color })
      );
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 12, 12),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35 })
      );
      sphere.add(halo);
      this.scene.add(sphere);

      this.pulses.push({
        mesh: sphere,
        curve,
        t: 0,
        duration,
      });
    }

    // 在 3D 空间喷射物理重力火花或烟花粒子
    spawn3DSparks(origin, colorList = [0xfb7185, 0xfbbf24, 0xffffff], count = 48, power = 0.24) {
      const geo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
      for (let i = 0; i < count; i++) {
        const col = colorList[i % colorList.length];
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col }));
        mesh.position.copy(origin);
        const angle = Math.random() * Math.PI * 2;
        const up = 0.08 + Math.random() * power;
        const spd = 0.04 + Math.random() * power * 0.85;
        this.scene.add(mesh);
        this.sparks.push({
          mesh,
          vx: Math.cos(angle) * spd,
          vy: up,
          vz: Math.sin(angle) * spd,
          life: 1.0,
          decay: 0.014 + Math.random() * 0.014,
        });
      }
    }

    // =======================================================================
    // LEVEL 1: 3D 创世开关 NAND 芯片台（支持直接点击 3D 开关！）
    // =======================================================================
    buildLevel1() {
      const g = this.groups[1];

      const make3DSwitch = (x, z, label, key) => {
        const swGroup = new THREE.Group();
        swGroup.position.set(x, 0, z);

        const base = new THREE.Mesh(
          new THREE.BoxGeometry(1.7, 0.35, 1.4),
          new THREE.MeshStandardMaterial({ color: 0x162238, metalness: 0.6, roughness: 0.35 })
        );
        base.position.y = 0.18;
        base.userData = { action: "toggleL1", key };
        swGroup.add(base);
        this.clickables.push(base);

        // 拨杆枢轴
        const pivot = new THREE.Group();
        pivot.position.set(0, 0.36, 0);
        const lever = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.15, 1.05, 14),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 })
        );
        lever.position.y = 0.52;
        lever.userData = { action: "toggleL1", key };
        this.clickables.push(lever);

        const capMat = new THREE.MeshStandardMaterial({
          color: 0x475569,
          emissive: 0x1e293b,
          emissiveIntensity: 0.3,
        });
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), capMat);
        cap.position.y = 1.08;
        cap.userData = { action: "toggleL1", key };
        this.clickables.push(cap);

        pivot.add(lever, cap);
        pivot.rotation.z = 0.45; // OFF 倾斜角
        swGroup.add(pivot);

        // 状态灯环
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 10, 24), ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.37;
        swGroup.add(ring);

        g.add(swGroup);
        return { group: swGroup, pivot, capMat, ringMat };
      };

      const swA = make3DSwitch(-5.8, -1.8, "A", "a");
      const swB = make3DSwitch(-5.8, 1.8, "B", "b");

      // 中央 3D NAND 芯片封装
      const nandChip = createPackagedChip({
        w: 3.1,
        h: 0.85,
        d: 3.1,
        pinsPerSide: 5,
        title: "NAND",
        sub: "4 TRANSISTORS",
        accent: "#22d3ee",
      });
      g.add(nandChip.group);

      // 芯片上方 4 颗悬浮透明晶体管能量核
      const transistors = [];
      const tOffsets = [
        [-0.55, 1.35, -0.55],
        [0.55, 1.35, -0.55],
        [-0.55, 1.35, 0.55],
        [0.55, 1.35, 0.55],
      ];
      tOffsets.forEach(([tx, ty, tz]) => {
        const tm = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x22d3ee,
          emissiveIntensity: 0.8,
          metalness: 0.3,
          roughness: 0.2,
        });
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), tm);
        orb.position.set(tx, ty, tz);
        g.add(orb);
        transistors.push({ mesh: orb, mat: tm });
      });

      // 右侧输出能量核心球 + 陀螺双光环
      const outGroup = new THREE.Group();
      outGroup.position.set(5.8, 0, 0);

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
        metalness: 0.2,
      });
      const coreBall = new THREE.Mesh(new THREE.IcosahedronGeometry(0.88, 2), coreMat);
      coreBall.position.y = 1.65;
      outGroup.add(coreBall);

      const ringMat1 = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.85 });
      const gyro1 = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.055, 12, 42), ringMat1);
      gyro1.position.y = 1.65;
      outGroup.add(gyro1);

      const ringMat2 = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.65 });
      const gyro2 = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.04, 12, 42), ringMat2);
      gyro2.position.y = 1.65;
      outGroup.add(gyro2);

      g.add(outGroup);

      // 3D 导线
      const wireA = this.createWire([
        new THREE.Vector3(-4.9, 0.22, -1.8),
        new THREE.Vector3(-3.2, 0.22, -1.8),
        new THREE.Vector3(-2.3, 0.22, -0.7),
        new THREE.Vector3(-1.6, 0.22, -0.7),
      ]);
      const wireB = this.createWire([
        new THREE.Vector3(-4.9, 0.22, 1.8),
        new THREE.Vector3(-3.2, 0.22, 1.8),
        new THREE.Vector3(-2.3, 0.22, 0.7),
        new THREE.Vector3(-1.6, 0.22, 0.7),
      ]);
      const wireY = this.createWire(
        [
          new THREE.Vector3(1.6, 0.22, 0),
          new THREE.Vector3(3.6, 0.22, 0),
          new THREE.Vector3(4.9, 0.22, 0),
        ],
        0x22d3ee
      );
      g.add(wireA.mesh, wireB.mesh, wireY.mesh);

      this.l1Objs = {
        swA,
        swB,
        wireA,
        wireB,
        wireY,
        nandChip,
        transistors,
        coreBall,
        coreMat,
        gyro1,
        gyro2,
        ringMat1,
        ringMat2,
        yOn: true,
      };
    }

    updateLevel1(a, b, y, animate = true) {
      const o = this.l1Objs;
      o.yOn = y === 1;

      // 拨杆翻转与底座灯光
      const setSw = (sw, val) => {
        sw.pivot.rotation.z = val === 1 ? -0.45 : 0.45;
        sw.capMat.color.setHex(val === 1 ? 0x22d3ee : 0x475569);
        sw.capMat.emissive.setHex(val === 1 ? 0x22d3ee : 0x0f172a);
        sw.capMat.emissiveIntensity = val === 1 ? 1.1 : 0.2;
        sw.ringMat.color.setHex(val === 1 ? 0x22d3ee : 0x334155);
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

      // 核心球点亮状态
      o.coreMat.color.setHex(y === 1 ? 0x67e8f9 : 0x1e293b);
      o.coreMat.emissive.setHex(y === 1 ? 0x22d3ee : 0x090f1c);
      o.coreMat.emissiveIntensity = y === 1 ? 1.6 : 0.15;
      o.ringMat1.color.setHex(y === 1 ? 0x22d3ee : 0x334155);
      o.ringMat2.opacity = y === 1 ? 0.75 : 0.18;

      if (animate && this.currentLevel === 1) {
        if (a === 1) this.spawnPulseAlongCurve(o.wireA.curve, 0x22d3ee, 0.35);
        if (b === 1) this.spawnPulseAlongCurve(o.wireB.curve, 0x22d3ee, 0.35);
        setTimeout(() => {
          if (this.currentLevel === 1) {
            this.spawnPulseAlongCurve(o.wireY.curve, y === 1 ? 0x22d3ee : 0xfbbf24, 0.35);
          }
        }, 160);
      }
    }

    // =======================================================================
    // LEVEL 2: 3D 8-Bit 行波进位全加器矩阵 + 溢出警报塔
    // =======================================================================
    buildLevel2() {
      const g = this.groups[2];
      const cells = [];
      const bridges = [];

      // Bit 7 在左，Bit 0 在右
      for (let i = 0; i < 8; i++) {
        const x = (3.5 - i) * 1.85 + 1.15; // i=0 最右, i=7 靠左
        const chip = createPackagedChip({
          w: 1.32,
          h: 0.55,
          d: 1.8,
          pinsPerSide: 3,
          title: `FA${i}`,
          sub: `2^${i}`,
          accent: "#38bdf8",
        });
        chip.group.position.set(x, 0, 0);
        g.add(chip.group);

        // 顶部 3D 结果光柱
        const barMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          emissive: 0x0f172a,
          emissiveIntensity: 0.2,
          metalness: 0.3,
          roughness: 0.2,
        });
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.2, 16), barMat);
        bar.position.set(x, 0.85, 0);
        bar.scale.y = 0.08;
        g.add(bar);

        // 前排 A、B 输入电平指示柱
        const ledAMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
        const ledA = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.42), ledAMat);
        ledA.position.set(x - 0.32, 0.14, 1.85);
        g.add(ledA);

        const ledBMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
        const ledB = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.42), ledBMat);
        ledB.position.set(x + 0.32, 0.14, 1.85);
        g.add(ledB);

        cells.push({
          i,
          x,
          chip,
          bar,
          barMat,
          targetScaleY: 0.08,
          ledAMat,
          ledBMat,
        });
      }

      // 进位铜桥：从 Bit i 飞到 Bit i+1
      for (let i = 0; i < 7; i++) {
        const fromX = cells[i].x;
        const toX = cells[i + 1].x;
        const midX = (fromX + toX) / 2;
        const wire = this.createWire(
          [
            new THREE.Vector3(fromX - 0.55, 0.55, -0.45),
            new THREE.Vector3(midX, 1.25, -0.45),
            new THREE.Vector3(toX + 0.55, 0.55, -0.45),
          ],
          0x475569
        );
        g.add(wire.mesh);
        bridges.push(wire);
      }

      // 最左侧 3D 溢出警报灯塔
      const tower = new THREE.Group();
      tower.position.set(-7.35, 0, 0);
      const tBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.95, 1.4, 18),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 })
      );
      tBase.position.y = 0.7;
      tower.add(tBase);

      const beaconMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        emissive: 0x1e293b,
        emissiveIntensity: 0.2,
        transparent: true,
        opacity: 0.9,
      });
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 18), beaconMat);
      beacon.position.y = 1.95;
      tower.add(beacon);

      const ovfBridge = this.createWire(
        [
          new THREE.Vector3(cells[7].x - 0.55, 0.55, -0.45),
          new THREE.Vector3(-6.45, 1.5, -0.2),
          new THREE.Vector3(-7.35, 1.9, 0),
        ],
        0x475569
      );
      g.add(tower, ovfBridge.mesh);

      this.l2Objs = { cells, bridges, ovfBridge, beacon, beaconMat, alarm: false };
    }

    syncLevel2Inputs(aVal, bVal) {
      const o = this.l2Objs;
      for (let i = 0; i < 8; i++) {
        const ba = (aVal >> i) & 1;
        const bb = (bVal >> i) & 1;
        o.cells[i].ledAMat.color.setHex(ba ? 0x22d3ee : 0x334155);
        o.cells[i].ledBMat.color.setHex(bb ? 0xa78bfa : 0x334155);
      }
    }

    resetLevel2Visual() {
      const o = this.l2Objs;
      o.alarm = false;
      o.beaconMat.color.setHex(0x475569);
      o.beaconMat.emissive.setHex(0x1e293b);
      o.beaconMat.emissiveIntensity = 0.2;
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
      });
    }

    pulseLevel2Bit(bitIndex, sumBit, carryOut) {
      const o = this.l2Objs;
      const cell = o.cells[bitIndex];
      if (!cell) return;

      cell.targetScaleY = sumBit === 1 ? 1.0 : 0.14;
      cell.barMat.color.setHex(sumBit === 1 ? 0x22d3ee : 0x334155);
      cell.barMat.emissive.setHex(sumBit === 1 ? 0x22d3ee : 0x0f172a);
      cell.barMat.emissiveIntensity = sumBit === 1 ? 1.4 : 0.15;
      cell.chip.glowMat.color.setHex(carryOut === 1 ? 0xfbbf24 : 0x22d3ee);

      if (carryOut === 1) {
        if (bitIndex < 7) {
          const br = o.bridges[bitIndex];
          br.mat.color.setHex(0xfbbf24);
          br.mat.emissive.setHex(0xfbbf24);
          br.mat.emissiveIntensity = 1.0;
          this.spawnPulseAlongCurve(br.curve, 0xfbbf24, 0.22);
        } else {
          o.ovfBridge.mat.color.setHex(0xfb7185);
          o.ovfBridge.mat.emissive.setHex(0xfb7185);
          o.ovfBridge.mat.emissiveIntensity = 1.4;
          this.spawnPulseAlongCurve(o.ovfBridge.curve, 0xfb7185, 0.26);
          o.alarm = true;
          o.beaconMat.color.setHex(0xfb7185);
          o.beaconMat.emissive.setHex(0xfb7185);
          o.beaconMat.emissiveIntensity = 2.0;
          this.triggerShake(0.45);
          this.spawn3DSparks(new THREE.Vector3(-7.35, 2.3, 0), [0xfb7185, 0xfbbf24, 0xffffff], 50, 0.25);
        }
      }
    }

    // =======================================================================
    // LEVEL 3: 3D AI 心脏 MAC 乘累加引擎（4-bit 变形 + 零值护盾 + 能量柱 + 全息雨伞/太阳）
    // =======================================================================
    buildLevel3() {
      const g = this.groups[3];

      // 左侧 4 座输入特征发射井
      const emitters = [];
      const zPos = [-3.0, -1.0, 1.0, 3.0];
      const colors = [0x38bdf8, 0x22d3ee, 0xa78bfa, 0xfbbf24];
      zPos.forEach((z, idx) => {
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62, 0.72, 0.35, 18),
          new THREE.MeshStandardMaterial({ color: 0x162238, metalness: 0.7, roughness: 0.3 })
        );
        base.position.set(-6.2, 0.18, z);
        g.add(base);

        const colMat = new THREE.MeshStandardMaterial({
          color: colors[idx],
          emissive: colors[idx],
          emissiveIntensity: 0.85,
          transparent: true,
          opacity: 0.9,
        });
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.2, 14), colMat);
        col.position.set(-6.2, 0.35, z);
        g.add(col);

        const wire = this.createWire(
          [
            new THREE.Vector3(-5.6, 0.3, z),
            new THREE.Vector3(-3.2, 0.3, z * 0.5),
            new THREE.Vector3(-1.4, 0.8, 0),
          ],
          colors[idx]
        );
        g.add(wire.mesh);
        emitters.push({ col, wire, z });
      });

      // 中央 3D 乘法器能量核心（可动态在 8-bit 大核心 vs 4-bit 精简核心间变形！）
      const mulGroup = new THREE.Group();
      mulGroup.position.set(-0.3, 1.65, 0);

      const mulChipBase = createPackagedChip({
        w: 3.0,
        h: 0.55,
        d: 3.0,
        pinsPerSide: 5,
        title: "MAC",
        sub: "NAND MUL CORE",
        accent: "#a78bfa",
      });
      mulChipBase.group.position.set(-0.3, 0, 0);
      g.add(mulChipBase.group);

      const mulCoreMat = new THREE.MeshStandardMaterial({
        color: 0xa78bfa,
        emissive: 0x8b5cf6,
        emissiveIntensity: 0.9,
        metalness: 0.4,
        roughness: 0.2,
      });
      const mulCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 1), mulCoreMat);
      mulGroup.add(mulCore);

      // 零值跳过节能翡翠护盾
      const shieldMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        wireframe: true,
        transparent: true,
        opacity: 0,
      });
      const shield = new THREE.Mesh(new THREE.SphereGeometry(1.55, 16, 12), shieldMat);
      mulGroup.add(shield);
      g.add(mulGroup);

      // 通向右侧累加器能量柱的导管
      const accWire = this.createWire(
        [
          new THREE.Vector3(1.1, 1.2, 0),
          new THREE.Vector3(3.4, 1.2, 0),
          new THREE.Vector3(5.2, 0.8, 0),
        ],
        0xfbbf24
      );
      g.add(accWire.mesh);

      // 右侧 16-bit 累加器透明玻璃能量槽 + 阈值激光环
      const accGroup = new THREE.Group();
      accGroup.position.set(5.6, 0, 0);

      const accPedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.45, 1.65, 0.45, 24),
        new THREE.MeshStandardMaterial({ color: 0x162238, metalness: 0.7, roughness: 0.3 })
      );
      accPedestal.position.y = 0.22;
      accGroup.add(accPedestal);

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.22,
        roughness: 0.1,
        metalness: 0.1,
      });
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 3.8, 24, 1, true), glassMat);
      glass.position.y = 2.35;
      accGroup.add(glass);

      // 液态能量柱
      const liquidMat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.2,
        transparent: true,
        opacity: 0.9,
      });
      const liquid = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 3.6, 24), liquidMat);
      liquid.position.y = 0.48;
      liquid.scale.y = 0.02;
      accGroup.add(liquid);

      // 80 阈值激光环（在 66.6% 高度处）
      const threshRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.32, 0.055, 10, 36),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      threshRing.rotation.x = Math.PI / 2;
      threshRing.position.y = 0.45 + 3.6 * 0.666;
      accGroup.add(threshRing);

      // 顶部全息决策图标：雨伞 vs 太阳
      const umbrellaGroup = new THREE.Group();
      umbrellaGroup.position.set(0, 4.9, 0);
      const canopy = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.1, side: THREE.DoubleSide })
      );
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 1.15, 10),
        new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
      );
      handle.position.y = -0.3;
      umbrellaGroup.add(canopy, handle);
      umbrellaGroup.visible = false;
      accGroup.add(umbrellaGroup);

      const sunGroup = new THREE.Group();
      sunGroup.position.set(0, 4.9, 0);
      const sunOrb = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.68, 1),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.4 })
      );
      const sunHalo = new THREE.Mesh(
        new THREE.TorusGeometry(1.02, 0.05, 10, 32),
        new THREE.MeshBasicMaterial({ color: 0xfde68a })
      );
      sunGroup.add(sunOrb, sunHalo);
      sunGroup.visible = false;
      accGroup.add(sunGroup);

      g.add(accGroup);

      this.l3Objs = {
        emitters,
        mulGroup,
        mulCore,
        mulCoreMat,
        shield,
        shieldMat,
        accWire,
        liquid,
        liquidMat,
        targetLiquidRatio: 0.02,
        targetMulScale: 1.0,
        shieldAlpha: 0,
        umbrellaGroup,
        sunGroup,
      };
    }

    syncLevel3Config(features, inputWidth) {
      const o = this.l3Objs;
      o.targetMulScale = inputWidth === 4 ? 0.62 : 1.0;
      o.mulCoreMat.color.setHex(inputWidth === 4 ? 0x34d399 : 0xa78bfa);
      o.mulCoreMat.emissive.setHex(inputWidth === 4 ? 0x10b981 : 0x8b5cf6);

      features.forEach((f, idx) => {
        if (!o.emitters[idx]) return;
        const h = Math.max(0.08, (f.x / 15) * 1.1);
        o.emitters[idx].col.scale.y = h;
        o.emitters[idx].col.position.y = 0.35 + (h * 2.2) / 2;
      });
    }

    resetLevel3Run() {
      const o = this.l3Objs;
      o.targetLiquidRatio = 0.02;
      o.shieldAlpha = 0;
      o.umbrellaGroup.visible = false;
      o.sunGroup.visible = false;
      o.liquidMat.color.setHex(0x22d3ee);
      o.liquidMat.emissive.setHex(0x06b6d4);
    }

    pulseLevel3Step(idx, accValue, skipped) {
      const o = this.l3Objs;
      const em = o.emitters[idx];
      if (em) {
        this.spawnPulseAlongCurve(em.wire.curve, skipped ? 0x34d399 : 0x22d3ee, 0.28);
      }
      if (skipped) {
        o.shieldAlpha = 0.9;
      } else {
        setTimeout(() => {
          if (this.currentLevel === 3) {
            this.spawnPulseAlongCurve(o.accWire.curve, 0xfbbf24, 0.28);
          }
        }, 180);
      }
      o.targetLiquidRatio = Math.max(0.02, Math.min(1.0, accValue / 120));
      if (accValue >= 80) {
        o.liquidMat.color.setHex(0x38bdf8);
        o.liquidMat.emissive.setHex(0x0ea5e9);
      }
    }

    finishLevel3Decision(score) {
      const o = this.l3Objs;
      const rain = score >= 80;
      o.umbrellaGroup.visible = rain;
      o.sunGroup.visible = !rain;
      this.spawn3DSparks(
        new THREE.Vector3(5.6, 4.7, 0),
        rain ? [0x38bdf8, 0x22d3ee, 0xffffff] : [0xfbbf24, 0xfde68a, 0x34d399],
        36,
        0.2
      );
    }

    // =======================================================================
    // LEVEL 4: BOSS 关 — 3D 混合精度 Tensor Core 爆缸与模块组装
    // =======================================================================
    buildLevel4() {
      const g = this.groups[4];

      // 中央巨型 Tensor Core 主芯片
      const core = createPackagedChip({
        w: 4.4,
        h: 1.15,
        d: 4.4,
        pinsPerSide: 7,
        title: "TENSOR",
        sub: "MIXED PRECISION",
        accent: "#fb7185",
      });
      g.add(core.group);

      // 散热能量环
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.7 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.08, 12, 56), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.5;
      g.add(ring);

      // 三组可动态升降的累加器寄存器显存排（8-bit 始终存在，16-bit 升起第二组，24-bit 升起第三组）
      const makeBank = (xPos, label, accent) => {
        const bank = createPackagedChip({
          w: 2.1,
          h: 0.8,
          d: 3.8,
          pinsPerSide: 5,
          title: label,
          sub: "ACC BANK",
          accent,
        });
        bank.group.position.set(xPos, 0, 0);
        g.add(bank.group);
        return bank;
      };

      const bank8 = makeBank(-4.7, "8-BIT", "#fb7185");
      const bank16 = makeBank(4.7, "+8 BIT", "#34d399");
      const bank24 = makeBank(0, "+8 BIT", "#fbbf24");
      bank24.group.position.set(0, -1.5, -3.55);
      bank24.group.rotation.y = Math.PI / 2;
      bank16.group.position.y = -1.5;

      this.l4Objs = {
        core,
        ring,
        ringMat,
        bank8,
        bank16,
        bank24,
        targetBank16Y: -1.5,
        targetBank24Y: -1.5,
        state: "idle", // idle | crash | safe
      };
    }

    syncLevel4Arch(accWidth) {
      const o = this.l4Objs;
      o.targetBank16Y = accWidth >= 16 ? 0 : -1.5;
      o.targetBank24Y = accWidth >= 24 ? 0 : -1.5;
      if (accWidth >= 16) {
        o.ringMat.color.setHex(0x34d399);
        o.core.glowMat.color.setHex(0x34d399);
      } else {
        o.ringMat.color.setHex(0xfb7185);
        o.core.glowMat.color.setHex(0xfb7185);
      }
    }

    triggerLevel4Result(isCrash) {
      const o = this.l4Objs;
      o.state = isCrash ? "crash" : "safe";
      if (isCrash) {
        o.ringMat.color.setHex(0xfb7185);
        o.core.glowMat.color.setHex(0xfb7185);
        o.core.bodyMatTop.emissive.setHex(0xfb7185);
        o.core.bodyMatTop.emissiveIntensity = 0.9;
        this.eventLight.color.setHex(0xfb7185);
        this.eventLight.intensity = 5.5;
        this.triggerShake(0.65);
        this.spawn3DSparks(new THREE.Vector3(0, 1.5, 0), [0xfb7185, 0xf97316, 0xfbbf24, 0xffffff], 80, 0.34);
      } else {
        o.ringMat.color.setHex(0x34d399);
        o.core.glowMat.color.setHex(0x34d399);
        o.core.bodyMatTop.emissive.setHex(0x34d399);
        o.core.bodyMatTop.emissiveIntensity = 0.45;
        this.eventLight.color.setHex(0x34d399);
        this.eventLight.intensity = 3.8;
        this.spawn3DSparks(new THREE.Vector3(0, 2.2, 0), [0x34d399, 0x22d3ee, 0xfbbf24, 0xa78bfa], 90, 0.36);
      }
    }

    // =======================================================================
    // 关卡切换、视角控制与鼠标交互
    // =======================================================================
    setLevel(lvl) {
      this.currentLevel = lvl;
      Object.entries(this.groups).forEach(([k, g]) => {
        g.visible = Number(k) === lvl;
      });
      this.eventLight.intensity = 0;

      // 每个关卡专属电影机位
      const presets = {
        1: { theta: 0.36, phi: 0.98, radius: 14.8, look: [0, 0.9, 0] },
        2: { theta: 0.14, phi: 0.92, radius: 17.5, look: [-0.2, 0.8, 0.2] },
        3: { theta: 0.26, phi: 0.95, radius: 16.5, look: [0.1, 1.5, 0] },
        4: { theta: 0.55, phi: 0.96, radius: 14.2, look: [0, 0.9, -0.3] },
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
        } else if (this.currentLevel === 1) {
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const hits = this.raycaster.intersectObjects(this.clickables, false);
          dom.style.cursor = hits.length > 0 ? "pointer" : "grab";
        } else {
          dom.style.cursor = "grab";
        }
      });

      dom.addEventListener("pointerup", (e) => {
        if (this.orbit.dragging && this.orbit.movedDist < 6 && this.currentLevel === 1) {
          const rect = dom.getBoundingClientRect();
          this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const hits = this.raycaster.intersectObjects(this.clickables, false);
          if (hits.length > 0 && hits[0].object.userData.action === "toggleL1") {
            if (this.callbacks.onToggleL1) {
              this.callbacks.onToggleL1(hits[0].object.userData.key);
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

    // =======================================================================
    // 主渲染循环 (60 FPS)
    // =======================================================================
    animate() {
      requestAnimationFrame(() => this.animate());
      const dt = Math.min(0.05, this.clock.getDelta());
      const elapsed = this.clock.elapsedTime;

      // 相机阻尼插值 + 轻柔自动巡航
      if (this.orbit.autoOrbit && !this.orbit.dragging) {
        this.orbit.targetTheta += dt * 0.14;
      }
      this.orbit.theta += (this.orbit.targetTheta - this.orbit.theta) * 0.09;
      this.orbit.phi += (this.orbit.targetPhi - this.orbit.phi) * 0.09;
      this.orbit.radius += (this.orbit.targetRadius - this.orbit.radius) * 0.09;
      this.orbit.look.lerp(this.orbit.targetLook, 0.1);

      let sx = 0, sy = 0;
      if (this.shakeTime > 0) {
        this.shakeTime -= dt;
        const mag = this.shakeTime * 0.42;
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

      // 背景星尘缓缓旋转
      this.starField.rotation.y = elapsed * 0.025;

      // 动态事件灯光渐隐
      if (this.eventLight.intensity > 0.02) {
        this.eventLight.intensity *= 0.965;
      }

      // 关卡专属连续动画
      if (this.currentLevel === 1 && this.l1Objs) {
        const o = this.l1Objs;
        const spin = o.yOn ? 1.8 : 0.25;
        o.gyro1.rotation.x = elapsed * spin;
        o.gyro1.rotation.y = elapsed * spin * 0.7;
        o.gyro2.rotation.y = -elapsed * spin * 1.1;
        o.gyro2.rotation.z = elapsed * spin * 0.5;
        o.coreBall.position.y = 1.65 + Math.sin(elapsed * 2.6) * 0.09;
        o.transistors.forEach((t, i) => {
          t.mesh.rotation.y = elapsed * 1.6 + i;
          t.mesh.position.y = 1.35 + Math.sin(elapsed * 3 + i * 1.5) * 0.08;
        });
      }

      if (this.currentLevel === 2 && this.l2Objs) {
        this.l2Objs.cells.forEach((c) => {
          c.bar.scale.y += (c.targetScaleY - c.bar.scale.y) * 0.16;
          c.bar.position.y = 0.72 + (c.bar.scale.y * 2.2) / 2;
        });
        if (this.l2Objs.alarm) {
          this.l2Objs.beaconMat.emissiveIntensity = 1.1 + Math.abs(Math.sin(elapsed * 9)) * 1.4;
        }
      }

      if (this.currentLevel === 3 && this.l3Objs) {
        const o = this.l3Objs;
        o.mulCore.rotation.y = elapsed * 1.3;
        o.mulCore.rotation.x = elapsed * 0.7;
        const s = o.mulCore.scale.x + (o.targetMulScale - o.mulCore.scale.x) * 0.12;
        o.mulCore.scale.set(s, s, s);
        o.mulGroup.position.y = 1.7 + Math.sin(elapsed * 2.4) * 0.1;

        o.shieldAlpha *= 0.96;
        o.shieldMat.opacity = o.shieldAlpha;
        o.shield.rotation.y = -elapsed * 2.2;

        o.liquid.scale.y += (o.targetLiquidRatio - o.liquid.scale.y) * 0.12;
        o.liquid.position.y = 0.45 + (o.liquid.scale.y * 3.6) / 2;

        if (o.umbrellaGroup.visible) {
          o.umbrellaGroup.rotation.y = elapsed * 1.1;
          o.umbrellaGroup.position.y = 4.95 + Math.sin(elapsed * 3) * 0.12;
        }
        if (o.sunGroup.visible) {
          o.sunGroup.rotation.y = elapsed * 1.4;
          o.sunGroup.rotation.z = elapsed * 0.6;
        }
      }

      if (this.currentLevel === 4 && this.l4Objs) {
        const o = this.l4Objs;
        o.bank16.group.position.y += (o.targetBank16Y - o.bank16.group.position.y) * 0.12;
        o.bank24.group.position.y += (o.targetBank24Y - o.bank24.group.position.y) * 0.12;
        o.ring.rotation.z = elapsed * (o.state === "crash" ? 3.5 : 0.8);
        if (o.state === "crash") {
          o.core.group.position.y = Math.abs(Math.sin(elapsed * 26)) * 0.14;
        } else {
          o.core.group.position.y += (0 - o.core.group.position.y) * 0.15;
        }
      }

      // 更新 3D 电流脉冲球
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

      // 更新 3D 物理火花粒子
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.mesh.position.x += sp.vx;
        sp.mesh.position.y += sp.vy;
        sp.mesh.position.z += sp.vz;
        sp.vy -= 0.0085;
        sp.mesh.rotation.x += 0.14;
        sp.mesh.rotation.y += 0.12;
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
