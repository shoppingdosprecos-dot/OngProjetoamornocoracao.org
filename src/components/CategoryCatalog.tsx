import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Accessibility,
  ArrowRight,
  BedDouble,
  Box,
  Footprints,
  HeartHandshake,
  Package,
  Pill,
  ShieldCheck,
  ShieldPlus,
} from 'lucide-react';
import {
  generateAllAid3DThumbnails,
  getCachedAid3DThumbnails,
} from '../lib/aid3dThumbnails';
import {
  AID_CATEGORIES,
  AidCategoryGroup,
  AidCategoryId,
  MOBILITY_IMAGE_URL,
  PHARMACY_IMAGE_URL,
  PROSTHESIS_IMAGE_URL,
} from '../types/aid';
import { Model3DViewerModal } from './Model3DViewerModal';

interface CategoryCatalogProps {
  onSelectCategory: (categoryId: AidCategoryId) => void;
}

type CatalogFilter = 'todos' | AidCategoryGroup;

const TRACK_FILTERS: { id: CatalogFilter; label: string }[] = [
  { id: 'todos', label: 'Todos os 10 Itens' },
  { id: 'mobilidade_hospitalar', label: 'Mobilidade e Ortopedia (7)' },
  { id: 'protese_sob_medida', label: 'Prótese Sob Medida (1)' },
  { id: 'fraldas_geriatricas', label: 'Fraldas (1)' },
  { id: 'medicacoes', label: 'Medicações (1)' },
];

function EditorialImage({
  src,
  alt,
  fallbackTitle,
}: {
  src: string;
  alt: string;
  fallbackTitle: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full bg-zinc-100 flex flex-col items-center justify-center p-6 text-center text-zinc-600">
        <HeartHandshake className="w-8 h-8 mb-2 text-[#D90429]" aria-hidden="true" />
        <span className="text-sm font-medium text-[#0A0A0B]">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover"
    />
  );
}

function getCategoryIcon(id: AidCategoryId) {
  switch (id) {
    case 'cadeira_rodas':
    case 'cadeira_higienica':
    case 'muletas':
    case 'andadores':
      return Accessibility;
    case 'cama_hospitalar':
      return BedDouble;
    case 'tipoia':
      return ShieldPlus;
    case 'bota_ortopedica':
    case 'protese_perna':
      return Footprints;
    case 'fraldas_geriatricas':
      return Package;
    case 'medicacoes':
      return Pill;
  }
}

