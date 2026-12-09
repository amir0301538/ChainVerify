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
  StatusBadge,
  shorten,
} from '../../components/ui';
import { TransactionStatus } from '../../components/WalletConnectButton';
import type { ContractCallInfo, User } from '../../types';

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
        <div className="cv-card overflow-x-auto">
          <table className="min-w-full text-left text-sm">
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
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="ghost"
                        type="button"
                        onClick={() => {
                          setSelected(row);
                          setNextStep(null);
                        }}
                      >
                        Details
                      </Button>
                      {row.accountStatus === 'PENDING_APPROVAL' ? (
                        <>
                          <Button type="button" onClick={() => void approve(row)}>
                            Approve
                          </Button>
                          <Button
                            variant="ghost"
                            type="button"
                            onClick={() => {
                              setSelected(row);
                              setRejectOpen(true);
                            }}
                          >
                            Reject
                          </Button>
                        </>
                      ) : null}
                      {row.accountStatus === 'APPROVED_PENDING_CHAIN' ? (
                        <Button
                          type="button"
                          variant="teal"
                          onClick={async () => {
                            const res = await participantsApi.approve(
                              String(row._id || row.id),
                            );
                            setSelected(res.user);
                            setNextStep(res.nextStep);
                          }}
                        >
                          Prepare on-chain auth
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected ? (
        <div className="cv-card mt-6 p-5">
          <h2 className="font-semibold">{selected.name}</h2>
          <p className="text-sm text-slate-600">{selected.email}</p>
          <p className="mt-2 text-sm">
            Wallet: <code>{selected.walletAddress || 'Not linked'}</code>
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
