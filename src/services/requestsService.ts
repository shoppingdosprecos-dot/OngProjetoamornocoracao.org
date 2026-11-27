import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AidRequestDraft,
  AidRequestRecord,
  FIELD_LIMITS,
  getCategoryDefinition,
  RequestStatus,
} from '../types/aid';

const COLLECTION_NAME = 'requests';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (val && typeof val === 'object' && 'seconds' in val && typeof (val as { seconds: number }).seconds === 'number') {
    return (val as { seconds: number }).seconds * 1000;
  }
  return Date.now();
}

function mapDocToRequest(id: string, data: Record<string, unknown>): AidRequestRecord {
  return {
    id,
    protocolCode: String(data.protocolCode ?? ''),
    ownerId: String(data.ownerId ?? ''),
    requesterEmail: String(data.requesterEmail ?? ''),
    category: data.category as AidRequestRecord['category'],
    categoryGroup: data.categoryGroup as AidRequestRecord['categoryGroup'],
    status: (data.status as RequestStatus) ?? 'recebido',
    fullName: String(data.fullName ?? ''),
    fullAddress: typeof data.fullAddress === 'string' ? data.fullAddress : undefined,
    phone: typeof data.phone === 'string' ? data.phone : undefined,
    patientWeightKg: typeof data.patientWeightKg === 'number' ? data.patientWeightKg : undefined,
    rgFrontPhotoDataUrl: typeof data.rgFrontPhotoDataUrl === 'string' ? data.rgFrontPhotoDataUrl : undefined,
    amputationTime: typeof data.amputationTime === 'string' ? data.amputationTime : undefined,
    diaperSize: typeof data.diaperSize === 'string' ? (data.diaperSize as AidRequestRecord['diaperSize']) : undefined,
    prescriptionPhotoDataUrl:
      typeof data.prescriptionPhotoDataUrl === 'string' ? data.prescriptionPhotoDataUrl : undefined,
    notes: String(data.notes ?? ''),
    adminNote: String(data.adminNote ?? ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function generateRequestId(): string {
  const randomPart = Math.random().toString(36).slice(2, 10).toUpperCase();
  return `req_${Date.now()}_${randomPart}`;
}

function generateProtocolCode(): string {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `AMC-${year}-${suffix}`;
}

function buildSanitizedCategoryPayload(draft: AidRequestDraft) {
  const categoryDef = getCategoryDefinition(draft.category);
  const fullName = draft.fullName.trim().slice(0, FIELD_LIMITS.NAME_MAX);
  const fullAddress = draft.fullAddress.trim().slice(0, FIELD_LIMITS.ADDRESS_MAX);
  const phone = draft.phone.trim().slice(0, FIELD_LIMITS.PHONE_MAX);
  const notes = draft.notes.trim().slice(0, FIELD_LIMITS.NOTES_MAX);

  const base = {
    category: categoryDef.id,
    categoryGroup: categoryDef.group,
    fullName,
    notes,
  };

  if (categoryDef.group === 'mobilidade_hospitalar') {
    const parsedWeight = Number(draft.patientWeightKg.replace(',', '.'));
    return {
      ...base,
      fullAddress,
      phone,
      patientWeightKg: Math.round(parsedWeight * 10) / 10,
      rgFrontPhotoDataUrl: draft.rgFrontPhotoDataUrl,
    };
  }

  if (categoryDef.group === 'protese_sob_medida') {
    return {
      ...base,
      phone,
      amputationTime: draft.amputationTime.trim().slice(0, FIELD_LIMITS.AMPUTATION_MAX),
    };
  }

  if (categoryDef.group === 'fraldas_geriatricas') {
    return {
      ...base,
      fullAddress,
      phone,
      diaperSize: draft.diaperSize,
    };
  }

  // medicacoes
  return {
    ...base,
    fullAddress,
    ...(phone ? { phone } : {}),
    prescriptionPhotoDataUrl: draft.prescriptionPhotoDataUrl,
  };
}

export async function createAidRequest(user: User, draft: AidRequestDraft): Promise<AidRequestRecord> {
  const requestId = generateRequestId();
  const protocolCode = generateProtocolCode();
  const path = `${COLLECTION_NAME}/${requestId}`;
  const categoryPayload = buildSanitizedCategoryPayload(draft);

  const documentData = {
    id: requestId,
    protocolCode,
    ownerId: user.uid,
    requesterEmail: user.email ?? '',
    status: 'recebido' as RequestStatus,
    adminNote: '',
    ...categoryPayload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, COLLECTION_NAME, requestId), documentData);
    return {
      id: requestId,
      protocolCode,
      ownerId: user.uid,
      requesterEmail: user.email ?? '',
      category: categoryPayload.category,
      categoryGroup: categoryPayload.categoryGroup,
      status: 'recebido',
      fullName: categoryPayload.fullName,
      fullAddress: 'fullAddress' in categoryPayload ? categoryPayload.fullAddress : undefined,
      phone: 'phone' in categoryPayload ? categoryPayload.phone : undefined,
      patientWeightKg: 'patientWeightKg' in categoryPayload ? categoryPayload.patientWeightKg : undefined,
      rgFrontPhotoDataUrl:
        'rgFrontPhotoDataUrl' in categoryPayload ? categoryPayload.rgFrontPhotoDataUrl : undefined,
      amputationTime: 'amputationTime' in categoryPayload ? categoryPayload.amputationTime : undefined,
      diaperSize: 'diaperSize' in categoryPayload ? (categoryPayload.diaperSize as AidRequestRecord['diaperSize']) : undefined,
      prescriptionPhotoDataUrl:
        'prescriptionPhotoDataUrl' in categoryPayload ? categoryPayload.prescriptionPhotoDataUrl : undefined,
      notes: categoryPayload.notes,
      adminNote: '',
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAidRequestByOwner(
  requestId: string,
  draft: AidRequestDraft
): Promise<void> {
  const path = `${COLLECTION_NAME}/${requestId}`;
  const categoryPayload = buildSanitizedCategoryPayload(draft);
  const { category: _c, categoryGroup: _g, ...mutableFields } = categoryPayload;

  try {
    await updateDoc(doc(db, COLLECTION_NAME, requestId), {
      ...mutableFields,
      status: 'recebido',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAidRequestStatusByAdmin(
  requestId: string,
  status: RequestStatus,
  adminNote: string
): Promise<void> {
  const path = `${COLLECTION_NAME}/${requestId}`;
  try {
    await updateDoc(doc(db, COLLECTION_NAME, requestId), {
      status,
      adminNote: adminNote.trim().slice(0, FIELD_LIMITS.ADMIN_NOTE_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAidRequest(requestId: string): Promise<void> {
  const path = `${COLLECTION_NAME}/${requestId}`;
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeUserRequests(
  uid: string,
  onData: (items: AidRequestRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = COLLECTION_NAME;
  const q = query(collection(db, COLLECTION_NAME), where('ownerId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const records = snapshot.docs
        .map((docSnap) => mapDocToRequest(docSnap.id, docSnap.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeAllRequests(
  onData: (items: AidRequestRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = COLLECTION_NAME;
  const q = query(collection(db, COLLECTION_NAME));

  return onSnapshot(
    q,
    (snapshot) => {
      const records = snapshot.docs
        .map((docSnap) => mapDocToRequest(docSnap.id, docSnap.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}
