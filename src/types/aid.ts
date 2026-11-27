export type AidCategoryId =
  | 'cadeira_rodas'
  | 'cadeira_higienica'
  | 'muletas'
  | 'andadores'
  | 'cama_hospitalar'
  | 'tipoia'
  | 'bota_ortopedica'
  | 'protese_perna'
  | 'fraldas_geriatricas'
  | 'medicacoes';

export type AidCategoryGroup =
  | 'mobilidade_hospitalar'
  | 'protese_sob_medida'
  | 'fraldas_geriatricas'
  | 'medicacoes';

export type RequestStatus =
  | 'recebido'
  | 'em_analise'
  | 'aprovado'
  | 'entregue'
  | 'pendencia';

export type DiaperSize = 'P' | 'M' | 'G' | 'GG' | 'XG';

export interface AidCategoryDefinition {
  id: AidCategoryId;
  group: AidCategoryGroup;
  title: string;
  shortTitle: string;
  subtitle: string;
  requirementsSummary: string;
  requiredFieldsList: string[];
  imageUrl?: string;
}

export interface AidRequestRecord {
  id: string;
  protocolCode: string;
  ownerId: string;
  requesterEmail: string;
  category: AidCategoryId;
  categoryGroup: AidCategoryGroup;
  status: RequestStatus;
  fullName: string;
  fullAddress?: string;
  phone?: string;
  patientWeightKg?: number;
  rgFrontPhotoDataUrl?: string;
  amputationTime?: string;
  diaperSize?: DiaperSize;
  prescriptionPhotoDataUrl?: string;
  notes: string;
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AidRequestDraft {
  category: AidCategoryId;
  fullName: string;
  fullAddress: string;
  phone: string;
  patientWeightKg: string;
  rgFrontPhotoDataUrl: string;
  amputationTime: string;
  diaperSize: DiaperSize | '';
  prescriptionPhotoDataUrl: string;
  notes: string;
}

// Validation limits synchronized verbatim with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  NAME_MIN: 3,
  NAME_MAX: 120,
  ADDRESS_MIN: 8,
  ADDRESS_MAX: 280,
  PHONE_MIN: 8,
  PHONE_MAX: 25,
  WEIGHT_MIN: 10,
  WEIGHT_MAX: 350,
  AMPUTATION_MIN: 2,
  AMPUTATION_MAX: 100,
  NOTES_MAX: 500,
  ADMIN_NOTE_MAX: 500,
  PHOTO_MIN_CHARS: 50,
  PHOTO_MAX_CHARS: 480000,
} as const;

export const ADMIN_EMAIL = 'shoppingdosprecos@gmail.com';

export const APP_LOGO_URL = '/assets/aistudio/un3et2_7c5b86d0.jpg';
export const HERO_IMAGE_URL = '/src/assets/images/hero_ngo_care_1795810562457.jpg';
export const MOBILITY_IMAGE_URL = '/src/assets/images/aid_mobility_equipment_1795810563358.jpg';
export const PROSTHESIS_IMAGE_URL = '/src/assets/images/aid_prosthetic_care_1795810565483.jpg';
export const PHARMACY_IMAGE_URL = '/src/assets/images/aid_pharmacy_diapers_1795810565051.jpg';

