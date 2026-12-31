import certificationsJson from './generated/certifications.json';
import youtubeJson from './generated/youtube.json';

// ── Certificaciones (generado por scripts/sync-certs.mjs desde el CSV de LinkedIn) ──
export interface Certification {
  id: string;
  title: string;
  issuer: string;
  /** YYYY-MM */
  date: string;
  credentialUrl: string | null;
  credentialId: string | null;
  file: string | null;
  thumb: string | null;
  kind: 'course' | 'event';
  source: 'linkedin' | 'manual';
}
export const certifications = certificationsJson as Certification[];

// ── YouTube (generado por scripts/sync-youtube.mjs desde el RSS del canal) ──
export interface YouTubeVideo {
  id: string;
  title: string;
  published: string;
  thumb: string;
  isShort: boolean;
  views: number | null;
}
export interface YouTubeData {
  channel: { id: string | null; handle: string; title: string; url: string };
  videos: YouTubeVideo[];
  updatedAt: string | null;
}
export const youtube = youtubeJson as YouTubeData;

// ── Stack ──
export interface TechGroup {
  title: string;
  items: { name: string; use: string }[];
}
export const techStack: TechGroup[] = [
  {
    title: 'Frontend y móvil',
    items: [
      { name: 'React · Next.js · TypeScript', use: 'Interfaces adaptables y componentes reutilizables.' },
      { name: 'Expo · React Native', use: 'Aplicaciones móviles multiplataforma (CruciDrive).' },
      { name: 'Tailwind CSS v4 · Vite · Motion', use: 'Sistemas de diseño con tokens y animación con presupuesto de rendimiento.' },
    ],
  },
  {
    title: 'Backend y datos',
    items: [
      { name: 'Node.js · Express · Python · Django', use: 'APIs REST, autenticación y lógica de negocio.' },
      { name: 'PostgreSQL · Prisma ORM · Supabase', use: 'Modelado relacional, RLS, storage y auth.' },
    ],
  },
  {
    title: 'Entrega y seguridad',
    items: [
      { name: 'Docker · Nginx · Linux (Fedora, AlmaLinux)', use: 'Despliegue en infraestructura propia (HPVC) y en la nube.' },
      { name: 'Vercel · Azure SWA · GitHub Actions', use: 'CI con lint, tests y build antes de cada deploy.' },
      { name: 'Zod · Helmet · JWT HttpOnly · RBAC', use: 'Validación de entradas, cabeceras seguras y verificación alineada a OWASP.' },
    ],
  },
  {
    title: 'IA aplicada al desarrollo',
    items: [
      { name: 'Claude Code · Cursor · Windsurf', use: 'Agentes en el flujo diario, siempre con revisión y tests.' },
      { name: 'Groq · Gemini APIs', use: 'Integración de LLMs en productos (Inforario).' },
      { name: 'Higgsfield · Google Flow · HeyGen', use: 'Video, avatares y arte generativo para contenido.' },
    ],
  },
];

export interface SectionLink {
  id: string;
  label: string;
}
export const navLinks: SectionLink[] = [
  { id: 'works', label: 'Proyectos' },
  { id: 'manabit', label: 'Manabit' },
  { id: 'about', label: 'Sobre mí' },
  { id: 'contact', label: 'Contacto' },
];
