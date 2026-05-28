import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { TrendingUp, ArrowRight } from 'lucide-react';
import gsap from 'gsap';

export default function Hero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const priceNodesRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x001233, 10, 50);

    const aspect = window.innerWidth / window.innerHeight;
    const d = 20;
    const camera = new THREE.OrthographicCamera(
      -d * aspect, d * aspect, d, -d, 1, 1000
    );
    camera.position.set(20, 20, 20);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x001233, 1);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1);
    dirLight.position.set(10, 20, 10);
    scene.add(dirLight);

    // Bitcoin shape
    const btcShape = new THREE.Shape();
    btcShape.moveTo(-0.3, -0.5);
    btcShape.lineTo(-0.3, 0.5);
    btcShape.lineTo(0.1, 0.5);
    btcShape.bezierCurveTo(0.4, 0.5, 0.5, 0.3, 0.5, 0.1);
    btcShape.bezierCurveTo(0.5, -0.1, 0.4, -0.2, 0.2, -0.25);
    btcShape.bezierCurveTo(0.4, -0.3, 0.5, -0.4, 0.5, -0.5);
    btcShape.lineTo(-0.3, -0.5);
    const btcGeometry = new THREE.ShapeGeometry(btcShape);

    const rows = 40;
    const cols = 40;
    const spacing = 1.2;
    const totalInstances = rows * cols;

    const material = new THREE.MeshStandardMaterial({
      color: 0x001233,
      roughness: 0.4,
      metalness: 0.7,
      emissive: 0x000000,
      side: THREE.DoubleSide,
    });

    const instancedMesh = new THREE.InstancedMesh(btcGeometry, material, totalInstances);
    const dummy = new THREE.Object3D();
    const startX = -(cols * spacing) / 2;
    const startZ = -(rows * spacing) / 2;

    const rotations: number[] = new Array(totalInstances).fill(0);
    const rotationSpeeds: number[] = new Array(totalInstances).fill(0);

    for (let i = 0; i < totalInstances; i++) {
      const row = Math.floor(i / cols);
      const col = i % cols;
      dummy.position.set(startX + col * spacing, 0, startZ + row * spacing);
      dummy.rotation.set(0, Math.PI / 4, 0);
      dummy.scale.setScalar(0.4);
      dummy.updateMatrix();
      instancedMesh.setMatrixAt(i, dummy.matrix);
    }
    scene.add(instancedMesh);

    const planeGeometry = new THREE.PlaneGeometry(200, 200);
    const planeMaterial = new THREE.MeshBasicMaterial({ visible: false });
    const plane = new THREE.Mesh(planeGeometry, planeMaterial);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = 0;
    scene.add(plane);

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handleMouseMove = (event: MouseEvent) => {
      mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
      mouseRef.current = { x: mouse.x, y: mouse.y };
    };
    window.addEventListener('mousemove', handleMouseMove);

    // Price nodes
    const priceNodes: { x: number; y: number; z: number; price: string; speed: number }[] = [];
    for (let i = 0; i < 8; i++) {
      priceNodes.push({
        x: (Math.random() - 0.5) * 30,
        y: 2 + Math.random() * 3,
        z: (Math.random() - 0.5) * 30,
        price: (95000 + Math.random() * 15000).toFixed(2),
        speed: 0.005 + Math.random() * 0.01,
      });
    }

    let animationId: number;
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObject(plane);

      let ix = -1, iz = -1;
      if (intersects.length > 0) {
        const point = intersects[0].point;
        ix = Math.round((point.x - startX) / spacing);
        iz = Math.round((point.z - startZ) / spacing);
      }

      for (let i = 0; i < totalInstances; i++) {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const normRow = (row / (rows - 1)) * 2 - 1;
        const normCol = (col / (cols - 1)) * 2 - 1;

        if (ix >= 0 && iz >= 0) {
          const distance = Math.sqrt((ix - col) ** 2 + (iz - row) ** 2);
          if (distance < 12) {
            rotationSpeeds[i] += Math.min(0.02, 0.02 * (1 - distance / 12));
          }
        }

        rotationSpeeds[i] += 0.0005 * (1 + normRow * 0.5) + 0.0005 * (1 + normCol * 0.5);
        rotationSpeeds[i] *= 0.98;
        rotations[i] += rotationSpeeds[i];

        const angle = Math.abs(rotations[i] % (Math.PI * 2));
        const cycle = angle / (Math.PI * 2);

        let emissiveIntensity = 0;
        if (cycle <= 0.5) {
          const fadeIn = Math.min(1, cycle * 20);
          const fadeOut = Math.min(1, (0.5 - cycle) * 20);
          emissiveIntensity = Math.min(fadeIn, fadeOut);
        }

        material.emissive.setRGB(
          (255 / 255) * emissiveIntensity * 0.6,
          (183 / 255) * emissiveIntensity * 0.4,
          (3 / 255) * emissiveIntensity
        );

        instancedMesh.getMatrixAt(i, dummy.matrix);
        dummy.matrix.decompose(dummy.position, dummy.quaternion, dummy.scale);
        dummy.rotation.x = rotations[i];
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(i, dummy.matrix);
      }
      instancedMesh.instanceMatrix.needsUpdate = true;

      if (priceNodesRef.current) {
        const nodeEls = priceNodesRef.current.children;
        priceNodes.forEach((node, idx) => {
          node.y += Math.sin(Date.now() * node.speed) * 0.005;
          const vec = new THREE.Vector3(node.x, node.y, node.z);
          vec.project(camera);
          const x = (vec.x * 0.5 + 0.5) * window.innerWidth;
          const y = (-vec.y * 0.5 + 0.5) * window.innerHeight;
          if (nodeEls[idx]) {
            const el = nodeEls[idx] as HTMLElement;
            el.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
            el.style.opacity = vec.z < 1 && vec.z > -1 ? '1' : '0';
          }
        });
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const aspect = window.innerWidth / window.innerHeight;
      camera.left = -d * aspect;
      camera.right = d * aspect;
      camera.top = d;
      camera.bottom = -d;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    if (contentRef.current) {
      gsap.fromTo(
        contentRef.current.children,
        { y: 60, opacity: 0 },
        { y: 0, opacity: 1, duration: 1.2, stagger: 0.2, ease: 'power3.out', delay: 0.5 }
      );
    }

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      material.dispose();
      btcGeometry.dispose();
      planeGeometry.dispose();
    };
  }, []);

  const scrollToAnalyzer = () => {
    const el = document.getElementById('analyzer');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="relative w-full min-h-[100dvh] flex items-center justify-center overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0 }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at center, rgba(0,18,51,0.4) 0%, rgba(0,18,51,0.9) 100%)',
          zIndex: 1,
        }}
      />
      <div ref={priceNodesRef} className="absolute inset-0 pointer-events-none" style={{ zIndex: 2 }}>
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="absolute font-mono text-xs text-amber whitespace-nowrap"
            style={{ textShadow: '0 0 10px rgba(255,183,3,0.8)' }}
          >
            <span className="flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              {(95000 + i * 2000).toLocaleString('es-ES')}
            </span>
          </div>
        ))}
      </div>
      <div ref={contentRef} className="relative text-center px-6 max-w-4xl" style={{ zIndex: 10 }}>
        <p className="text-caption text-amber mb-6 opacity-0">Inteligencia Cripto</p>
        <h1 className="text-display text-white mb-6 opacity-0">
          Ve lo que otros no ven.
        </h1>
        <p className="text-body text-white/70 max-w-xl mx-auto mb-10 opacity-0">
          Análisis técnico en tiempo real con datos reales de Binance. Selecciona
          un token, elige el timeframe y obtén señales precisas con soportes,
          resistencias y niveles de entrada calculados sobre datos reales.
        </p>
        <div className="opacity-0">
          <button onClick={scrollToAnalyzer} className="pill-cta pill-cta-solid text-sm">
            Comenzar Análisis
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
