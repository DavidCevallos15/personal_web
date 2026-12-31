import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { cases, otherProjects } from '@/data/cases';
import { certifications } from '@/data/content';
import { projects } from '@/data/projects';
import { About } from './About';
import { Cases } from './Cases';
import { Contact } from './Contact';
import { Hero } from './Hero';
import { MoreProjects } from './MoreProjects';

beforeAll(() => {
  class Observer { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
  vi.stubGlobal('IntersectionObserver', Observer);
  vi.stubGlobal('ResizeObserver', Observer);
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event('close')); };
});

describe('portada', () => {
  it('el nombre se lee completo aunque el titular esté partido en dos', () => {
    render(<Hero />);
    expect(screen.getByRole('heading', { level: 1, name: 'David Cevallos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Trabajemos' })).toHaveAttribute('href', '#contact');
  });
});

describe('proyectos', () => {
  it('casos, lista y Manabit cubren todos los proyectos sin repetir ninguno', () => {
    const shown = [...cases.map((c) => c.project.id), ...otherProjects.map((p) => p.id), 'manabit'];
    expect(new Set(shown).size).toBe(shown.length);
    expect([...shown].sort()).toEqual(projects.map((p) => p.id).sort());
  });

  it('cada caso muestra su título y un enlace que lo nombra', () => {
    render(<Cases />);
    for (const c of cases) {
      expect(screen.getByRole('heading', { level: 3, name: c.title })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: new RegExp(c.title) })).toHaveAttribute('href', c.project.demoUrl);
    }
  });

  it('la lista muestra el resto', () => {
    render(<MoreProjects />);
    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(otherProjects.length);
  });
});

describe('sobre mí', () => {
  it('los certificados se abren en su ficha y se cierran', async () => {
    render(<About />);
    await userEvent.click(screen.getByRole('button', { name: `${certifications.length} certificados` }));
    const sheet = screen.getByRole('dialog', { name: 'Certificados' });
    expect(within(sheet).getAllByRole('listitem')).toHaveLength(certifications.length);
    await userEvent.click(within(sheet).getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('contacto', () => {
  it('el formulario pide nombre, correo y mensaje', () => {
    render(<Contact />);
    for (const label of ['Nombre', 'Correo', 'Mensaje']) expect(screen.getByLabelText(label)).toBeRequired();
  });
});
