import { ArrowUpRight } from 'lucide-react';
import { StickyStack3D } from '@/components/motion/StickyStack3D';
import { cases, type CaseStudy } from '@/data/cases';
import { img } from '@/lib/media';

export function Cases() {
  return (
    <section id="works" aria-labelledby="works-title" className="-scroll-mt-16">
      <h2 id="works-title" className="sr-only">Proyectos destacados</h2>
      <StickyStack3D items={cases.map((c) => ({ id: c.project.id, node: <CaseCard study={c} /> }))} />
    </section>
  );
}

function CaseCard({ study: { project, title, field, ink, button } }: { study: CaseStudy }) {
  const shot = img('projects', project.image!, 'card');
  return (
    <article className="flex h-full min-h-[600px] flex-col justify-end overflow-clip pt-20 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-[4vw] lg:pt-16" style={{ background: field, color: ink }}>
      <div className="order-2 px-gutter pb-8 pt-7 lg:order-none lg:py-0 lg:pr-0">
        <p className="font-medium">{project.context}</p>
        <h3 className="titular mt-3 text-[clamp(2.75rem,12.5vw,4.75rem)] lg:mt-5 lg:text-[min(7.4vw,15svh)]">{title}</h3>
        <p className="mt-4 max-w-[34rem] text-base lg:mt-7 lg:text-[1.1875rem]">{project.summary}</p>
        <p className="mt-3 max-w-[34rem] text-[0.9375rem] opacity-80 max-lg:hidden">{project.tags.join(', ')}</p>
        {project.demoUrl && (
          <a href={project.demoUrl} target="_blank" rel="noreferrer" className="boton mt-5 hover:brightness-110 lg:mt-8" style={{ background: button[0], color: button[1] }}>
            {project.demoLabel ?? 'Ver en vivo'}<span className="sr-only">: {title}</span><ArrowUpRight className="size-5" aria-hidden="true" />
          </a>
        )}
      </div>
      <div className="min-h-0 flex-1 pl-gutter lg:pl-0">
        <img src={shot.src} width={shot.w} height={shot.h} alt={`Captura de ${title}`} loading="lazy" className="h-full w-full rounded-l-lg object-cover object-left-top shadow-[0_30px_80px_rgb(0_0_0/0.35)] lg:h-auto lg:max-h-[72svh] lg:object-left" />
      </div>
    </article>
  );
}
