import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  FileCheck2,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { compressDocumentPhoto } from '../lib/imageCompression';
import {
  generateAllAid3DThumbnails,
  getCachedAid3DThumbnails,
} from '../lib/aid3dThumbnails';
import { createAidRequest, updateAidRequestByOwner } from '../services/requestsService';
import {
  AID_CATEGORIES,
  AidCategoryId,
  AidRequestDraft,
  AidRequestRecord,
  DIAPER_SIZES,
  DiaperSize,
  FIELD_LIMITS,
  getCategoryDefinition,
} from '../types/aid';

const DRAFT_STORAGE_KEY = 'amc_request_draft_v1';

interface RequestFormProps {
  selectedCategory: AidCategoryId;
  onChangeCategory: (category: AidCategoryId) => void;
  user: User | null;
  onRequestGoogleSignIn: () => Promise<User | null>;
  editingRecord?: AidRequestRecord | null;
  onCancelEdit?: () => void;
  onSubmitted: (record: AidRequestRecord, isEdit: boolean) => void;
}

const EMPTY_DRAFT: AidRequestDraft = {
  category: 'cadeira_rodas',
  fullName: '',
  fullAddress: '',
  phone: '',
  patientWeightKg: '',
  rgFrontPhotoDataUrl: '',
  amputationTime: '',
  diaperSize: '',
  prescriptionPhotoDataUrl: '',
  notes: '',
};

const AMPUTATION_PRESETS = [
  'Menos de 6 meses',
  '6 meses a 1 ano',
  '1 a 3 anos',
  'Mais de 3 anos',
];

