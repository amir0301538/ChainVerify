import { useEffect, useState } from 'react';
import { participantsApi } from '../../api/endpoints';
import { apiErrorMessage } from '../../api/client';
import {
  sendContractTx,
  getSignerAddress,
  txErrorMessage,
  assertCorrectNetwork,
} from '../../lib/wallet';
import { setLastTxHash, setTxPending } from '../../store/walletSlice';
import { useAppDispatch, useAppSelector } from '../../store';
import {
  Button,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  LoadingSpinner,
  PageHeader,
  ResponsiveDataView,
  StatusBadge,
  shorten,
} from '../../components/ui';
import { TransactionStatus } from '../../components/WalletConnectButton';
import type { ContractCallInfo, User } from '../../types';

function ParticipantActions({
  row,
  onDetails,
  onApprove,
  onReject,
  onPrepareOnChain,
}: {
  row: User;
  onDetails: () => void;
  onApprove: () => void;
  onReject: () => void;
  onPrepareOnChain: () => void | Promise<void>;
}) {
  return (
    <div className="flex flex-col gap-2 min-[400px]:flex-row min-[400px]:flex-wrap">
      <Button variant="ghost" type="button" className="w-full min-[400px]:w-auto" onClick={onDetails}>
        Details
      </Button>
      {row.accountStatus === 'PENDING_APPROVAL' ? (
        <>
          <Button type="button" className="w-full min-[400px]:w-auto" onClick={onApprove}>
            Approve
          </Button>
          <Button
            variant="ghost"
            type="button"
            className="w-full min-[400px]:w-auto"
            onClick={onReject}
          >
            Reject
          </Button>
        </>
      ) : null}
      {row.accountStatus === 'APPROVED_PENDING_CHAIN' ? (
        <Button
          type="button"
          variant="teal"
          className="w-full min-[400px]:w-auto"
          onClick={() => void onPrepareOnChain()}
        >
          Prepare on-chain auth
        </Button>
      ) : null}
    </div>
  );
}

export function ParticipantsPage() {
  const [rows, setRows] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [selected, setSelected] = useState<User | null>(null);
  const [nextStep, setNextStep] = useState<ContractCallInfo | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const dispatch = useAppDispatch();
  const wallet = useAppSelector((s) => s.wallet);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setRows(await participantsApi.list());
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function approve(user: User) {
    setMessage(null);
    try {
      const res = await participantsApi.approve(String(user._id || user.id));
      setSelected(res.user);
      setNextStep(res.nextStep);
      setMessage('Approved in database. Complete on-chain authorization next.');
      await load();
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }

  async function reject(user: User) {
    try {
      await participantsApi.reject(String(user._id || user.id), 'Rejected by admin');
      setRejectOpen(false);
      setSelected(null);
      await load();
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }

  async function authorizeOnChain() {
    if (!selected || !nextStep) return;
    setError(null);
    setMessage(null);
    try {
      await assertCorrectNetwork();
      const adminWallet = await getSignerAddress();
      dispatch(setTxPending(true));
      const { hash } = await sendContractTx(
        nextStep.contractAddress,
        'authorizeParticipant',
        [nextStep.args.participant, nextStep.args.role],
      );
      dispatch(setLastTxHash(hash));
      setMessage('On-chain tx confirmed. Verifying with backend…');
      await participantsApi.confirmOnChain(String(selected._id || selected.id), {
        txHash: hash,
        adminWallet,
      });
      setMessage('Backend verified authorization. Participant is ACTIVE.');
      setNextStep(null);
      await load();
    } catch (err) {
      setError(txErrorMessage(err) || apiErrorMessage(err));
    } finally {
      dispatch(setTxPending(false));
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Participant applications"
        subtitle="Approve only after wallet is linked; then authorize on-chain with your MetaMask"
      />
      {error ? <ErrorState message={error} /> : null}
      {message ? (
        <div className="cv-card mb-4 border-emerald-200 bg-emerald-50 p-3 text-emerald-800">
          {message}
        </div>
      ) : null}
      <TransactionStatus pending={wallet.txPending} hash={wallet.lastTxHash} />

      {!rows.length ? (
        <EmptyState title="No participants" message="No applications found." />
      ) : (
        <ResponsiveDataView
          desktop={
            <table className="min-w-[720px] w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Wallet</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={String(row._id)} className="border-b border-slate-100">
                    <td className="px-4 py-3">{row.name}</td>
                    <td className="px-4 py-3">{row.email}</td>
                    <td className="px-4 py-3">{row.requestedRole}</td>
                    <td className="px-4 py-3">{shorten(row.walletAddress, 5)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.accountStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <ParticipantActions
                        row={row}
                        onDetails={() => {
                          setSelected(row);
                          setNextStep(null);
                        }}
                        onApprove={() => void approve(row)}
                        onReject={() => {
                          setSelected(row);
                          setRejectOpen(true);
                        }}
                        onPrepareOnChain={async () => {
                          const res = await participantsApi.approve(
                            String(row._id || row.id),
                          );
                          setSelected(res.user);
                          setNextStep(res.nextStep);
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          }
          mobile={rows.map((row) => (
            <div key={String(row._id)} className="cv-card space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--cv-navy)]">{row.name}</p>
                  <p className="break-all text-sm text-slate-600">{row.email}</p>
                </div>
                <StatusBadge status={row.accountStatus} />
              </div>
              <p className="text-sm text-slate-600">
                {row.requestedRole} · {shorten(row.walletAddress, 5)}
              </p>
              <ParticipantActions
                row={row}
                onDetails={() => {
                  setSelected(row);
                  setNextStep(null);
                }}
                onApprove={() => void approve(row)}
                onReject={() => {
                  setSelected(row);
                  setRejectOpen(true);
                }}
                onPrepareOnChain={async () => {
                  const res = await participantsApi.approve(String(row._id || row.id));
                  setSelected(res.user);
                  setNextStep(res.nextStep);
                }}
              />
            </div>
          ))}
        />
      )}

      {selected ? (
        <div className="cv-card mt-6 p-4 sm:p-5">
          <h2 className="font-semibold">{selected.name}</h2>
          <p className="break-all text-sm text-slate-600">{selected.email}</p>
          <p className="mt-2 break-all text-sm">
            Wallet: <code className="cv-mono-clip">{selected.walletAddress || 'Not linked'}</code>
          </p>
          {nextStep ? (
            <div className="mt-4">
              <p className="text-sm text-slate-600">{nextStep.note}</p>
              <Button className="mt-3" type="button" onClick={() => void authorizeOnChain()}>
                Sign authorizeParticipant in MetaMask
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      <ConfirmationDialog
        open={rejectOpen}
        title="Reject participant?"
        message={`Reject ${selected?.email}?`}
        onCancel={() => setRejectOpen(false)}
        onConfirm={() => selected && void reject(selected)}
      />
    </div>
  );
}
