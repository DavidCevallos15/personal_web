import { useState } from 'react';
import { ArrowUpRight, Download } from 'lucide-react';
import { Reveal } from '@/components/motion/Reveal';
import { Sheet } from '@/components/ui/Sheet';
import { certifications, techStack, youtube } from '@/data/content';
import { profile } from '@/data/profile';
import { galleryItems } from '@/lib/media';

type Panel = 'certificados' | 'arte' | null;
const linkClass = 'inline-flex min-h-11 cursor-pointer items-center gap-2 font-bold underline decoration-2 underline-offset-4 hover:no-underline';

export function About() {
  const [panel, setPanel] = useState<Panel>(null);
  return (
    <section id="about" aria-labelledby="about-title" className="bg-oro text-tinta">
      <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <picture className="block lg:sticky lg:top-16 lg:self-start">
          <source type="image/avif" srcSet="/media/perfil/david-640.avif 640w, /media/perfil/david-1200.avif 1200w" sizes="(min-width: 1024px) 42vw, 100vw" />
          <img src="/media/perfil/david-1200.webp" width="1200" height="1500" alt="David Cevallos, fundador de Manabit y creador de CruciDrive" loading="lazy" className="aspect-[4/5] w-full object-cover object-top" />
        </picture>
        <div className="px-gutter py-section lg:pl-[6vw]">
          <Reveal>
            <h2 id="about-title" className="titular text-[clamp(3.5rem,9vw,8.5rem)]">Hola, soy David</h2>
            <p className="mt-8 max-w-[38rem] text-[1.25rem] leading-relaxed">Soy ingeniero en TI de Manabí. {profile.bio}</p>
            <p className="mt-4 max-w-[38rem] text-[1.25rem] leading-relaxed">También creé CruciDrive para que en Crucita nadie espere un tricimoto en la calle.</p>
            <a href="/cv-david-cevallos.pdf" download className="boton mt-8 bg-tinta text-crema hover:bg-azul">Descargar CV<Download className="size-5" aria-hidden="true" /></a>
          </Reveal>

          <h3 id="stack" className="mt-16 text-xl font-bold">Con qué trabajo</h3>
          <dl className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {techStack.map((group) => (
              <div key={group.title} className="border-t border-tinta/30 pt-3">
                <dt className="font-bold">{group.title}</dt>
                <dd className="mt-1 text-base">{group.items.map((i) => i.name.replaceAll(' · ', ', ')).join(', ')}</dd>
              </div>
            ))}
          </dl>

          <h3 className="mt-14 text-xl font-bold">Sigo aprendiendo y lo comparto</h3>
          <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-1">
            <li><button type="button" className={linkClass} onClick={() => setPanel('certificados')}>{certifications.length} certificados</button></li>
            <li><a className={linkClass} href={youtube.channel.url} target="_blank" rel="noreferrer">Videos en YouTube<ArrowUpRight className="size-4" aria-hidden="true" /></a></li>
            <li><button type="button" className={linkClass} onClick={() => setPanel('arte')}>Galería de arte con IA</button></li>
          </ul>
        </div>
      </div>

      {panel === 'certificados' && (
        <Sheet title="Certificados" onClose={() => setPanel(null)}>
          <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {certifications.map((c) => {
              const href = c.credentialUrl ?? c.file;
              const body = (
                <>
                  {c.thumb && <img src={c.thumb} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-md bg-white object-contain" />}
                  <span className="mt-3 block font-bold leading-snug">{c.title}</span>
                  <span className="block text-[0.9375rem]">{c.issuer}, {c.date.slice(0, 4)}</span>
                </>
              );
              return <li key={c.id}>{href ? <a href={href} target="_blank" rel="noreferrer" className="block hover:underline">{body}</a> : body}</li>;
            })}
          </ul>
        </Sheet>
      )}
      {panel === 'arte' && (
        <Sheet title="Arte con IA" onClose={() => setPanel(null)}>
          <ul className="columns-2 gap-4 md:columns-3 lg:columns-5">
            {galleryItems.map((g, i) => (
              <li key={g.id} className="mb-4 break-inside-avoid">
                <a href={g.full.src} target="_blank" rel="noreferrer" aria-label={`Ver pieza ${i + 1} en grande`}>
                  <img src={g.thumb.src} width={g.thumb.w} height={g.thumb.h} alt="" loading="lazy" className="w-full rounded-md" />
                </a>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </section>
  );
}
