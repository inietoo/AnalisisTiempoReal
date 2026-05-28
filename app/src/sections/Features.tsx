import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Zap, Target, BarChart3, Globe, Lock, Clock } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const FEATURES = [
  {
    icon: Zap,
    title: 'Analisis en Tiempo Real',
    description:
      'Obtén desgloses técnicos completos en menos de 3 segundos. Nuestro pipeline procesa los datos del exchange y entrega senales accionables mas rapido que cualquier analisis manual.',
  },
  {
    icon: Target,
    title: 'Senales de Precision',
    description:
      'Cada configuracion incluye puntos de entrada exactos, multiples objetivos de take-profit y niveles de stop-loss ajustados a la volatilidad. Sin conjeturas, solo precision de nivel institucional.',
  },
  {
    icon: BarChart3,
    title: '+200 Patrones',
    description:
      'Desde patrones de velas clasicos hasta formaciones armonicas avanzadas. Nuestro motor reconoce todo el espectro del analisis tecnico profesional.',
  },
  {
    icon: Globe,
    title: 'Contexto del Mercado',
    description:
      'Las senales se validan contra las condiciones actuales del mercado: noticias macro, metricas on-chain, tasas de funding y correlaciones entre activos.',
  },
  {
    icon: Lock,
    title: 'Privado y Seguro',
    description:
      'Los datos se procesan directamente en tu navegador. No almacenamos informacion de tus analisis. Tu estrategia de trading es tuya y solo tuya.',
  },
  {
    icon: Clock,
    title: 'Todos los Timeframes',
    description:
      'Analiza desde setups de scalping de 1 minuto hasta trades de swing semanal. Nuestro motor adapta sus parametros segun el timeframe seleccionado.',
  },
];

export default function Features() {
  const sectionRef = useRef<HTMLElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sectionRef.current || !cardsRef.current) return;

    const localTriggers: ScrollTrigger[] = [];

    const cards = cardsRef.current.children;
    const anim = gsap.fromTo(
      cards,
      { y: 40, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.6,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: cardsRef.current,
          start: 'top 85%',
          toggleActions: 'play none none none',
        },
      }
    );

    if (anim.scrollTrigger) localTriggers.push(anim.scrollTrigger);

    return () => {
      localTriggers.forEach((st) => st.kill());
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="features"
      className="relative w-full py-24 md:py-32"
      style={{ background: '#001233' }}
    >
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: `url('/images/data-flow.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, #001233 0%, rgba(0,18,51,0.95) 50%, #001233 100%)',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-6 md:px-10">
        <div className="text-center mb-16">
          <p className="text-caption text-amber mb-4">Caracteristicas</p>
          <h2 className="text-heading text-white mb-4">
            Todo lo que necesitas para operar con confianza
          </h2>
          <p className="text-body text-white/60 max-w-lg mx-auto">
            Herramientas de analisis de nivel institucional, ahora accesibles
            para todo trader. Sin configuracion compleja.
          </p>
        </div>

        <div
          ref={cardsRef}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {FEATURES.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <div
                key={idx}
                className="group glass-panel p-6 hover:bg-white/[0.08] transition-all duration-500 cursor-default"
              >
                <div className="w-12 h-12 bg-amber/10 flex items-center justify-center mb-5 group-hover:bg-amber/20 transition-colors duration-500">
                  <Icon className="w-5 h-5 text-amber" />
                </div>
                <h3 className="text-white font-medium mb-3">
                  {feature.title}
                </h3>
                <p className="text-white/50 text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
