import Navigation from '@/sections/Navigation';
import Hero from '@/sections/Hero';
import TradingDashboard from '@/sections/TradingDashboard';
import Methodology from '@/sections/Methodology';
import Features from '@/sections/Features';
import Footer from '@/sections/Footer';

export default function App() {
  return (
    <div className="relative min-h-screen" style={{ background: '#001233' }}>
      <Navigation />
      <main>
        <Hero />
        <TradingDashboard />
        <Methodology />
        <Features />
        <Footer />
      </main>
    </div>
  );
}
