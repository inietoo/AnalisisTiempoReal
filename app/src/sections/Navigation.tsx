import { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';

export default function Navigation() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-[1000] h-16 flex items-center justify-between px-6 md:px-10 transition-all duration-500 ${
        scrolled ? 'glass-nav' : 'bg-transparent'
      }`}
    >
      <div className="flex items-center gap-2">
        <Activity className="w-5 h-5 text-amber" />
        <span className="text-white font-medium text-sm tracking-wide">
          BitSignal
        </span>
      </div>

      <div className="hidden md:flex items-center gap-8">
        <button
          onClick={() => scrollToSection('analyzer')}
          className="text-white/70 hover:text-white text-sm transition-colors duration-300"
        >
          Plataforma
        </button>
        <button
          onClick={() => scrollToSection('methodology')}
          className="text-white/70 hover:text-white text-sm transition-colors duration-300"
        >
          Metodología
        </button>
        <button
          onClick={() => scrollToSection('features')}
          className="text-white/70 hover:text-white text-sm transition-colors duration-300"
        >
          Señales
        </button>
        <button
          onClick={() => scrollToSection('footer')}
          className="text-white/70 hover:text-white text-sm transition-colors duration-300"
        >
          Precios
        </button>
      </div>

      <button
        onClick={() => scrollToSection('analyzer')}
        className="pill-cta pill-cta-outline text-xs md:text-sm"
      >
        Abrir App
      </button>
    </nav>
  );
}
