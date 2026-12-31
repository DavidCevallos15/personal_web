/**
 * @author David Cevallos
 * @project davidcevallos.me · Manabit · edición 2027
 */
import { MotionConfig } from 'motion/react';
import { Gate } from '@/components/Gate';
import { EasterEggs } from '@/components/easter/EasterEggs';
import { CookieBanner } from '@/components/layout/CookieBanner';
import { Navbar } from '@/components/layout/Navbar';
import { ScrollWords } from '@/components/motion/ScrollWords';
import { profile } from '@/data/profile';
import { About } from '@/sections/About';
import { Cases } from '@/sections/Cases';
import { Contact } from '@/sections/Contact';
import { Hero } from '@/sections/Hero';
import { Manabit } from '@/sections/Manabit';
import { MoreProjects } from '@/sections/MoreProjects';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <a href="#works" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-[3px] focus:bg-oro focus:px-4 focus:py-3 focus:font-bold focus:text-tinta">
        Saltar al contenido
      </a>
      <Gate />
      <Navbar />
      <main>
        <Hero />
        <ScrollWords text={profile.motto} label="Mi frase" />
        <Cases />
        <MoreProjects />
        <Manabit />
        <About />
        <Contact />
      </main>
      <EasterEggs />
      <CookieBanner />
    </MotionConfig>
  );
}
