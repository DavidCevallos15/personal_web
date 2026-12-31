import { projects, type Project } from './projects';

/** Casos que ocupan pantalla completa en la portada, cada uno con su propio campo de color. */
export interface CaseStudy {
  project: Project;
  title: string;
  field: string;
  ink: string;
  /** Botón: fondo y texto. */
  button: [string, string];
}

const byId = (id: string) => {
  const project = projects.find((p) => p.id === id);
  if (!project) throw new Error(`Proyecto no encontrado: ${id}`);
  return project;
};

export const cases: CaseStudy[] = [
  { project: byId('restore'), title: 'Restore Chiropractic', field: '#22443a', ink: '#f4efe2', button: ['#e7b566', '#17302a'] },
  { project: byId('crucidrive'), title: 'CruciDrive', field: '#7f1139', ink: '#fee8c1', button: ['#fee8c1', '#5e0a29'] },
  { project: byId('hpvc'), title: 'Hospital Verdi Cevallos', field: '#0c4a86', ink: '#f3f8fd', button: ['#ffd23f', '#07305a'] },
  { project: byId('cuntur'), title: 'Cuntur', field: '#86d2ee', ink: '#0d2f45', button: ['#0d2f45', '#e9f8fe'] },
];

const shown = new Set([...cases.map((c) => c.project.id), 'manabit']);
/** El resto: lista compacta. Manabit tiene su propia sección. */
export const otherProjects = projects.filter((p) => !shown.has(p.id));
