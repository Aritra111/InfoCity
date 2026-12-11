import { SkillId } from '../types';

export interface EnvMeta {
  image: string;
  districtTag: string;
  ambienceLabel: string;
}

export const SKILL_ENVIRONMENTS: Record<SkillId, EnvMeta> = {
  strength: {
    image: '/images/environments/gym.jpg',
    districtTag: 'OLD QUARTER · UNDERGROUND GYM & DOCKS',
    ambienceLabel: 'Industrial Amber & Wet Concrete',
  },
  driving: {
    image: '/images/environments/circuit.jpg',
    districtTag: 'DOWNTOWN · MIDNIGHT CIRCUIT',
    ambienceLabel: 'Neon Rain & Expressway Asphalt',
  },
  detective: {
    image: '/images/environments/agency.jpg',
    districtTag: 'MIDTOWN · INVESTIGATION OFFICE',
    ambienceLabel: 'Shadowed Blinds & Evidence Corkboard',
  },
  digital: {
    image: '/images/environments/lab.jpg',
    districtTag: 'TECH ARCADE · BASEMENT LAB',
    ambienceLabel: 'Oscilloscope Cyan & Server Arrays',
  },
  agility: {
    image: '/images/environments/rooftop.jpg',
    districtTag: 'NEON DISTRICT · SKYSCRAPER ROOFTOPS',
    ambienceLabel: 'High-Altitude Mist & Searchlights',
  },
  social: {
    image: '/images/environments/club.jpg',
    districtTag: 'NEON DISTRICT · UNDERGROUND CLUB',
    ambienceLabel: 'Electric Purple & Velvet Shadows',
  },
  strategy: {
    image: '/images/environments/corporate.jpg',
    districtTag: 'OLD QUARTER / HALE CORPORATE TOWER',
    ambienceLabel: 'Pre-Dawn Glass & Tactical Grid',
  },
};