export function CategoryCatalog({ onSelectCategory }: CategoryCatalogProps) {
  const [thumbnails3D, setThumbnails3D] = useState<Partial<Record<AidCategoryId, string>>>(() =>
    getCachedAid3DThumbnails()
  );
  const [viewerCategory, setViewerCategory] = useState<AidCategoryId | null>(null);
  const [activeFilter, setActiveFilter] = useState<CatalogFilter>('todos');

  useEffect(() => {
    let mounted = true;
    void generateAllAid3DThumbnails().then((map) => {
      if (mounted && map) {
        setThumbnails3D({ ...map });
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const visibleCategories = useMemo(() => {
    if (activeFilter === 'todos') return AID_CATEGORIES;
    return AID_CATEGORIES.filter((cat) => cat.group === activeFilter);
  }, [activeFilter]);

  return (
    <section id="programas" className="py-16 sm:py-20 bg-[#F5F5F7] border-t border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D90429]">
              01 · Catálogo Interativo 3D
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#0A0A0B] text-balance">
              10 equipamentos e insumos com visualização 3D
            </h2>
            <p className="text-base text-zinc-600 leading-relaxed">
              De cadeiras de rodas, camas hospitalares, tipóias e botas ortopédicas até próteses de perna sob medida, fraldas geriátricas e medicações.
            </p>
          </div>

          {/* Interactive Track Filter Tabs */}
          <div
            className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-xl border border-zinc-200 shadow-xs"
            role="tablist"
            aria-label="Filtrar catálogo por modalidade"
          >
            {TRACK_FILTERS.map((tab) => {
              const selected = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-[#0A0A0B] text-white'
                      : 'text-zinc-600 hover:text-[#0A0A0B] hover:bg-zinc-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive 3D Equipment Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {visibleCategories.map((item, idx) => {
            const Icon = getCategoryIcon(item.id);
            const thumbUrl = thumbnails3D[item.id];
            return (
              <motion.article
                key={item.id}
                layout
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -5 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.3, delay: idx * 0.03, ease: [0.16, 1, 0.3, 1] }}
                className="bg-white border border-zinc-200 hover:border-[#0A0A0B] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors shadow-xs"
              >
                {/* Obsidian Black 3D Studio Chamber */}
                <div className="relative h-48 bg-gradient-to-b from-[#0A0A0B] via-[#131316] to-[#1D1D21] flex items-center justify-center p-3 overflow-hidden border-b border-zinc-200">
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={`Modelo 3D de ${item.title}`}
                      className="w-full h-full object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.65)] transition-transform duration-300 hover:scale-105"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-white/80 gap-2">
                      <Icon className="w-10 h-10 text-[#EF233C]" aria-hidden="true" />
                      <span className="text-xs">{item.shortTitle}</span>
                    </div>
                  )}

                  <span className="absolute top-3 left-3 font-mono text-[11px] font-semibold text-zinc-400">
                    {String(AID_CATEGORIES.findIndex((c) => c.id === item.id) + 1).padStart(2, '0')}
                  </span>

                  <button
                    type="button"
                    onClick={() => setViewerCategory(item.id)}
                    className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/85 border border-white/20 text-[11px] font-semibold text-white hover:bg-[#D90429] hover:border-[#D90429] transition-colors"
                  >
                    <Box className="w-3.5 h-3.5" aria-hidden="true" />
                    Girar 3D
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4 bg-white">
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-semibold text-[#0A0A0B] font-sans">
                      {item.title}
                    </h3>
                    <p className="text-xs text-zinc-600 leading-relaxed">
                      {item.subtitle}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-zinc-100">
                    <p className="text-[11px] text-zinc-500">{item.requirementsSummary}</p>
                    <button
                      type="button"
                      onClick={() => onSelectCategory(item.id)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A0A0B] hover:bg-[#D90429] text-white text-xs font-semibold transition-colors min-h-[42px]"
                    >
                      Solicitar {item.shortTitle}
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* 3 Featured Editorial Care Tracks (White + Obsidian Black contrast) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <motion.article
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-zinc-200 rounded-2xl overflow-hidden flex flex-col"
          >
            <div className="aspect-[4/3] bg-zinc-100 overflow-hidden">
              <EditorialImage
                src={MOBILITY_IMAGE_URL}
                alt="Cadeira de rodas, andador e muletas preparados para empréstimo na ONG Projeto Amor no Coração"
                fallbackTitle="Mobilidade e Ortopedia"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#D90429]">
                  Mobilidade e Ortopedia · 7 modalidades
                </p>
                <h3 className="text-xl font-semibold text-[#0A0A0B]">
                  Equipamentos, Tipóias e Botas
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Cadeiras de rodas, cadeiras higiênicas, muletas, andadores, camas hospitalares, tipóias e botas ortopédicas com dimensionamento seguro.
                </p>
              </div>
              <div className="pt-3 border-t border-zinc-200 flex items-center justify-between gap-4">
                <span className="text-xs text-zinc-500">Exige foto do RG frente</span>
                <button
                  type="button"
                  onClick={() => onSelectCategory('cadeira_rodas')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D90429] hover:text-[#B80322] transition-colors whitespace-nowrap shrink-0"
                >
                  Solicitar item
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.35, delay: 0.07, ease: [0.16, 1, 0.3, 1] }}
            className="bg-[#0A0A0B] text-white border border-black rounded-2xl overflow-hidden flex flex-col"
          >
            <div className="aspect-[4/3] bg-zinc-900 overflow-hidden">
              <EditorialImage
                src={PROSTHESIS_IMAGE_URL}
                alt="Especialista realizando medições precisas de uma prótese de perna sob medida"
                fallbackTitle="Próteses de Perna Sob Medida"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#FF5C72]">
                  Reabilitação Ortopédica · Personalizado
                </p>
                <h3 className="text-xl font-semibold text-white">
                  Próteses de Perna Sob Medida
                </h3>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  Cadastro rápido com nome completo, telefone e tempo de amputação para agendamento de avaliação técnica presencial.
                </p>
              </div>
              <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-4">
                <span className="text-xs text-zinc-400">Cadastro em 3 campos</span>
                <button
                  type="button"
                  onClick={() => onSelectCategory('protese_perna')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FF5C72] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Solicitar prótese
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.35, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-zinc-200 rounded-2xl overflow-hidden flex flex-col"
          >
            <div className="aspect-[4/3] bg-zinc-100 overflow-hidden">
              <EditorialImage
                src={PHARMACY_IMAGE_URL}
                alt="Insumos de cuidados geriátricos e medicações organizados na farmácia comunitária"
                fallbackTitle="Fraldas Geriátricas e Medicações"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#D90429]">
                  Assistência Contínua · Insumos e Farmácia
                </p>
                <h3 className="text-xl font-semibold text-[#0A0A0B]">
                  Fraldas Geriátricas e Medicações
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Fornecimento solidário de fraldas nos tamanhos P ao XG e medicações mediante envio da foto da receita médica atualizada.
                </p>
              </div>
              <div className="pt-3 border-t border-zinc-200 flex items-center justify-between gap-4">
                <span className="text-xs text-zinc-500">Receita atualizada para remédios</span>
                <button
                  type="button"
                  onClick={() => onSelectCategory('medicacoes')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D90429] hover:text-[#B80322] transition-colors whitespace-nowrap shrink-0"
                >
                  Solicitar insumos
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.article>
        </div>

        {/* Privacy & Dignity Assurance Strip */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <ShieldCheck className="w-6 h-6 text-[#D90429] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#0A0A0B]">
                Seus documentos ficam protegidos e visíveis apenas para você e para a coordenação da ONG
              </p>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Fotos de RG e receitas médicas são armazenadas com controle de acesso rigoroso e nunca ficam visíveis para outros usuários.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectCategory('cadeira_rodas')}
            className="px-5 py-2.5 rounded-xl bg-[#D90429] text-white text-sm font-semibold hover:bg-[#B80322] transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
          >
            Iniciar Solicitação
          </button>
        </div>
      </div>

      <Model3DViewerModal
        categoryId={viewerCategory}
        onClose={() => setViewerCategory(null)}
        onRequestCategory={onSelectCategory}
      />
    </section>
  );
}
