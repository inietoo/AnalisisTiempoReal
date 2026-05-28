import { Activity } from 'lucide-react';

export default function Footer() {
  return (
    <footer id="footer" className="relative w-full py-20 md:py-28" style={{ background: '#001233' }}>
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        <div className="mb-16">
          <h2 className="text-heading text-white mb-6" style={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)' }}>
            Opera con precisión.
          </h2>
          <p className="text-body text-white/50 max-w-md">
            Únete a miles de traders que confían en BitSignal para su análisis técnico.
            Selecciona tu primer token y comprueba la diferencia.
          </p>
          <div className="mt-8">
            <a
              href="#analyzer"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('analyzer')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="pill-cta pill-cta-solid text-sm"
            >
              Empezar a Analizar
            </a>
          </div>
        </div>

        <div className="w-full h-px bg-white/10 mb-10" />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber" />
            <span className="text-white/60 text-sm">BitSignal</span>
          </div>

          <div className="flex items-center gap-6">
            <span className="text-white/40 text-sm">Plataforma</span>
            <span className="text-white/40 text-sm">Documentación</span>
            <span className="text-white/40 text-sm">Términos</span>
            <span className="text-white/40 text-sm">Privacidad</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-amber animate-pulse-amber" />
            <span className="text-white/40 text-xs font-mono">Sistema Online</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
