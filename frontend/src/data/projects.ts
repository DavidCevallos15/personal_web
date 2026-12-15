export type ProjectCategory = 'web' | 'sistemas' | 'seguridad' | 'producto';

export interface Project {
  id: string;
  title: string;
  /** Una línea: qué problema resuelve y para quién. */
  summary: string;
  category: ProjectCategory;
  /** Etiqueta corta visible en la card (contexto real del proyecto). */
  context: string;
  tags: string[];
  /** Nombre en media-src/projects (sin extensión). */
  image?: string;
  /** Solo enlaces públicos a la página en vivo. El código de los proyectos es privado. */
  demoUrl?: string;
  /** Texto del botón de demoUrl; por defecto "En vivo". */
  demoLabel?: string;
  /** Video de YouTube (https://youtu.be/ID) que ocupa la portada de la card; se reproduce bajo demanda. */
  videoUrl?: string;
  status?: 'en producción' | 'en desarrollo' | 'académico';
  featured?: boolean;
}

export const categoryLabels: Record<ProjectCategory | 'all', string> = {
  all: 'Todos',
  web: 'Web',
  sistemas: 'Sistemas',
  seguridad: 'Seguridad',
  producto: 'Producto',
};

export const projects: Project[] = [
  {
    id: 'manabit',
    title: 'Manabit Sistemas',
    summary: 'Mi estudio de software en Portoviejo y Manta: fichas de Google Maps con WhatsApp, páginas web, sistemas a la medida y Office para negocios de Manabí, con precios claros y atención directa.',
    category: 'web',
    context: 'Mi estudio · Portoviejo y Manta',
    tags: ['Next.js', 'React', 'TypeScript', 'SEO local'],
    image: 'manabit',
    demoUrl: 'https://manabitsistemas.vercel.app/',
    demoLabel: 'Ver Manabit',
    status: 'en producción',
    featured: true,
  },
  {
    id: 'crucidrive',
    title: 'CruciDrive',
    summary: 'App móvil y web para pedir tricimotos y enviar encomiendas en Crucita, Manabí, con roles de pasajero y conductor. La lidero de punta a punta: app, base de datos y backend.',
    category: 'producto',
    context: 'App móvil y web · Crucita',
    tags: ['Expo', 'React Native', 'Supabase', 'Node.js'],
    image: 'crucidrive',
    demoUrl: 'https://app.tricimoto.app/',
    demoLabel: 'Abrir app',
    status: 'en producción',
    featured: true,
  },
  {
    id: 'restore',
    title: 'Restore Chiropractic',
    summary: 'Web bilingüe para un consultorio quiropráctico: servicios, perfil profesional, FAQ y acceso al sistema de citas.',
    category: 'web',
    context: 'Cliente · Charlotte, EE. UU.',
    tags: ['Next.js', 'React', 'Tailwind', 'i18n', 'SEO técnico'],
    image: 'restore',
    demoUrl: 'https://www.restorechiropracticcare.com/',
    status: 'en producción',
    featured: true,
  },
  {
    id: 'hpvc',
    title: 'HPVC · Sistema web institucional',
    summary: 'Portal, panel CMS, recorrido virtual y API REST desacoplados para el Hospital Verdi Cevallos Balda. JWT HttpOnly, RBAC, Zod, Helmet y despliegue en AlmaLinux con Docker.',
    category: 'sistemas',
    context: 'Proyecto de titulación · Hospital',
    tags: ['React', 'Express', 'PostgreSQL', 'Prisma', 'Docker', 'AlmaLinux'],
    image: 'hpvc',
    demoUrl: 'https://hpvc.gob.ec',
    status: 'en producción',
    featured: true,
  },
  {
    id: 'circulo',
    title: 'Círculo',
    summary: 'Descubre quién no te sigue en Instagram, TikTok y Facebook con tu exportación oficial, sin entregar tu contraseña. Protege cuentas, exporta reportes y limpia tu cuenta con límites seguros. Gratis para Windows.',
    category: 'producto',
    context: 'App local · Redes sociales',
    tags: ['React', 'TypeScript', 'Python', 'Playwright', 'SQLite'],
    videoUrl: 'https://youtu.be/eq55KiQmleI',
    demoUrl: '/circulo/',
    demoLabel: 'Descargar gratis',
    status: 'en producción',
  },
  {
    id: 'cuntur',
    title: 'Cuntur · Ruta de los 5 Sabores',
    summary: 'Videojuego 2D en honor a mi tierra, Ecuador: un cóndor andino recorre la Costa, Galápagos, la Sierra, los volcanes y la Amazonía buscando su comida típica. Se juega en el celular y en la PC.',
    category: 'producto',
    context: 'Videojuego · Hecho en Ecuador',
    tags: ['Phaser 4', 'TypeScript', 'Vite', 'Pixel art', 'Playwright'],
    image: 'cuntur',
    demoUrl: 'https://cuntur-ruta-de-los-5-sabores.vercel.app/',
    status: 'en desarrollo',
    featured: true,
  },
  {
    id: 'david-launcher-tv',
    title: 'David Launcher TV',
    summary: 'Pantalla de inicio para Android TV sin anuncios, con fondos personalizables, clima y música, más una app de control remoto para el celular. Se instala en minutos, sin computador.',
    category: 'producto',
    context: 'App Android · Open source',
    tags: ['Kotlin', 'Android TV', 'Google TV', 'GitHub Actions'],
    image: 'david-launcher-tv',
    demoUrl: '/david-launcher-tv/',
    demoLabel: 'Instalar',
    status: 'en producción',
    featured: true,
  },
  {
    id: 'inforario',
    title: 'Inforario UTM',
    summary: 'App web + extensión Manifest V3 que convierte los PDF de horarios del SGU en un calendario interactivo con Google Calendar.',
    category: 'producto',
    context: 'Herramienta para estudiantes',
    tags: ['React', 'TypeScript', 'Supabase', 'Manifest V3'],
    image: 'inforario-extension',
    demoUrl: 'https://inforario-ia-null.vercel.app/',
    featured: true,
  },
  {
    id: 'java-crypto',
    title: 'Java Crypto Sockets',
    summary: 'Transferencia segura de archivos por TCP: AES-GCM, intercambio de llaves RSA híbrido e integridad SHA-256.',
    category: 'seguridad',
    context: 'Sistemas distribuidos',
    tags: ['Java', 'AES-GCM', 'RSA', 'SHA-256', 'Sockets'],
    image: 'java-crypto-sockets',
    status: 'académico',
  },
  {
    id: 'win-sec',
    title: 'win-sec-sanitizer',
    summary: 'Script PowerShell de higiene del host: limpieza, auditoría de ejecutables en zonas de riesgo y reporte de auditoría.',
    category: 'seguridad',
    context: 'DevSecOps · Open source',
    tags: ['PowerShell', 'Windows', 'Auditoría'],
    image: 'win-sec-sanitizer',
  },
  {
    id: 'finanzas',
    title: 'Mis Finanzas',
    summary: 'Web app instalable en el celular para registrar ingresos y gastos, repartir el presupuesto por categoría y revisar tus finanzas mes a mes. Nació de mi plantilla en Google Sheets.',
    category: 'producto',
    context: 'Web app · Finanzas personales',
    tags: ['React', 'TypeScript', 'Tailwind', 'PWA', 'Google Sheets'],
    image: 'finanzas',
    demoUrl: 'https://finanzasapp-mu.vercel.app/',
    demoLabel: 'Abrir app',
    status: 'en producción',
  },
  {
    id: 'espacio',
    title: 'Semana Mundial del Espacio',
    summary: 'Sistema Solar en 3D con viaje por escalas hasta GN-z11 y retraso de luz calculado con astronomy-engine.',
    category: 'producto',
    context: 'Divulgación · 3D',
    tags: ['Three.js', 'TypeScript', 'Vite', 'Vitest'],
    image: 'semana-mundial-del-espacio',
    demoUrl: 'https://semana-mundial-del-espacio.vercel.app/',
    demoLabel: 'Explorar en 3D',
    status: 'en producción',
  },
  {
    id: 'enfermero',
    title: 'Lic. Jimmy Cevallos · Enfermería',
    summary: 'Mi primer proyecto: servicios de enfermería a domicilio en Portoviejo con contacto directo por WhatsApp.',
    category: 'web',
    context: 'Primer cliente · Portoviejo',
    tags: ['JavaScript', 'Bootstrap', 'Vite'],
    image: 'enfermero',
    demoUrl: 'https://enfermero-jimmy-cevallos.vercel.app/',
    status: 'en producción',
  },
  {
    id: 'of-essence',
    title: 'Of Essence',
    summary: 'Catálogo digital interactivo para preventa de perfumería exclusiva.',
    category: 'web',
    context: 'E-commerce',
    tags: ['Next.js', 'Tailwind', 'Motion'],
    image: 'of-essence',
    demoUrl: 'https://of-essence.vercel.app/',
  },
  {
    id: 'bernarda',
    title: 'Teatro Bernarda',
    summary: 'Plataforma de difusión para una tesis de Artes Escénicas.',
    category: 'web',
    context: 'Proyecto académico',
    tags: ['React', 'Node.js', 'Vercel'],
    image: 'bernarda',
    demoUrl: 'https://teatrobernarda.vercel.app/',
  },
];
