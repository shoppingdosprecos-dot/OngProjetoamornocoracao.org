import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Loader2,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { updateAidRequestStatusByAdmin } from '../services/requestsService';
import {
  AID_CATEGORIES,
  AidCategoryId,
  AidRequestRecord,
  FIELD_LIMITS,
  getCategoryDefinition,
  RequestStatus,
  STATUS_META,
} from '../types/aid';
import { PhotoModal } from './PhotoModal';

interface AdminDashboardViewProps {
  requests: AidRequestRecord[];
  loading: boolean;
  error: string;
}

const STATUS_FILTERS: { id: RequestStatus | 'todos'; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'recebido', label: 'Recebidos' },
  { id: 'em_analise', label: 'Em Análise' },
  { id: 'aprovado', label: 'Aprovados' },
  { id: 'pendencia', label: 'Pendências' },
  { id: 'entregue', label: 'Entregues' },
];

export function AdminDashboardView({
  requests,
  loading,
  error,
}: AdminDashboardViewProps) {
  const [statusFilter, setStatusFilter] = useState<RequestStatus | 'todos'>('todos');
  const [categoryFilter, setCategoryFilter] = useState<AidCategoryId | 'todas'>('todas');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<RequestStatus>('em_analise');
  const [draftAdminNote, setDraftAdminNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [photoPreview, setPhotoPreview] = useState<{ url: string; title: string } | null>(null);

  const counts = useMemo(() => {
    return {
      total: requests.length,
      recebido: requests.filter((r) => r.status === 'recebido').length,
      em_analise: requests.filter((r) => r.status === 'em_analise').length,
      aprovado: requests.filter((r) => r.status === 'aprovado').length,
      entregue: requests.filter((r) => r.status === 'entregue').length,
      pendencia: requests.filter((r) => r.status === 'pendencia').length,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return requests.filter((item) => {
      if (statusFilter !== 'todos' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'todas' && item.category !== categoryFilter) return false;
      if (!term) return true;
      return (
        item.protocolCode.toLowerCase().includes(term) ||
        item.fullName.toLowerCase().includes(term) ||
        (item.phone ?? '').toLowerCase().includes(term) ||
        item.requesterEmail.toLowerCase().includes(term)
      );
    });
  }, [requests, statusFilter, categoryFilter, searchTerm]);

  const selectedRequest = useMemo(
    () => requests.find((r) => r.id === selectedId) ?? filteredRequests[0] ?? null,
    [requests, selectedId, filteredRequests]
  );

  const handleSelectRequest = (req: AidRequestRecord) => {
    setSelectedId(req.id);
    setDraftStatus(req.status);
    setDraftAdminNote(req.adminNote ?? '');
    setSaveMessage('');
  };

  const handleSaveUpdate = async () => {
    if (!selectedRequest) return;
    setSaving(true);
    setSaveMessage('');
    try {
      await updateAidRequestStatusByAdmin(selectedRequest.id, draftStatus, draftAdminNote);
      setSaveMessage('Parecer e etapa salvos com sucesso.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-1.5 pb-6 border-b border-zinc-200">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D90429]">
            Coordenação ONG Projeto Amor no Coração
          </p>
          <h2 className="text-3xl font-semibold text-[#0A0A0B]">
            Painel de Triagem e Atendimento
          </h2>
          <p className="text-sm text-zinc-600">
            Confira documentos enviados, atualize o status dos pedidos e registre orientações para os beneficiários.
          </p>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-white border border-[#E5DFD5] rounded-xl p-4">
            <span className="text-xs text-[#78716C] block">Total de pedidos</span>
            <span className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums mt-1 block">
              {counts.total}
            </span>
          </div>
          <div className="bg-white border border-[#E5DFD5] rounded-xl p-4">
            <span className="text-xs text-[#78716C] block">Recebidos</span>
            <span className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums mt-1 block">
              {counts.recebido}
            </span>
          </div>
          <div className="bg-white border border-[#E5DFD5] rounded-xl p-4">
            <span className="text-xs text-[#78716C] block">Em Análise</span>
            <span className="font-mono text-2xl font-semibold text-amber-800 tabular-nums mt-1 block">
              {counts.em_analise}
            </span>
          </div>
          <div className="bg-white border border-[#E5DFD5] rounded-xl p-4">
            <span className="text-xs text-[#78716C] block">Aprovados</span>
            <span className="font-mono text-2xl font-semibold text-sky-900 tabular-nums mt-1 block">
              {counts.aprovado}
            </span>
          </div>
          <div className="bg-white border border-[#E5DFD5] rounded-xl p-4">
            <span className="text-xs text-[#78716C] block">Pendências</span>
            <span className="font-mono text-2xl font-semibold text-[#9F2D2D] tabular-nums mt-1 block">
              {counts.pendencia}
            </span>
          </div>
          <div className="bg-white border border-[#E5DFD5] rounded-xl p-4">
            <span className="text-xs text-[#78716C] block">Entregues</span>
            <span className="font-mono text-2xl font-semibold text-[#1E4D3B] tabular-nums mt-1 block">
              {counts.entregue}
            </span>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white border border-[#E5DFD5] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5 bg-[#FAF8F5] p-1 rounded-xl border border-[#E5DFD5]">
              {STATUS_FILTERS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.id
                      ? 'bg-white text-[#1C1917] shadow-sm border border-[#E5DFD5]'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar protocolo, nome ou telefone..."
                  aria-label="Buscar solicitações"
                  className="pl-10 pr-4 py-2 rounded-xl border border-[#D6CEBE] bg-[#FAF8F5] text-sm text-[#1C1917] w-full sm:w-64 min-h-[40px]"
                />
              </div>

              <div className="relative flex items-center">
                <SlidersHorizontal
                  className="w-4 h-4 text-[#78716C] absolute left-3.5 pointer-events-none"
                  aria-hidden="true"
                />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as AidCategoryId | 'todas')}
                  aria-label="Filtrar por tipo de auxílio"
                  className="pl-10 pr-8 py-2 rounded-xl border border-[#D6CEBE] bg-[#FAF8F5] text-sm text-[#1C1917] min-h-[40px]"
                >
                  <option value="todas">Todos os auxílios</option>
                  {AID_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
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
          <div className="bg-white border border-[#E5DFD5] rounded-2xl p-12 flex items-center justify-center gap-3 text-sm text-[#57534E]">
            <Loader2 className="w-5 h-5 animate-spin text-[#9F2D2D]" aria-hidden="true" />
            <span>Carregando solicitações da ONG...</span>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="bg-white border border-[#E5DFD5] rounded-2xl p-10 text-center text-sm text-[#57534E]">
            Nenhuma solicitação encontrada com os filtros atuais.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* List Column */}
            <div className="lg:col-span-5 space-y-3">
              {filteredRequests.map((req) => {
                const cat = getCategoryDefinition(req.category);
                const statusMeta = STATUS_META[req.status];
                const isSelected = selectedRequest?.id === req.id;

                return (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() => handleSelectRequest(req)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors space-y-2 ${
                      isSelected
                        ? 'bg-white border-[#D90429] ring-1 ring-[#D90429]'
                        : 'bg-white border-zinc-200 hover:border-[#0A0A0B]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#78716C] tabular-nums">
                        {req.protocolCode}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded border text-[11px] font-semibold ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#1C1917]">{req.fullName}</p>
                      <p className="text-xs text-[#57534E]">
                        {cat.title} · {new Date(req.createdAtMs).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Inspector Column */}
            {selectedRequest && (
              <div className="lg:col-span-7 bg-white border border-[#E5DFD5] rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E5DFD5]">
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#78716C] tabular-nums">
                      {selectedRequest.protocolCode}
                    </p>
                    <h3 className="text-2xl font-semibold text-[#1C1917] mt-1">
                      {selectedRequest.fullName}
                    </h3>
                    <p className="text-sm text-[#57534E]">
                      {getCategoryDefinition(selectedRequest.category).title} · Enviado por{' '}
                      {selectedRequest.requesterEmail}
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  {selectedRequest.phone && (
                    <div>
                      <dt className="text-xs text-[#78716C]">Telefone / WhatsApp</dt>
                      <dd className="font-mono text-[#1C1917] mt-0.5 tabular-nums">
                        {selectedRequest.phone}
                      </dd>
                    </div>
                  )}
                  {typeof selectedRequest.patientWeightKg === 'number' && (
                    <div>
                      <dt className="text-xs text-[#78716C]">Peso do paciente</dt>
                      <dd className="font-mono text-[#1C1917] mt-0.5 tabular-nums">
                        {selectedRequest.patientWeightKg} kg
                      </dd>
                    </div>
                  )}
                  {selectedRequest.amputationTime && (
                    <div>
                      <dt className="text-xs text-[#78716C]">Tempo de amputação</dt>
                      <dd className="font-medium text-[#1C1917] mt-0.5">
                        {selectedRequest.amputationTime}
                      </dd>
                    </div>
                  )}
                  {selectedRequest.diaperSize && (
                    <div>
                      <dt className="text-xs text-[#78716C]">Tamanho da fralda</dt>
                      <dd className="font-semibold text-[#1C1917] mt-0.5">
                        Tamanho {selectedRequest.diaperSize}
                      </dd>
                    </div>
                  )}
                  {selectedRequest.fullAddress && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-[#78716C]">Endereço completo</dt>
                      <dd className="text-[#1C1917] mt-0.5">{selectedRequest.fullAddress}</dd>
                    </div>
                  )}
                </dl>

                {selectedRequest.notes && (
                  <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5DFD5] text-sm text-[#1C1917]">
                    <span className="text-xs font-semibold text-[#78716C] block mb-1">
                      Observações do solicitante
                    </span>
                    {selectedRequest.notes}
                  </div>
                )}

                {(selectedRequest.rgFrontPhotoDataUrl ||
                  selectedRequest.prescriptionPhotoDataUrl) && (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#78716C] block">
                      {selectedRequest.rgFrontPhotoDataUrl
                        ? 'Foto do RG (frente)'
                        : 'Foto da receita médica atualizada'}
                    </span>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl bg-[#FAF8F5] border border-[#E5DFD5]">
                      <img
                        src={
                          selectedRequest.rgFrontPhotoDataUrl ||
                          selectedRequest.prescriptionPhotoDataUrl
                        }
                        alt="Documento anexado"
                        referrerPolicy="no-referrer"
                        className="w-48 h-32 object-cover rounded-lg border border-[#D6CEBE] bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPhotoPreview({
                            url:
                              selectedRequest.rgFrontPhotoDataUrl ||
                              selectedRequest.prescriptionPhotoDataUrl ||
                              '',
                            title: selectedRequest.rgFrontPhotoDataUrl
                              ? `RG (frente) — ${selectedRequest.fullName}`
                              : `Receita médica — ${selectedRequest.fullName}`,
                          })
                        }
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D6CEBE] bg-white text-sm font-medium text-[#1C1917] hover:bg-[#F3EFE8] min-h-[42px]"
                      >
                        <Eye className="w-4 h-4" aria-hidden="true" />
                        Ampliar documento
                      </button>
                    </div>
                  </div>
                )}

                {/* Status & Coordinator Note Editor */}
                <div className="pt-4 border-t border-[#E5DFD5] space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="admin-status-select"
                        className="block text-sm font-semibold text-[#1C1917]"
                      >
                        Etapa do atendimento
                      </label>
                      <select
                        id="admin-status-select"
                        value={draftStatus}
                        onChange={(e) => setDraftStatus(e.target.value as RequestStatus)}
                        className="w-full px-4 py-2.5 rounded-xl border border-[#D6CEBE] bg-[#FAF8F5] text-sm text-[#1C1917] min-h-[44px]"
                      >
                        <option value="recebido">Pedido Recebido</option>
                        <option value="em_analise">Em Análise</option>
                        <option value="aprovado">Aprovado / Em Preparo</option>
                        <option value="pendencia">Pendência de Documento</option>
                        <option value="entregue">Atendido / Entregue</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="admin-note-input"
                      className="block text-sm font-semibold text-[#1C1917]"
                    >
                      Mensagem para o solicitante (opcional)
                    </label>
                    <textarea
                      id="admin-note-input"
                      rows={3}
                      maxLength={FIELD_LIMITS.ADMIN_NOTE_MAX}
                      value={draftAdminNote}
                      onChange={(e) => setDraftAdminNote(e.target.value)}
                      placeholder="Ex: Equipamento separado. Nossa equipe entrará em contato para agendar a retirada ou entrega."
                      className="w-full px-4 py-3 rounded-xl border border-[#D6CEBE] bg-[#FAF8F5] text-sm text-[#1C1917]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {saveMessage ? (
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E4D3B]">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        {saveMessage}
                      </span>
                    ) : (
                      <span className="text-xs text-[#78716C]">
                        Última atualização:{' '}
                        {new Date(selectedRequest.updatedAtMs).toLocaleString('pt-BR')}
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveUpdate}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D90429] text-white text-sm font-semibold hover:bg-[#B80322] disabled:opacity-60 transition-colors min-h-[44px]"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          Salvando...
                        </>
                      ) : (
                        'Atualizar atendimento'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <PhotoModal
        imageUrl={photoPreview?.url ?? null}
        title={photoPreview?.title ?? ''}
        onClose={() => setPhotoPreview(null)}
      />
    </section>
  );
}
