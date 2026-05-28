import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Eye, Brain, ShieldCheck, TrendingUp } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    icon: Eye,
    title: 'Reconocimiento de Patrones',
    description:
      'Nuestro motor analiza el grafico en busca de mas de 200 patrones reconocidos, desde los clasicos (hombro-cabeza-hombro, doble techo/suelo) hasta patrones armonicos avanzados (Gartley, Butterfly). Cada formacion se valida contra el contexto historico y el perfil de volumen para eliminar senales falsas.',
  },
  {
    icon: Brain,
    title: 'Flujo de Ordenes Institucional',
    description:
      'Decodificamos las huellas del dinero inteligente. Identificamos y mapeamos order blocks, fair value gaps, pools de liquidez y breaker blocks directamente sobre el grafico. Estas son las zonas donde las instituciones acumulan y distribuyen, los verdaderos motores del movimiento del precio.',
  },
  {
    icon: ShieldCheck,
    title: 'Gestion del Riesgo',
    description:
      'Cada senal incluye niveles precisos de entrada, stop-loss y take-profit calculados usando sizing ajustado a la volatilidad. Consideramos el ATR, la confluencia de soportes/resistencias y la estructura del mercado para garantizar que tu riesgo nunca exceda el umbral predefinido.',
  },
  {
    icon: TrendingUp,
    title: 'Contexto del Mercado',
    description:
      'El analisis tecnico por si solo es incompleto. Cruzamos los datos con las condiciones actuales del mercado: noticias macro, metricas on-chain, tasas de funding y correlacion con los mercados tradicionales para validar o advertir sobre cada configuracion de trade.',
  },
];

export default function Methodology() {
  const sectionRef = useRef<HTMLElement>(null);
  const innerImgRef = useRef<HTMLImageElement>(null);
  const stepsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sectionRef.current || !innerImgRef.current || !stepsRef.current) return;

    const localTriggers: ScrollTrigger[] = [];

    // Parallax zoom effect for the image
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: sectionRef.current,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1,
      },
    });
    tl.fromTo(
      innerImgRef.current,
      { yPercent: -20, scale: 1.2 },
      { yPercent: 20, scale: 1.5, ease: 'none' }
    );

    // Store the ScrollTrigger instance
    const st1 = tl.scrollTrigger;
    if (st1) localTriggers.push(st1);

    // Steps reveal animation
    const stepEls = stepsRef.current.children;
    const anim = gsap.fromTo(
      stepEls,
      { x: 60, opacity: 0 },
      {
        x: 0,
        opacity: 1,
        duration: 0.8,
        stagger: 0.15,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: stepsRef.current,
          start: 'top 80%',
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
      id="methodology"
      className="relative w-full py-24 md:py-32"
      style={{ background: '#FFFFFF' }}
    >
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">
          <div className="relative">
            <div
              className="sticky top-32 overflow-hidden"
              style={{ height: '500px' }}
            >
              <img
                ref={innerImgRef}
                src="/images/methodology-bg.jpg"
                alt="Metodologia de trading"
                className="w-full h-full object-cover will-change-transform"
                style={{ transformOrigin: 'center center' }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to bottom, transparent 60%, rgba(0,18,51,0.1) 100%)',
                }}
              />
            </div>
          </div>

          <div className="space-y-16">
            <div>
              <p className="text-caption mb-4" style={{ color: '#FFB703' }}>
                Metodologia
              </p>
              <h2 className="text-heading" style={{ color: '#001233' }}>
                Como funciona BitSignal
              </h2>
              <p className="text-body mt-4" style={{ color: 'rgba(0, 18, 51, 0.6)' }}>
                Nuestro pipeline de analisis de cuatro etapas combina el analisis
                tecnico clasico con la deteccion de flujo de ordenes de nivel
                institucional.
              </p>
            </div>

            <div ref={stepsRef} className="space-y-10">
              {STEPS.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <div
                    key={idx}
                    className="flex gap-5 items-start p-6 border border-transparent hover:border-amber/30 transition-all duration-500"
                    style={{ background: 'rgba(0, 18, 51, 0.02)' }}
                  >
                    <div
                      className="w-12 h-12 shrink-0 flex items-center justify-center"
                      style={{ background: 'rgba(255, 183, 3, 0.1)' }}
                    >
                      <Icon className="w-5 h-5" style={{ color: '#FFB703' }} />
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <span
                          className="text-caption"
                          style={{ color: 'rgba(0, 18, 51, 0.4)' }}
                        >
                          Paso {String(idx + 1).padStart(2, '0')}
                        </span>
                      </div>
                      <h3 className="text-lg font-medium mb-2" style={{ color: '#001233' }}>
                        {step.title}
                      </h3>
                      <p className="text-sm leading-relaxed" style={{ color: 'rgba(0, 18, 51, 0.6)' }}>
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
