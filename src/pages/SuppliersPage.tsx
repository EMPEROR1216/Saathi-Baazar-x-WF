import { ChevronDown, ChevronUp, Phone, Plus, RotateCcw, User } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { StatusBadge } from '../components/Badge';
import { TranslationStrings } from '../i18n/translations';
import { Commitment, Supplier } from '../types';
import { formatINR, formatShortDate } from '../utils/format';

interface SuppliersPageProps {
  t: TranslationStrings;
  suppliers: Supplier[];
  commitments: Commitment[];
  onAddSupplier: (input: {
    name: string;
    contactName: string;
    phone?: string;
    category?: string;
  }) => void;
  onUpdatePhone: (supplierId: string, phone: string) => void;
  onSettle: (commitment: Commitment) => void;
  onRemind: (commitment: Commitment) => void;
  onResetDemo: () => void;
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
}

export function SuppliersPage({
  t,
  suppliers,
  commitments,
  onAddSupplier,
  onUpdatePhone,
  onSettle,
  onRemind,
  onResetDemo,
}: SuppliersPageProps) {
  const [expandedId, setExpandedId] = useState<string | null>(suppliers[0]?.id ?? null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingPhoneId, setEditingPhoneId] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState('');

  const [name, setName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('');

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddSupplier({ name, contactName, phone, category });
    setName('');
    setContactName('');
    setPhone('');
    setCategory('');
    setShowAddForm(false);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-7 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-headline text-2xl font-bold text-on-paper">{t.suppliersTitle}</h1>
          <p className="text-xs text-on-paper-muted mt-0.5">{t.suppliersSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full bg-on-paper hover:opacity-90 px-4 py-2 text-xs font-semibold text-paper transition"
        >
          <Plus className="h-3.5 w-3.5" />
          {t.addSupplier}
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="rounded-2xl bg-paper-elevated border border-paper-border p-4 space-y-3 animate-apple-sheet"
        >
          <h2 className="text-sm font-bold text-on-paper">{t.addSupplier}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-paper-muted mb-1">
                Distributor / Shop Name *
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Verma Agencies"
                className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-sm text-on-paper focus:border-on-paper focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-paper-muted mb-1">
                Salesperson / Contact
              </label>
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="e.g. Mahesh"
                className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-sm text-on-paper focus:border-on-paper focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-paper-muted mb-1">
                WhatsApp Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-sm text-on-paper focus:border-on-paper focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-paper-muted mb-1">
                Category
              </label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Snacks & Dairy"
                className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-sm text-on-paper focus:border-on-paper focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-xl border border-paper-border bg-paper px-4 py-2 text-xs font-semibold text-on-paper-muted"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-confirm px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
            >
              Save
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {suppliers.map((supplier, idx) => {
          const history = commitments.filter(
            (c) =>
              c.supplierId === supplier.id ||
              c.supplierName.toLowerCase() === supplier.name.toLowerCase()
          );
          const pending = history.filter((c) => c.status === 'pending');
          const settled = history.filter((c) => c.status === 'settled');
          const pendingSum = pending.reduce((sum, c) => sum + (c.amountPromised ?? 0), 0);
          const recoveredSum = settled.reduce((sum, c) => sum + (c.amountRecovered ?? 0), 0);
          const isExpanded = expandedId === supplier.id;

          return (
            <section
              key={supplier.id}
              className="apple-card rounded-2xl bg-paper-elevated border border-paper-border overflow-hidden animate-apple-enter"
              style={{ animationDelay: `${idx * 50}ms` }}
            >
              <button
                type="button"
                onClick={() => setExpandedId(isExpanded ? null : supplier.id)}
                className="w-full text-left p-4 flex items-center justify-between gap-3 hover:bg-paper/30 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`h-10 w-10 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      idx % 2 === 0
                        ? 'bg-paper-accent text-on-paper-accent'
                        : 'bg-on-paper text-paper'
                    }`}
                  >
                    {getInitials(supplier.name)}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-headline text-base font-bold text-on-paper truncate">
                      {supplier.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-on-paper-muted mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5" />
                        {supplier.contactName || 'Sales representative'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5" />
                        {supplier.phone ? supplier.phone : 'No WhatsApp saved'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-right">
                    <p className="font-headline text-sm font-bold text-on-paper tabular-nums">
                      {pendingSum > 0 ? formatINR(pendingSum) : `${pending.length} open`}
                    </p>
                    <p className="text-[11px] font-semibold text-emerald-confirm tabular-nums">
                      {formatINR(recoveredSum)} {t.metricRecovered.toLowerCase()}
                    </p>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-on-paper-muted" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-on-paper-muted" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-paper-border p-4 space-y-3 bg-paper/70">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-paper rounded-xl border border-paper-border px-3.5 py-2.5">
                    {editingPhoneId === supplier.id ? (
                      <div className="flex w-full gap-2">
                        <input
                          type="tel"
                          value={phoneDraft}
                          onChange={(e) => setPhoneDraft(e.target.value)}
                          placeholder="10-digit WhatsApp number"
                          className="flex-1 rounded-lg border border-paper-border bg-paper px-3 py-1.5 text-xs focus:border-on-paper focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onUpdatePhone(supplier.id, phoneDraft);
                            setEditingPhoneId(null);
                          }}
                          className="rounded-lg bg-emerald-confirm px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPhoneId(null)}
                          className="rounded-lg border border-paper-border px-3 py-1.5 text-xs font-semibold text-on-paper-muted"
                        >
                          {t.cancel}
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="text-xs text-on-paper-muted">
                          WhatsApp:{' '}
                          <strong className="text-on-paper">
                            {supplier.phone || 'Not added yet'}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPhoneId(supplier.id);
                            setPhoneDraft(supplier.phone || '');
                          }}
                          className="text-xs font-semibold text-paper-accent hover:underline"
                        >
                          {supplier.phone ? 'Edit Number' : '+ Add Number'}
                        </button>
                      </>
                    )}
                  </div>

                  {history.length === 0 ? (
                    <p className="text-xs text-on-paper-muted text-center py-2">
                      No promises recorded with {supplier.name} yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {history.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl bg-paper border border-paper-border p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <StatusBadge status={item.status} />
                              <p className="text-sm font-semibold text-on-paper mt-1">
                                {item.productOrIssue}
                              </p>
                              <p className="text-xs text-on-paper-muted">{item.commitmentText}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-headline text-sm font-bold text-on-paper tabular-nums">
                                {item.status === 'settled'
                                  ? formatINR(item.amountRecovered ?? 0)
                                  : item.amountPromised !== undefined
                                    ? formatINR(item.amountPromised)
                                    : item.quantity || 'Scheme'}
                              </p>
                              <p className="text-[11px] text-on-paper-muted">
                                {formatShortDate(item.dateRecorded)}
                              </p>
                            </div>
                          </div>

                          {item.status === 'pending' && (
                            <div className="flex gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => onRemind(item)}
                                className="flex-1 rounded-lg bg-whatsapp-green py-2 text-xs font-semibold text-white hover:opacity-95"
                              >
                                {t.remindWhatsapp}
                              </button>
                              <button
                                type="button"
                                onClick={() => onSettle(item)}
                                className="flex-1 rounded-lg bg-trust-blue py-2 text-xs font-semibold text-white hover:opacity-95"
                              >
                                {t.markAdjusted}
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div className="pt-2 flex justify-center">
        <button
          type="button"
          onClick={onResetDemo}
          className="inline-flex items-center gap-1.5 rounded-full border border-paper-border bg-paper-elevated px-4 py-2 text-xs font-semibold text-on-paper-muted hover:text-on-paper hover:border-on-paper transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {t.resetDemo}
        </button>
      </div>
    </div>
  );
}
