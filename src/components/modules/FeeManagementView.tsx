import React, { useEffect, useState } from 'react';
import { CreditCard, Download, Edit3, Lock, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { deleteFeeRecord, getFeeRecords, saveFeeRecord } from '../../services/dataService';
import { exportFeeRecordsPdf } from '../../services/pdfExport';
import { FeeRecord } from '../../types';
import { DUBAI_TZ, formatShortDate, todayDateInTz } from '../../utils/time';
import { ConfirmModal, EmptyState, PageHeader, StatusBadge } from '../common/UI';

export const FeeManagementView: React.FC = () => {
  const { role, refreshAll, showToast, dataRevision } = useApp();
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [editId, setEditId] = useState<string | undefined>();
  const [monthLabel, setMonthLabel] = useState('');
  const [dueDate, setDueDate] = useState(todayDateInTz(DUBAI_TZ));
  const [amountDue, setAmountDue] = useState('7000');
  const [amountPaid, setAmountPaid] = useState('0');
  const [paymentDate, setPaymentDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [transactionRef, setTransactionRef] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [remarks, setRemarks] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<FeeRecord | null>(null);

  useEffect(() => {
    if (!role) return;
    getFeeRecords(role)
      .then((rows) => {
        setFees(rows);
        setError(null);
      })
      .catch((err) => setError((err as Error).message));
  }, [role, dataRevision]);

  if (error || role !== 'teacher') {
    return (
      <EmptyState
        icon={<Lock size={36} color="var(--rose)" />}
        title="Access Restricted: Teacher-Only Section"
        description={error || 'Private tuition fee records are strictly blocked for student accounts.'}
      />
    );
  }

  const totalDue = fees.reduce((s, f) => s + f.amountDue, 0);
  const totalPaid = fees.reduce((s, f) => s + f.amountPaid, 0);
  const outstanding = Math.max(0, totalDue - totalPaid);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!monthLabel.trim()) return;
    try {
      await saveFeeRecord(role, {
        id: editId,
        monthLabel,
        dueDate,
        amountDue: Number(amountDue),
        amountPaid: Number(amountPaid),
        paymentDate: paymentDate || null,
        paymentMethod,
        transactionRef,
        remarks,
        currency,
      });
      setEditId(undefined);
      setMonthLabel('');
      setAmountDue('7000');
      setAmountPaid('0');
      setPaymentDate('');
      setTransactionRef('');
      setRemarks('');
      setShowForm(false);
      await refreshAll();
      showToast('Fee record saved.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Private Fee Management (Teacher Only)"
        subtitle="Confidential tuition billing ledger. Never visible or accessible from the student account."
        actions={
          <>
            <button className="btn btn-outline" onClick={() => exportFeeRecordsPdf(fees)}>
              <Download size={15} /> Download PDF Statement
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditId(undefined);
                setMonthLabel('');
                setAmountDue('7000');
                setAmountPaid('0');
                setShowForm((v) => !v);
              }}
            >
              <Plus size={16} /> Add Monthly Fee Record
            </button>
          </>
        }
      />

      <div className="grid-3" style={{ marginBottom: '1.25rem' }}>
        <div className="stat-card">
          <span className="stat-label">Total Billed</span>
          <span className="stat-value">INR {totalDue.toLocaleString()}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Received</span>
          <span className="stat-value" style={{ color: 'var(--emerald)' }}>INR {totalPaid.toLocaleString()}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Outstanding Balance</span>
          <span className="stat-value" style={{ color: outstanding > 0 ? 'var(--rose)' : 'var(--emerald)' }}>
            INR {outstanding.toLocaleString()}
          </span>
        </div>
      </div>

      {showForm && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleSave}>
          <h3 style={{ marginTop: 0 }}>{editId ? 'Update Fee Record' : 'New Monthly Fee Entry'}</h3>
          <div className="grid-4">
            <div className="form-group">
              <label className="form-label">Month / Billing Label *</label>
              <input className="input" required value={monthLabel} onChange={(e) => setMonthLabel(e.target.value)} placeholder="e.g., January 2027 Tuition" />
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Currency</label>
              <select className="select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="INR">INR</option>
                <option value="AED">AED</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Monthly Fee Amount</label>
              <input type="number" className="input" min={0} value={amountDue} onChange={(e) => setAmountDue(e.target.value)} required />
            </div>
          </div>

          <div className="grid-4">
            <div className="form-group">
              <label className="form-label">Amount Paid</label>
              <input type="number" className="input" min={0} value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Payment Date</label>
              <input type="date" className="input" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Payment Method</label>
              <input className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} placeholder="UPI / Bank Transfer" />
            </div>
            <div className="form-group">
              <label className="form-label">Transaction Reference</label>
              <input className="input" value={transactionRef} onChange={(e) => setTransactionRef(e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Additional Remarks</label>
            <input className="input" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Fee Record</button>
          </div>
        </form>
      )}

      {fees.length === 0 ? (
        <EmptyState icon={<CreditCard size={36} />} title="No fee records yet" description="Add monthly tuition invoices and payment receipts here." />
      ) : (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Due Date</th>
                <th>Fee Due</th>
                <th>Paid</th>
                <th>Outstanding</th>
                <th>Status</th>
                <th>Payment Details</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {fees.map((f) => {
                const bal = Math.max(0, f.amountDue - f.amountPaid);
                return (
                  <tr key={f.id}>
                    <td style={{ fontWeight: 700 }}>{f.monthLabel}</td>
                    <td>{formatShortDate(f.dueDate)}</td>
                    <td>{f.currency} {f.amountDue.toLocaleString()}</td>
                    <td style={{ color: 'var(--emerald)', fontWeight: 600 }}>{f.currency} {f.amountPaid.toLocaleString()}</td>
                    <td style={{ color: bal > 0 ? 'var(--rose)' : 'var(--text-muted)', fontWeight: 600 }}>
                      {f.currency} {bal.toLocaleString()}
                    </td>
                    <td><StatusBadge status={f.status} /></td>
                    <td style={{ fontSize: '0.82rem' }}>
                      <div>{f.paymentMethod || '—'} {f.transactionRef ? `(${f.transactionRef})` : ''}</div>
                      {f.paymentDate && <div>Paid: {formatShortDate(f.paymentDate)}</div>}
                      {f.remarks && <div style={{ color: 'var(--text-muted)' }}>{f.remarks}</div>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.3rem' }}>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            setEditId(f.id);
                            setMonthLabel(f.monthLabel);
                            setDueDate(f.dueDate);
                            setAmountDue(String(f.amountDue));
                            setAmountPaid(String(f.amountPaid));
                            setPaymentDate(f.paymentDate ?? '');
                            setPaymentMethod(f.paymentMethod);
                            setTransactionRef(f.transactionRef);
                            setCurrency(f.currency);
                            setRemarks(f.remarks);
                            setShowForm(true);
                          }}
                        >
                          <Edit3 size={13} />
                        </button>
                        <button className="btn btn-ghost btn-sm" style={{ color: 'var(--rose)' }} onClick={() => setDeleteTarget(f)}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Fee Record"
        message={`Delete "${deleteTarget?.monthLabel}"?`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteFeeRecord(role, deleteTarget.id);
            setDeleteTarget(null);
            await refreshAll();
            showToast('Fee record deleted.', 'success');
          }
        }}
      />
    </div>
  );
};
