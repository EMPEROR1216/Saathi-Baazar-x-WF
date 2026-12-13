export type CommitmentType =
  | 'damage_adjustment'
  | 'free_scheme'
  | 'shortage_credit'
  | 'discount'
  | 'other';

export type CommitmentStatus = 'pending' | 'settled';

export type NavTab = 'home' | 'pending' | 'suppliers' | 'analytics';

export interface Supplier {
  id: string;
  name: string;
  contactName: string;
  phone?: string;
  category?: string;
  createdAt: string;
}

export interface Commitment {
  id: string;
  supplierId?: string;
  supplierName: string;
  salespersonName?: string;
  productOrIssue: string;
  quantity?: string;
  amountPromised?: number;
  commitmentText: string;
  expectedSettlement: string;
  type: CommitmentType;
  dateRecorded: string;
  status: CommitmentStatus;
  photoDataUrl?: string;
  sourceTranscript?: string;
  settledAt?: string;
  amountRecovered?: number;
  whatsappSentAt?: string;
}

export type MissingFieldKey =
  | 'supplierName'
  | 'productOrIssue'
  | 'commitmentText'
  | 'valueOrQuantity';

export interface CommitmentDraft {
  draftId: string;
  supplierId?: string;
  supplierName: string;
  salespersonName: string;
  productOrIssue: string;
  quantity: string;
  amountPromised: string;
  commitmentText: string;
  expectedSettlement: string;
  type: CommitmentType;
  photoDataUrl?: string;
  sourceTranscript: string;
  missingFields: MissingFieldKey[];
}

export interface DemoScenario {
  id: string;
  title: string;
  hindiTag: string;
  type: CommitmentType;
  transcript: string;
}
