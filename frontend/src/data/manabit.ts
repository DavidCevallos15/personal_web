/**
 * Manabit Sistemas: servicios digitales y demos por rubro listas para adaptar a cada negocio.
 * El código de las demos es privado: se muestran capturas y se solicitan por contacto o en la web de Manabit.
 */
export interface ManabitTemplate {
  id: string;
  name: string;
  niche: string;
  /** Técnica de motion o funcionalidad destacada. */
  highlight: string;
  stack: string;
  image: string;
}

export interface ManabitService {
  id: string;
  name: string;
  detail: string;
  href: string;
  badge?: string;
}

export const manabitServices: ManabitService[] = [
  { id: 'maps', name: 'Google Maps', detail: 'Ficha + WhatsApp', href: 'https://manabitsistemas.vercel.app/servicios#presencia' },
  { id: 'chiflebit', name: 'Chiflebit', detail: 'Página web', href: 'https://manabitsistemas.vercel.app/servicios#presencia' },
  { id: 'toquillabit', name: 'Toquillabit', detail: 'Sistemas a la medida', href: 'https://manabitsistemas.vercel.app/servicios#sistemas' },
  { id: 'tongabit', name: 'Tongabit', detail: 'Agenda automática', href: 'https://manabitsistemas.vercel.app/#en-construccion', badge: 'En construcción' },
];

export const manabitTemplates: ManabitTemplate[] = [
  { id: 'arqui', name: 'Estudio Axis', niche: 'Arquitectura', highlight: 'Alzado que se dibuja con el scroll, planta con callouts', stack: 'React · Motion', image: 'arqui-template' },
  { id: 'gym', name: 'Fitness', niche: 'Gimnasio', highlight: 'Titular que se separa en 3D, 15 secciones animadas', stack: 'React · Motion', image: 'gym-template' },
  { id: 'dojo', name: 'Dojo Academia', niche: 'Artes marciales', highlight: 'Visual tipográfico: kanji, ensō y cinturones', stack: 'React · Motion', image: 'dojo-template' },
  { id: 'burger', name: 'La Burger', niche: 'Hamburguesería', highlight: 'Burger que se arma con el scroll, carrito y menú', stack: 'HTML · CSS · JS vanilla', image: 'burguer-template' },
  { id: 'brun', name: 'Dulce Atelier', niche: 'Repostería', highlight: 'Tests Playwright en 3 breakpoints + reduced motion', stack: 'React · Motion', image: 'reposteria-brun' },
  { id: 'barber', name: 'Barber Studio', niche: 'Barbería', highlight: 'Reservas por WhatsApp, sin backend', stack: 'React · Motion', image: 'jgbarberstudio' },
];
