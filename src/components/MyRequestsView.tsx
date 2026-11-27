import { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FileWarning,
  Loader2,
  PackageCheck,
  Plus,
  Search,
  SearchCheck,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { deleteAidRequest } from '../services/requestsService';
import {
  AID_CATEGORIES,
  AidCategoryId,
  AidRequestRecord,
  getCategoryDefinition,
  RequestStatus,
  STATUS_META,
} from '../types/aid';
import { PhotoModal } from './PhotoModal';

interface MyRequestsViewProps {
  user: User | null;
  requests: AidRequestRecord[];
  loading: boolean;
  error: string;
  onSignIn: () => void;
  onStartNewRequest: () => void;
  onEditRequest: (record: AidRequestRecord) => void;
}

function getStatusIcon(status: RequestStatus) {
  switch (status) {
    case 'recebido':
      return Clock;
    case 'em_analise':
      return SearchCheck;
    case 'aprovado':
      return PackageCheck;
    case 'entregue':
      return CheckCircle2;
    case 'pendencia':
      return FileWarning;
  }
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function MyRequestsView({
  user,
  requests,
  loading,
  error,
  onSignIn,
  onStartNewRequest,
  onEditRequest,
}: MyRequestsViewProps) {
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; title: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<AidCategoryId | 'todas'>('todas');

  const filteredRequests = useMemo(() => {
    const term = normalizeText(searchTerm.trim());
    return requests.filter((req) => {
      if (categoryFilter !== 'todas' && req.category !== categoryFilter) {
        return false;
      }
      if (!term) return true;
      const cat = getCategoryDefinition(req.category);
      return (
        normalizeText(req.protocolCode).includes(term) ||
        normalizeText(cat.title).includes(term) ||
        normalizeText(cat.shortTitle).includes(term)
      );
    });
  }, [requests, searchTerm, categoryFilter]);

  const hasActiveFilters = searchTerm.trim().length > 0 || categoryFilter !== 'todas';

  const handleClearFilters = () => {
    setSearchTerm('');
    setCategoryFilter('todas');
  };

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteAidRequest(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  if (!user) {
    return (
      <section className="py-12 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="bg-white border border-[#E5DFD5] rounded-2xl p-8 sm:p-10 text-center space-y-5">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#1C1917]">
              Acompanhe seus pedidos com segurança
            </h2>
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed max-w-xl mx-auto">
              Para proteger seus documentos pessoais (RG e receitas médicas), o histórico de solicitações fica vinculado à sua conta Google.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onSignIn}
                className="px-6 py-3 rounded-xl bg-[#9F2D2D] text-white text-sm font-semibold hover:bg-[#822222] transition-colors min-h-[44px]"
              >
                Entrar com Google
              </button>
              <button
                type="button"
                onClick={onStartNewRequest}
                className="px-5 py-3 rounded-xl border border-[#D6CEBE] bg-[#FAF8F5] text-[#1C1917] text-sm font-medium hover:bg-[#F3EFE8] transition-colors min-h-[44px]"
              >
                Fazer nova solicitação
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-10 sm:py-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5DFD5]">
          <div className="space-y-1.5">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#78716C]">
              Acompanhamento de Protocolos
            </p>
            <h2 className="text-3xl font-semibold text-[#1C1917]">Meus Pedidos</h2>
            <p className="text-sm text-[#57534E]">
              Conta conectada: <strong className="text-[#1C1917]">{user.email}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNewRequest}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D90429] text-white text-sm font-semibold hover:bg-[#B80322] transition-colors self-start sm:self-auto min-h-[44px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nova Solicitação
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-zinc-200 rounded-2xl p-12 flex items-center justify-center gap-3 text-sm text-zinc-600">
            <Loader2 className="w-5 h-5 animate-spin text-[#D90429]" aria-hidden="true" />
            <span>Carregando suas solicitações...</span>
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center space-y-4">
            <h3 className="text-xl font-semibold text-[#0A0A0B]">
              Você ainda não enviou nenhuma solicitação
            </h3>
            <p className="text-sm text-zinc-600 max-w-md mx-auto">
              Escolha o equipamento, prótese, tipóia, bota ortopédica, fralda geriátrica ou medicação necessária para gerar seu primeiro protocolo na ONG.
            </p>
            <button
              type="button"
              onClick={onStartNewRequest}
              className="px-5 py-3 rounded-xl bg-[#D90429] text-white text-sm font-semibold hover:bg-[#B80322] transition-colors min-h-[44px]"
            >
              Solicitar auxílio agora
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Search & Category Filter Bar */}
            <div className="bg-white border border-[#E5DFD5] rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                  <label htmlFor="my-requests-search" className="sr-only">
                    Buscar por número de protocolo ou categoria
                  </label>
                  <Search
                    className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="my-requests-search"
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar por nº de protocolo (ex: AMC-...) ou categoria"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#D6CEBE] bg-[#FAF8F5] text-sm text-[#1C1917] placeholder:text-[#78716C] min-h-[44px] focus:outline-none focus:border-[#0F2B3D]"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      aria-label="Limpar busca"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#78716C] hover:text-[#1C1917] hover:bg-[#EFE9DF] transition-colors"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 md:w-72">
                  <SlidersHorizontal
                    className="w-4 h-4 text-[#78716C] shrink-0"
                    aria-hidden="true"
                  />
                  <label htmlFor="my-requests-category" className="sr-only">
                    Filtrar por categoria
                  </label>
                  <select
                    id="my-requests-category"
                    value={categoryFilter}
                    onChange={(e) =>
                      setCategoryFilter(e.target.value as AidCategoryId | 'todas')
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6CEBE] bg-[#FAF8F5] text-sm text-[#1C1917] min-h-[44px] focus:outline-none focus:border-[#0F2B3D]"
                  >
                    <option value="todas">Todas as categorias</option>
                    {AID_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
                <span className="tabular-nums">
                  {filteredRequests.length === requests.length
                    ? `${requests.length} ${requests.length === 1 ? 'pedido registrado' : 'pedidos registrados'}`
                    : `Mostrando ${filteredRequests.length} de ${requests.length} pedidos`}
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="text-[#0F2B3D] font-semibold hover:underline"
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            </div>

            {filteredRequests.length === 0 ? (
              <div className="bg-white border border-[#E5DFD5] rounded-2xl p-10 text-center space-y-3">
                <h3 className="text-lg font-semibold text-[#1C1917]">
                  Nenhum pedido encontrado com esse filtro
                </h3>
                <p className="text-sm text-[#57534E] max-w-md mx-auto">
                  Verifique o número de protocolo digitado ou selecione outra categoria para visualizar suas solicitações.
                </p>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="px-4 py-2.5 rounded-xl bg-[#0A0A0B] text-white text-sm font-semibold hover:bg-[#D90429] transition-colors min-h-[42px]"
                >
                  Mostrar todos os pedidos
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRequests.map((req) => {
              const cat = getCategoryDefinition(req.category);
              const statusMeta = STATUS_META[req.status];
              const StatusIcon = getStatusIcon(req.status);
              const canEdit = req.status === 'recebido' || req.status === 'pendencia';
              const canDelete = req.status === 'recebido';
              const docPhotoUrl = req.rgFrontPhotoDataUrl || req.prescriptionPhotoDataUrl;
              const docPhotoTitle = req.rgFrontPhotoDataUrl
                ? `RG (frente) — ${req.fullName}`
                : `Receita médica — ${req.fullName}`;

              return (
                <article
                  key={req.id}
                  className="bg-white border border-[#E5DFD5] rounded-2xl p-6 space-y-5"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#F0EAE0]">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
                        <span className="font-mono font-semibold text-[#1C1917] tabular-nums">
                          {req.protocolCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                          {new Date(req.createdAtMs).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <h3 className="text-xl font-semibold text-[#1C1917]">{cat.title}</h3>
                    </div>

                    <div
                      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border text-xs font-semibold self-start ${statusMeta.badgeClass}`}
                    >
                      <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{statusMeta.label}</span>
                    </div>
                  </div>

                  {/* Request Details Grid */}
                  <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                    <div>
                      <dt className="text-xs text-[#78716C]">Beneficiário</dt>
                      <dd className="font-medium text-[#1C1917] mt-0.5">{req.fullName}</dd>
                    </div>
                    {req.phone && (
                      <div>
                        <dt className="text-xs text-[#78716C]">Telefone / WhatsApp</dt>
                        <dd className="font-mono text-[#1C1917] mt-0.5 tabular-nums">{req.phone}</dd>
                      </div>
                    )}
                    {typeof req.patientWeightKg === 'number' && (
                      <div>
                        <dt className="text-xs text-[#78716C]">Peso informado</dt>
                        <dd className="font-mono text-[#1C1917] mt-0.5 tabular-nums">
                          {req.patientWeightKg} kg
                        </dd>
                      </div>
                    )}
                    {req.amputationTime && (
                      <div>
                        <dt className="text-xs text-[#78716C]">Tempo de amputação</dt>
                        <dd className="font-medium text-[#1C1917] mt-0.5">{req.amputationTime}</dd>
                      </div>
                    )}
                    {req.diaperSize && (
                      <div>
                        <dt className="text-xs text-[#78716C]">Tamanho da fralda</dt>
                        <dd className="font-semibold text-[#1C1917] mt-0.5">
                          Tamanho {req.diaperSize}
                        </dd>
                      </div>
                    )}
                    {req.fullAddress && (
                      <div className="sm:col-span-2">
                        <dt className="text-xs text-[#78716C]">Endereço completo</dt>
                        <dd className="text-[#1C1917] mt-0.5">{req.fullAddress}</dd>
                      </div>
                    )}
                  </dl>

                  {req.notes && (
                    <div className="text-xs text-[#57534E] bg-[#FAF8F5] border border-[#E5DFD5] rounded-xl p-3.5">
                      <strong className="text-[#1C1917]">Suas observações:</strong> {req.notes}
                    </div>
                  )}

                  {req.adminNote && (
                    <div className="text-sm text-[#1C1917] bg-[#F3EFE8] border border-[#D6CEBE] rounded-xl p-4 space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#9F2D2D]">
                        Retorno da Coordenação da ONG
                      </p>
                      <p>{req.adminNote}</p>
                    </div>
                  )}

                  {/* Actions Row */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[#57534E]">{statusMeta.description}</p>

                    <div className="flex flex-wrap items-center gap-2">
                      {docPhotoUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewPhoto({ url: docPhotoUrl, title: docPhotoTitle })}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D6CEBE] bg-white text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE8] min-h-[40px]"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          Ver documento
                        </button>
                      )}

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onEditRequest(req)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D6CEBE] bg-white text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE8] min-h-[40px]"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          {req.status === 'pendencia' ? 'Corrigir e reenviar' : 'Editar dados'}
                        </button>
                      )}

                      {canDelete && confirmDeleteId !== req.id && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(req.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-white text-xs font-medium text-[#9F2D2D] hover:bg-rose-50 min-h-[40px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Cancelar pedido
                        </button>
                      )}

                      {canDelete && confirmDeleteId === req.id && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={deletingId === req.id}
                            onClick={() => handleConfirmDelete(req.id)}
                            className="px-3.5 py-2 rounded-lg bg-[#9F2D2D] text-white text-xs font-semibold hover:bg-[#822222] min-h-[40px]"
                          >
                            {deletingId === req.id ? 'Cancelando...' : 'Confirmar cancelamento'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3 py-2 rounded-lg border border-[#D6CEBE] text-xs font-medium text-[#1C1917] min-h-[40px]"
                          >
                            Voltar
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
              </div>
            )}
          </div>
        )}
      </div>

      <PhotoModal
        imageUrl={previewPhoto?.url ?? null}
        title={previewPhoto?.title ?? ''}
        onClose={() => setPreviewPhoto(null)}
      />
    </section>
  );
}
