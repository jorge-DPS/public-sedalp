export interface NavigationItem {
  label: string;
  to: string;
}

export const mainNavigation: NavigationItem[] = [
  {
    label: 'Inicio',
    to: '/',
  },
  {
    label: 'Asistencia Técnica',
    to: '/asistencia-tecnica',
  },  
  {
    label: 'Noticias',
    to: '/news',
  },
  {
    label: 'SIMRED',
    to: '/simred',
  },
];
