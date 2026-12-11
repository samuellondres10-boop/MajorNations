export interface DaytonaPhoto {
  id: string;
  src: string;
  alt: string;
  caption: string;
}

export const DAYTONA_2026_CHAMPION = {
  edition: 'Major Nations EUA 2026',
  circuit: 'Daytona',
  country: 'Brasil',
  drivers: [
    'Vikzin',
    'Lanzin',
    'DanielDK',
    'Gabriel Koba',
    'Lima',
    'Kauanzin',
  ],
  strategist: 'Liveira',
} as const;

/**
 * Original unaltered FR Legends screenshots from Major Nations EUA 2026 in Daytona.
 */
export const DAYTONA_2026_PHOTOS: readonly DaytonaPhoto[] = [
  {
    id: 'daytona-bra-008',
    src: '/assets/aistudio/Screenshot_20260902_153816_FR_Legends_0e2d1441.jpg',
    alt: 'Carro #008 da Seleção Brasil campeã da Major Nations EUA 2026 em Daytona sob o totem oficial do evento',
    caption: 'Brasil #008 — Atual campeão na passagem sob o totem oficial em Daytona',
  },
  {
    id: 'daytona-3wide',
    src: '/assets/aistudio/Screenshot_20260902_145442_FR_Legends_4abc86d2.jpg',
    alt: 'Disputa em grupo entre Brasil, México #11 e Venezuela #22 na curva de Daytona',
    caption: 'Disputa em grupo — Brasil, México #11 e Venezuela #22 em Daytona',
  },
  {
    id: 'daytona-car-51',
    src: '/assets/aistudio/Screenshot_20260902_163601_FR_Legends_43875ef0.jpg',
    alt: 'Carro #51 contornando a curva inclinada de Daytona durante a Major Nations EUA 2026',
    caption: 'Ritmo de Endurance — Carro #51 no banking de Daytona',
  },
  {
    id: 'daytona-car-41',
    src: '/assets/aistudio/Screenshot_20260902_163256_FR_Legends_1cf91cc7.jpg',
    alt: 'Seleção Japão #41 acelerando diante das arquibancadas de Daytona na Major Nations 2026',
    caption: 'Reta das arquibancadas — Japão #41 em plena aceleração',
  },
  {
    id: 'daytona-mex-arg',
    src: '/assets/aistudio/Screenshot_20260902_164529_FR_Legends_fee0ea19.jpg',
    alt: 'Seleção México #11 defendendo posição à frente da Argentina #18 em Daytona',
    caption: 'Duelo das Américas — México #11 à frente da Argentina #18',
  },
  {
    id: 'daytona-ven-arg',
    src: '/assets/aistudio/Screenshot_20260902_145306_FR_Legends_a5a570a8.jpg',
    alt: 'Seleção Venezuela #22 e Argentina #18 lado a lado no oval de Daytona',
    caption: 'Lado a lado no banking — Venezuela #22 e Argentina #18',
  },
  {
    id: 'daytona-phl-jpn',
    src: '/assets/aistudio/Screenshot_20260902_163931_FR_Legends_1c09741b.jpg',
    alt: 'Seleção Filipinas #12 liderando disputa à frente do Japão #41 em Daytona na Major Nations EUA 2026',
    caption: 'Duelo asiático em Daytona — Filipinas #12 à frente do Japão #41',
  },
  {
    id: 'daytona-mex-ita',
    src: '/assets/aistudio/Screenshot_20260902_165146_FR_Legends_c684bf34.jpg',
    alt: 'Seleção México #11 e Itália #47 lado a lado diante das arquibancadas de Daytona na Major Nations EUA 2026',
    caption: 'Lado a lado nas arquibancadas — México #11 e Itália #47',
  },
] as const;

export function getNextGalleryIndex(current: number, total: number): number {
  if (total <= 0) return 0;
  return (current + 1) % total;
}

export function getPrevGalleryIndex(current: number, total: number): number {
  if (total <= 0) return 0;
  return (current - 1 + total) % total;
}