function formatPhoneBR(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function RequestForm({
  selectedCategory,
  onChangeCategory,
  user,
  onRequestGoogleSignIn,
  editingRecord,
  onCancelEdit,
  onSubmitted,
}: RequestFormProps) {
  const [draft, setDraft] = useState<AidRequestDraft>(() => {
    if (editingRecord) {
      return {
        category: editingRecord.category,
        fullName: editingRecord.fullName,
        fullAddress: editingRecord.fullAddress ?? '',
        phone: editingRecord.phone ?? '',
        patientWeightKg:
          typeof editingRecord.patientWeightKg === 'number'
            ? String(editingRecord.patientWeightKg)
            : '',
        rgFrontPhotoDataUrl: editingRecord.rgFrontPhotoDataUrl ?? '',
        amputationTime: editingRecord.amputationTime ?? '',
        diaperSize: editingRecord.diaperSize ?? '',
        prescriptionPhotoDataUrl: editingRecord.prescriptionPhotoDataUrl ?? '',
        notes: editingRecord.notes ?? '',
      };
    }

    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<AidRequestDraft>;
        return { ...EMPTY_DRAFT, ...parsed, category: selectedCategory };
      }
    } catch {
      // Ignore malformed storage
    }
    return { ...EMPTY_DRAFT, category: selectedCategory };
  });

  const [photoMeta, setPhotoMeta] = useState<{ sizeKb?: number; fileName?: string }>({});
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string>('');
  const [successRecord, setSuccessRecord] = useState<AidRequestRecord | null>(null);
  const [thumbnails3D, setThumbnails3D] = useState<Partial<Record<AidCategoryId, string>>>(() =>
    getCachedAid3DThumbnails()
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let mounted = true;
    void generateAllAid3DThumbnails().then((map) => {
      if (mounted && map) setThumbnails3D({ ...map });
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    setDraft((prev) => ({ ...prev, category: selectedCategory }));
    setErrors({});
    setSubmitError('');
  }, [selectedCategory]);

  useEffect(() => {
    if (editingRecord) {
      setDraft({
        category: editingRecord.category,
        fullName: editingRecord.fullName,
        fullAddress: editingRecord.fullAddress ?? '',
        phone: editingRecord.phone ?? '',
        patientWeightKg:
          typeof editingRecord.patientWeightKg === 'number'
            ? String(editingRecord.patientWeightKg)
            : '',
        rgFrontPhotoDataUrl: editingRecord.rgFrontPhotoDataUrl ?? '',
        amputationTime: editingRecord.amputationTime ?? '',
        diaperSize: editingRecord.diaperSize ?? '',
        prescriptionPhotoDataUrl: editingRecord.prescriptionPhotoDataUrl ?? '',
        notes: editingRecord.notes ?? '',
      });
    }
  }, [editingRecord]);

  useEffect(() => {
    if (editingRecord) return;
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore quota errors on very large drafts
    }
  }, [draft, editingRecord]);

  const categoryDef = getCategoryDefinition(draft.category);
  const isMobility = categoryDef.group === 'mobilidade_hospitalar';
  const isProsthesis = categoryDef.group === 'protese_sob_medida';
  const isDiapers = categoryDef.group === 'fraldas_geriatricas';
  const isMedications = categoryDef.group === 'medicacoes';

  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    targetField: 'rgFrontPhotoDataUrl' | 'prescriptionPhotoDataUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCompressingPhoto(true);
    setErrors((prev) => {
      const next = { ...prev };
      delete next[targetField];
      return next;
    });

    try {
      const result = await compressDocumentPhoto(file);
      setDraft((prev) => ({ ...prev, [targetField]: result.dataUrl }));
      setPhotoMeta({ sizeKb: result.sizeKb, fileName: file.name });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Não foi possível processar a imagem.';
      setErrors((prev) => ({ ...prev, [targetField]: message }));
    } finally {
      setCompressingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const validateDraft = (): boolean => {
    const nextErrors: Record<string, string> = {};
    const name = draft.fullName.trim();
    const address = draft.fullAddress.trim();
    const phone = draft.phone.trim();
    const phoneDigits = phone.replace(/\D/g, '');

    if (name.length < FIELD_LIMITS.NAME_MIN || name.length > FIELD_LIMITS.NAME_MAX) {
      nextErrors.fullName = 'Informe o nome completo (mínimo 3 letras).';
    }

    if (isMobility || isDiapers || isMedications) {
      if (address.length < FIELD_LIMITS.ADDRESS_MIN || address.length > FIELD_LIMITS.ADDRESS_MAX) {
        nextErrors.fullAddress = 'Informe o endereço completo (rua, número, bairro e cidade).';
      }
    }

    if (isMobility || isProsthesis || isDiapers) {
      if (phoneDigits.length < 8 || phone.length > FIELD_LIMITS.PHONE_MAX) {
        nextErrors.phone = 'Informe um telefone ou WhatsApp válido com DDD.';
      }
    } else if (phone && (phoneDigits.length < 8 || phone.length > FIELD_LIMITS.PHONE_MAX)) {
      nextErrors.phone = 'Telefone inválido. Use DDD + número ou deixe em branco.';
    }

    if (isMobility) {
      const parsedWeight = Number(draft.patientWeightKg.replace(',', '.'));
      if (
        !draft.patientWeightKg.trim() ||
        Number.isNaN(parsedWeight) ||
        parsedWeight < FIELD_LIMITS.WEIGHT_MIN ||
        parsedWeight > FIELD_LIMITS.WEIGHT_MAX
      ) {
        nextErrors.patientWeightKg = `Informe o peso entre ${FIELD_LIMITS.WEIGHT_MIN} kg e ${FIELD_LIMITS.WEIGHT_MAX} kg.`;
      }
      if (!draft.rgFrontPhotoDataUrl) {
        nextErrors.rgFrontPhotoDataUrl = 'Envie uma foto legível da frente do RG.';
      }
    }

    if (isProsthesis) {
      const amp = draft.amputationTime.trim();
      if (amp.length < FIELD_LIMITS.AMPUTATION_MIN || amp.length > FIELD_LIMITS.AMPUTATION_MAX) {
        nextErrors.amputationTime = 'Informe há quanto tempo ocorreu a amputação (ex: 8 meses).';
      }
    }

    if (isDiapers) {
      if (!draft.diaperSize) {
        nextErrors.diaperSize = 'Selecione o tamanho da fralda geriátrica.';
      }
    }

    if (isMedications) {
      if (!draft.prescriptionPhotoDataUrl) {
        nextErrors.prescriptionPhotoDataUrl = 'Envie uma foto legível da receita médica atualizada.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!validateDraft()) {
      return;
    }

    setSubmitting(true);
    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await onRequestGoogleSignIn();
        if (!activeUser) {
          setSubmitError(
            'É necessário confirmar sua conta Google para enviar o pedido com segurança e receber o código de protocolo.'
          );
          setSubmitting(false);
          return;
        }
      }

      if (editingRecord) {
        await updateAidRequestByOwner(editingRecord.id, draft);
        const updatedRecord: AidRequestRecord = {
          ...editingRecord,
          fullName: draft.fullName.trim(),
          fullAddress: draft.fullAddress.trim() || undefined,
          phone: draft.phone.trim() || undefined,
          patientWeightKg: draft.patientWeightKg ? Number(draft.patientWeightKg.replace(',', '.')) : undefined,
          rgFrontPhotoDataUrl: draft.rgFrontPhotoDataUrl || undefined,
          amputationTime: draft.amputationTime.trim() || undefined,
          diaperSize: (draft.diaperSize as DiaperSize) || undefined,
          prescriptionPhotoDataUrl: draft.prescriptionPhotoDataUrl || undefined,
          notes: draft.notes.trim(),
          status: 'recebido',
          updatedAtMs: Date.now(),
        };
        setSuccessRecord(updatedRecord);
        onSubmitted(updatedRecord, true);
      } else {
        const created = await createAidRequest(activeUser, draft);
        try {
          localStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {
          // Ignore storage error
        }
        setSuccessRecord(created);
        setDraft({ ...EMPTY_DRAFT, category: selectedCategory });
        setPhotoMeta({});
        onSubmitted(created, false);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Não foi possível enviar sua solicitação. Tente novamente.';
      setSubmitError(
        msg.includes('permission') || msg.includes('PERMISSION_DENIED')
          ? 'Erro de permissão ao salvar. Verifique se sua conta Google possui e-mail verificado e se todos os campos obrigatórios foram preenchidos.'
          : msg
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (successRecord) {
    return (
      <div className="bg-white border border-[#E5DFD5] rounded-2xl p-6 sm:p-10 space-y-6">
        <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#1E4D3B]">
          <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#1E4D3B]">
            Solicitação Registrada com Sucesso
          </p>
          <h3 className="text-2xl sm:text-3xl font-semibold text-[#1C1917]">
            {editingRecord
              ? 'Seus dados foram atualizados e reenviados'
              : 'Recebemos o seu pedido de auxílio'}
          </h3>
          <p className="text-sm text-[#57534E] leading-relaxed max-w-2xl">
            Nossa equipe da ONG Projeto Amor no Coração já recebeu sua ficha. Guarde o código de protocolo abaixo para acompanhar o andamento na aba Meus Pedidos.
          </p>
        </div>

        <div className="bg-[#F3EFE8] border border-[#E5DFD5] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs text-[#78716C] block">Código de Protocolo</span>
            <span className="font-mono text-2xl font-semibold tracking-tight text-[#1C1917] tabular-nums">
              {successRecord.protocolCode}
            </span>
          </div>
          <div className="text-sm text-[#57534E] space-y-0.5">
            <p className="font-medium text-[#1C1917]">
              {getCategoryDefinition(successRecord.category).title}
            </p>
            <p>Beneficiário: {successRecord.fullName}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setSuccessRecord(null);
              if (onCancelEdit) onCancelEdit();
            }}
            className="px-5 py-3 rounded-lg bg-[#0F2B3D] text-white text-sm font-medium hover:bg-[#173D54] transition-colors min-h-[44px]"
          >
            Fazer outra solicitação
          </button>
        </div>
      </div>
    );
  }

  const activePhotoField = isMobility
    ? 'rgFrontPhotoDataUrl'
    : isMedications
      ? 'prescriptionPhotoDataUrl'
      : null;
  const activePhotoValue = activePhotoField ? draft[activePhotoField] : '';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column: Category Switcher & Checklist */}
      <aside className="lg:col-span-4 space-y-6">
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-[#0A0A0B]">
              1. Tipo de Auxílio
            </h3>
            <p className="text-xs text-zinc-600">
              Selecione exatamente o que o paciente precisa:
            </p>
          </div>

          <div className="space-y-2" role="radiogroup" aria-label="Tipo de auxílio">
            {AID_CATEGORIES.map((item) => {
              const isSelected = draft.category === item.id;
              const thumbUrl = thumbnails3D[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={Boolean(editingRecord)}
                  onClick={() => onChangeCategory(item.id)}
                  role="radio"
                  aria-checked={isSelected}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm transition-colors flex items-center justify-between gap-3 min-h-[52px] ${
                    isSelected
                      ? 'bg-[#0A0A0B] text-white border-[#0A0A0B] font-semibold'
                      : 'bg-[#F5F5F7] text-[#0A0A0B] border-zinc-200 hover:border-[#0A0A0B] font-medium'
                  } ${editingRecord && !isSelected ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    {thumbUrl && (
                      <span
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 overflow-hidden ${
                          isSelected ? 'bg-white/15' : 'bg-[#0A0A0B]'
                        }`}
                      >
                        <img
                          src={thumbUrl}
                          alt=""
                          className="w-8 h-8 object-contain"
                        />
                      </span>
                    )}
                    <span className="truncate">{item.title}</span>
                  </span>
                  {isSelected && (
                    <span className="text-[11px] text-[#FF5C72] shrink-0">Ativo</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-3">
          <h4 className="text-sm font-semibold text-[#0A0A0B]">
            O que é obrigatório para {categoryDef.title}:
          </h4>
          <ul className="space-y-2 text-xs text-zinc-600">
            {categoryDef.requiredFieldsList.map((req) => (
              <li key={req} className="flex items-start gap-2">
                <FileCheck2 className="w-4 h-4 text-[#D90429] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{req}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Right Column: Dynamic Accessible Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="lg:col-span-8 bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div className="pb-5 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#D90429]">
              2. Ficha de Solicitação
            </p>
            <h3 className="text-2xl font-semibold text-[#0A0A0B]">
              {categoryDef.title}
            </h3>
            <p className="text-sm text-zinc-600">{categoryDef.subtitle}</p>
          </div>
          {editingRecord && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-4 py-2 rounded-lg border border-zinc-300 text-sm font-medium text-[#0A0A0B] hover:bg-zinc-100 self-start"
            >
              Cancelar edição
            </button>
          )}
        </div>

        {submitError && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-[#9F2D2D] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Full Name (Always Required) */}
        <div className="space-y-1.5">
          <label htmlFor="field-fullName" className="block text-sm font-semibold text-[#1C1917]">
            Nome completo do paciente / beneficiário <span className="text-[#9F2D2D]">*</span>
          </label>
          <input
            id="field-fullName"
            type="text"
            autoComplete="name"
            maxLength={FIELD_LIMITS.NAME_MAX}
            value={draft.fullName}
            onChange={(e) => setDraft((prev) => ({ ...prev, fullName: e.target.value }))}
            placeholder="Ex: Maria Aparecida da Silva"
            className={`w-full px-4 py-3 rounded-xl border bg-[#FAF8F5] text-[#1C1917] placeholder:text-[#78716C] text-base min-h-[48px] ${
              errors.fullName ? 'border-[#9F2D2D]' : 'border-[#D6CEBE]'
            }`}
          />
          {errors.fullName && (
            <p className="text-xs text-[#9F2D2D] font-medium">{errors.fullName}</p>
          )}
        </div>

        {/* Full Address (Mobility/Hospital, Diapers, Medications) */}
        {(isMobility || isDiapers || isMedications) && (
          <div className="space-y-1.5">
            <label htmlFor="field-fullAddress" className="block text-sm font-semibold text-[#1C1917]">
              Endereço completo <span className="text-[#9F2D2D]">*</span>
            </label>
            <input
              id="field-fullAddress"
              type="text"
              autoComplete="street-address"
              maxLength={FIELD_LIMITS.ADDRESS_MAX}
              value={draft.fullAddress}
              onChange={(e) => setDraft((prev) => ({ ...prev, fullAddress: e.target.value }))}
              placeholder="Rua, número, complemento, bairro, cidade e CEP"
              className={`w-full px-4 py-3 rounded-xl border bg-[#FAF8F5] text-[#1C1917] placeholder:text-[#78716C] text-base min-h-[48px] ${
                errors.fullAddress ? 'border-[#9F2D2D]' : 'border-[#D6CEBE]'
              }`}
            />
            {errors.fullAddress && (
              <p className="text-xs text-[#9F2D2D] font-medium">{errors.fullAddress}</p>
            )}
          </div>
        )}

        {/* Phone & Weight Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="field-phone" className="block text-sm font-semibold text-[#1C1917]">
              Telefone / WhatsApp {isMedications ? '(opcional)' : <span className="text-[#9F2D2D]">*</span>}
            </label>
            <input
              id="field-phone"
              type="tel"
              autoComplete="tel"
              maxLength={FIELD_LIMITS.PHONE_MAX}
              value={draft.phone}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, phone: formatPhoneBR(e.target.value) }))
              }
              placeholder="(11) 99999-9999"
              className={`w-full px-4 py-3 rounded-xl border bg-[#FAF8F5] text-[#1C1917] placeholder:text-[#78716C] text-base font-mono tabular-nums min-h-[48px] ${
                errors.phone ? 'border-[#9F2D2D]' : 'border-[#D6CEBE]'
              }`}
            />
            {errors.phone && (
              <p className="text-xs text-[#9F2D2D] font-medium">{errors.phone}</p>
            )}
          </div>

          {isMobility && (
            <div className="space-y-1.5">
              <label htmlFor="field-weight" className="block text-sm font-semibold text-[#1C1917]">
                Peso da pessoa (kg) <span className="text-[#9F2D2D]">*</span>
              </label>
              <input
                id="field-weight"
                type="number"
                inputMode="decimal"
                min={FIELD_LIMITS.WEIGHT_MIN}
                max={FIELD_LIMITS.WEIGHT_MAX}
                step="0.5"
                value={draft.patientWeightKg}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, patientWeightKg: e.target.value }))
                }
                placeholder="Ex: 72"
                className={`w-full px-4 py-3 rounded-xl border bg-[#FAF8F5] text-[#1C1917] placeholder:text-[#78716C] text-base font-mono tabular-nums min-h-[48px] ${
                  errors.patientWeightKg ? 'border-[#9F2D2D]' : 'border-[#D6CEBE]'
                }`}
              />
              <p className="text-xs text-[#78716C]">
                Essencial para selecionar a largura e capacidade de carga segura do equipamento.
              </p>
              {errors.patientWeightKg && (
                <p className="text-xs text-[#9F2D2D] font-medium">{errors.patientWeightKg}</p>
              )}
            </div>
          )}
        </div>

        {/* Prosthesis Specific: Amputation Time */}
        {isProsthesis && (
          <div className="space-y-3">
            <label htmlFor="field-amputation" className="block text-sm font-semibold text-[#1C1917]">
              Tempo de amputação <span className="text-[#9F2D2D]">*</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {AMPUTATION_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, amputationTime: preset }))}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors min-h-[40px] ${
                    draft.amputationTime === preset
                      ? 'bg-[#1C1917] text-white border-[#1C1917]'
                      : 'bg-[#FAF8F5] text-[#1C1917] border-[#D6CEBE] hover:bg-[#F3EFE8]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              id="field-amputation"
              type="text"
              maxLength={FIELD_LIMITS.AMPUTATION_MAX}
              value={draft.amputationTime}
              onChange={(e) => setDraft((prev) => ({ ...prev, amputationTime: e.target.value }))}
              placeholder="Ou digite o tempo exato (ex: 1 ano e 4 meses)"
              className={`w-full px-4 py-3 rounded-xl border bg-[#FAF8F5] text-[#1C1917] placeholder:text-[#78716C] text-base min-h-[48px] ${
                errors.amputationTime ? 'border-[#9F2D2D]' : 'border-[#D6CEBE]'
              }`}
            />
            {errors.amputationTime && (
              <p className="text-xs text-[#9F2D2D] font-medium">{errors.amputationTime}</p>
            )}
          </div>
        )}

        {/* Diaper Specific: Size Selector */}
        {isDiapers && (
          <div className="space-y-2.5">
            <span className="block text-sm font-semibold text-[#1C1917]">
              Tamanho da fralda geriátrica <span className="text-[#9F2D2D]">*</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              {DIAPER_SIZES.map((item) => {
                const selected = draft.diaperSize === item.size;
                return (
                  <button
                    key={item.size}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, diaperSize: item.size }))}
                    className={`p-3 rounded-xl border text-left transition-colors min-h-[72px] ${
                      selected
                        ? 'bg-[#0A0A0B] text-white border-[#0A0A0B]'
                        : 'bg-[#F5F5F7] text-[#0A0A0B] border-zinc-200 hover:border-[#0A0A0B]'
                    }`}
                  >
                    <span className="block text-base font-bold">{item.size}</span>
                    <span
                      className={`block text-[11px] leading-snug mt-0.5 ${
                        selected ? 'text-white/90' : 'text-[#57534E]'
                      }`}
                    >
                      {item.guide}
                    </span>
                  </button>
                );
              })}
            </div>
            {errors.diaperSize && (
              <p className="text-xs text-[#9F2D2D] font-medium">{errors.diaperSize}</p>
            )}
          </div>
        )}

        {/* Photo Upload (RG Front for Mobility/Hospital OR Updated Prescription for Medications) */}
        {activePhotoField && (
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-[#1C1917]">
              {isMobility ? 'Foto do RG (frente)' : 'Foto da receita médica atualizada'}{' '}
              <span className="text-[#9F2D2D]">*</span>
            </label>
            <p className="text-xs text-[#57534E]">
              {isMobility
                ? 'Fotografe a frente do documento em local iluminado para conferência dos dados.'
                : 'Certifique-se de que o nome do paciente, medicamentos, data e assinatura/CRM do médico estejam legíveis.'}
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handlePhotoUpload(e, activePhotoField)}
              className="sr-only"
              id="document-photo-input"
            />

            {!activePhotoValue ? (
              <div
                className={`border-2 border-dashed rounded-2xl p-6 text-center space-y-4 bg-[#FAF8F5] ${
                  errors[activePhotoField] ? 'border-[#9F2D2D]' : 'border-[#D6CEBE]'
                }`}
              >
                <div className="flex justify-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#E5DFD5] flex items-center justify-center text-[#9F2D2D]">
                    {compressingPhoto ? (
                      <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Camera className="w-5 h-5" aria-hidden="true" />
                    )}
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-[#1C1917]">
                    {compressingPhoto
                      ? 'Preparando e otimizando foto...'
                      : isMobility
                        ? 'Anexar foto da frente do RG'
                        : 'Anexar foto da receita atualizada'}
                  </p>
                  <p className="text-xs text-[#78716C]">
                    Formatos JPG, PNG ou WebP · Redução automática para envio rápido
                  </p>
                </div>
                <label
                  htmlFor="document-photo-input"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1917] text-white text-sm font-medium hover:bg-[#292524] cursor-pointer transition-colors min-h-[44px]"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  Escolher foto ou tirar agora
                </label>
              </div>
            ) : (
              <div className="border border-[#E5DFD5] rounded-2xl p-4 bg-[#FAF8F5] flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <img
                  src={activePhotoValue}
                  alt={isMobility ? 'Prévia do RG frente' : 'Prévia da receita atualizada'}
                  referrerPolicy="no-referrer"
                  className="w-full sm:w-40 h-28 object-cover rounded-xl border border-[#D6CEBE] bg-white"
                />
                <div className="flex-1 space-y-1.5">
                  <p className="text-sm font-semibold text-[#1E4D3B]">
                    Documento anexado com sucesso
                  </p>
                  <p className="text-xs text-[#57534E]">
                    {photoMeta.fileName ? `${photoMeta.fileName} · ` : ''}
                    {photoMeta.sizeKb ? `${photoMeta.sizeKb} KB otimizados` : 'Pronto para envio'}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <label
                      htmlFor="document-photo-input"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D6CEBE] bg-white text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE8] cursor-pointer min-h-[38px]"
                    >
                      Trocar foto
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((prev) => ({ ...prev, [activePhotoField]: '' }));
                        setPhotoMeta({});
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-white text-xs font-medium text-[#9F2D2D] hover:bg-rose-50 min-h-[38px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Remover
                    </button>
                  </div>
                </div>
              </div>
            )}

            {errors[activePhotoField] && (
              <p className="text-xs text-[#9F2D2D] font-medium">{errors[activePhotoField]}</p>
            )}
          </div>
        )}

        {/* Optional Notes */}
        <div className="space-y-1.5">
          <label htmlFor="field-notes" className="block text-sm font-semibold text-[#1C1917]">
            Observações adicionais (opcional)
          </label>
          <textarea
            id="field-notes"
            rows={3}
            maxLength={FIELD_LIMITS.NOTES_MAX}
            value={draft.notes}
            onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
            placeholder="Ex: Ponto de referência do endereço, melhor horário para contato ou detalhes sobre a necessidade."
            className="w-full px-4 py-3 rounded-xl border border-[#D6CEBE] bg-[#FAF8F5] text-[#1C1917] placeholder:text-[#78716C] text-sm"
          />
          <p className="text-xs text-[#78716C] text-right tabular-nums">
            {draft.notes.length}/{FIELD_LIMITS.NOTES_MAX}
          </p>
        </div>

        {/* Submit Bar */}
        <div className="pt-4 border-t border-[#E5DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-[#57534E] leading-relaxed">
            {user ? (
              <span>
                Enviando como <strong className="text-[#1C1917]">{user.email}</strong>
              </span>
            ) : (
              <span>
                Ao enviar, você confirmará seu login Google para acompanhar o protocolo com segurança.
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || compressingPhoto}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#D90429] text-white text-sm font-semibold hover:bg-[#B80322] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 min-h-[48px]"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Enviando solicitação...
              </>
            ) : editingRecord ? (
              'Salvar e reenviar solicitação'
            ) : user ? (
              'Enviar solicitação à ONG'
            ) : (
              'Entrar com Google e Enviar'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