export const AID_CATEGORIES: AidCategoryDefinition[] = [
  {
    id: 'cadeira_rodas',
    group: 'mobilidade_hospitalar',
    title: 'Cadeira de Rodas',
    shortTitle: 'Cadeira de Rodas',
    subtitle: 'Modelos padrão e reforçados ajustados ao peso e necessidade de locomoção do paciente.',
    requirementsSummary: 'Nome · Endereço · Telefone · Peso · Foto RG frente',
    requiredFieldsList: [
      'Nome completo do beneficiário',
      'Endereço completo para avaliação/entrega',
      'Telefone ou WhatsApp de contato',
      'Peso da pessoa (kg) para dimensionamento seguro',
      'Foto legível da frente do RG',
    ],
    imageUrl: MOBILITY_IMAGE_URL,
  },
  {
    id: 'cadeira_higienica',
    group: 'mobilidade_hospitalar',
    title: 'Cadeira Higiênica',
    shortTitle: 'Cadeira Higiênica',
    subtitle: 'Apoio seguro para banho e higiene diária de idosos e pessoas em recuperação.',
    requirementsSummary: 'Nome · Endereço · Telefone · Peso · Foto RG frente',
    requiredFieldsList: [
      'Nome completo do beneficiário',
      'Endereço completo',
      'Telefone ou WhatsApp',
      'Peso da pessoa (kg)',
      'Foto da frente do RG',
    ],
    imageUrl: MOBILITY_IMAGE_URL,
  },
  {
    id: 'muletas',
    group: 'mobilidade_hospitalar',
    title: 'Muletas',
    shortTitle: 'Muletas',
    subtitle: 'Par de muletas axilares ou canadenses com apoio ergonômico regulável.',
    requirementsSummary: 'Nome · Endereço · Telefone · Peso · Foto RG frente',
    requiredFieldsList: [
      'Nome completo do beneficiário',
      'Endereço completo',
      'Telefone ou WhatsApp',
      'Peso da pessoa (kg)',
      'Foto da frente do RG',
    ],
  },
  {
    id: 'andadores',
    group: 'mobilidade_hospitalar',
    title: 'Andadores',
    shortTitle: 'Andadores',
    subtitle: 'Andadores articulados ou fixos em alumínio leve para estabilidade ao caminhar.',
    requirementsSummary: 'Nome · Endereço · Telefone · Peso · Foto RG frente',
    requiredFieldsList: [
      'Nome completo do beneficiário',
      'Endereço completo',
      'Telefone ou WhatsApp',
      'Peso da pessoa (kg)',
      'Foto da frente do RG',
    ],
  },
  {
    id: 'cama_hospitalar',
    group: 'mobilidade_hospitalar',
    title: 'Cama Hospitalar',
    shortTitle: 'Cama Hospitalar',
    subtitle: 'Leito hospitalar com elevação de cabeceira e grades laterais para cuidados domiciliares.',
    requirementsSummary: 'Nome · Endereço · Telefone · Peso · Foto RG frente',
    requiredFieldsList: [
      'Nome completo do paciente',
      'Endereço completo com referência de acesso',
      'Telefone ou WhatsApp',
      'Peso do paciente (kg)',
      'Foto da frente do RG',
    ],
  },
  {
    id: 'tipoia',
    group: 'mobilidade_hospitalar',
    title: 'Tipóia',
    shortTitle: 'Tipóia',
    subtitle: 'Suporte ortopédico acolchoado com alça regulável para imobilização segura de braço e ombro.',
    requirementsSummary: 'Nome · Endereço · Telefone · Peso · Foto RG frente',
    requiredFieldsList: [
      'Nome completo do paciente',
      'Endereço completo',
      'Telefone ou WhatsApp',
      'Peso da pessoa (kg) para seleção do tamanho',
      'Foto da frente do RG',
    ],
  },
  {
    id: 'bota_ortopedica',
    group: 'mobilidade_hospitalar',
    title: 'Bota Ortopédica',
    shortTitle: 'Bota Ortopédica',
    subtitle: 'Bota imobilizadora com solado anatômico antiderrapante e hastes laterais reforçadas.',
    requirementsSummary: 'Nome · Endereço · Telefone · Peso · Foto RG frente',
    requiredFieldsList: [
      'Nome completo do paciente',
      'Endereço completo',
      'Telefone ou WhatsApp',
      'Peso da pessoa (kg) e informe o tamanho/lado nas observações',
      'Foto da frente do RG',
    ],
  },
  {
    id: 'protese_perna',
    group: 'protese_sob_medida',
    title: 'Prótese de Perna Sob Medida',
    shortTitle: 'Prótese de Perna',
    subtitle: 'Encaminhamento e confecção ortopédica personalizada acompanhada por especialistas.',
    requirementsSummary: 'Nome · Telefone · Tempo de amputação',
    requiredFieldsList: [
      'Nome completo do paciente',
      'Telefone ou WhatsApp para agendamento de avaliação',
      'Tempo decorrido desde a amputação',
    ],
    imageUrl: PROSTHESIS_IMAGE_URL,
  },
  {
    id: 'fraldas_geriatricas',
    group: 'fraldas_geriatricas',
    title: 'Fraldas Geriátricas',
    shortTitle: 'Fraldas Geriátricas',
    subtitle: 'Fornecimento contínuo ou emergencial nos tamanhos P, M, G, GG e XG conforme disponibilidade.',
    requirementsSummary: 'Nome · Endereço · Telefone · Tamanho da fralda',
    requiredFieldsList: [
      'Nome completo do beneficiário',
      'Endereço completo',
      'Telefone ou WhatsApp',
      'Tamanho da fralda (P, M, G, GG ou XG)',
    ],
    imageUrl: PHARMACY_IMAGE_URL,
  },
  {
    id: 'medicacoes',
    group: 'medicacoes',
    title: 'Medicações',
    shortTitle: 'Medicações',
    subtitle: 'Doação solidária de medicamentos mediante apresentação de receita médica atualizada.',
    requirementsSummary: 'Nome · Endereço · Foto da receita atualizada',
    requiredFieldsList: [
      'Nome completo do paciente',
      'Endereço completo',
      'Foto nítida da receita médica atualizada',
    ],
    imageUrl: PHARMACY_IMAGE_URL,
  },
];

export const DIAPER_SIZES: { size: DiaperSize; label: string; guide: string }[] = [
  { size: 'P', label: 'Tamanho P', guide: 'Cintura 50–80 cm · 30–45 kg' },
  { size: 'M', label: 'Tamanho M', guide: 'Cintura 70–115 cm · 40–70 kg' },
  { size: 'G', label: 'Tamanho G', guide: 'Cintura 100–145 cm · 70–90 kg' },
  { size: 'GG', label: 'Tamanho GG', guide: 'Cintura 120–165 cm · Acima de 90 kg' },
  { size: 'XG', label: 'Tamanho XG', guide: 'Extra grande · Acima de 100 kg' },
];

export const STATUS_META: Record<
  RequestStatus,
  { label: string; description: string; badgeClass: string }
> = {
  recebido: {
    label: 'Pedido Recebido',
    description: 'Sua solicitação entrou na fila de acolhimento da ONG.',
    badgeClass: 'bg-stone-100 text-stone-800 border-stone-300',
  },
  em_analise: {
    label: 'Em Análise',
    description: 'Nossa equipe está conferindo os dados e o estoque disponível.',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  aprovado: {
    label: 'Aprovado / Em Preparo',
    description: 'Auxílio aprovado. Entraremos em contato pelo telefone informado.',
    badgeClass: 'bg-sky-50 text-sky-900 border-sky-300',
  },
  entregue: {
    label: 'Atendido / Entregue',
    description: 'Solicitação concluída com sucesso pela equipe do projeto.',
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  },
  pendencia: {
    label: 'Pendência de Documento',
    description: 'Verifique a observação da coordenação e reenvie os dados.',
    badgeClass: 'bg-rose-50 text-rose-900 border-rose-300',
  },
};

export function getCategoryDefinition(id: AidCategoryId): AidCategoryDefinition {
  return AID_CATEGORIES.find((item) => item.id === id) ?? AID_CATEGORIES[0];
}
