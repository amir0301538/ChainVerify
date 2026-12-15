import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { productsApi } from '../../api/endpoints';
import { apiErrorMessage } from '../../api/client';
import { sendContractTx, txErrorMessage } from '../../lib/wallet';
import { setLastTxHash, setTxPending } from '../../store/walletSlice';
import { useAppDispatch, useAppSelector } from '../../store';
import {
  Button,
  ErrorState,
  FormField,
  PageHeader,
  StatusBadge,
} from '../../components/ui';
import { TransactionStatus } from '../../components/WalletConnectButton';
import type { Product } from '../../types';

const schema = z.object({
  productName: z.string().min(2),
  manufacturer: z.string().min(2),
  batchNumber: z.string().min(1),
  manufacturingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}/),
  productDescription: z.string().min(2),
});

type Form = z.infer<typeof schema>;

export function RegisterProductPage() {
  const form = useForm<Form>({ resolver: zodResolver(schema) });
  const [error, setError] = useState<string | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const dispatch = useAppDispatch();
  const wallet = useAppSelector((s) => s.wallet);
  const navigate = useNavigate();

  async function onSubmit(values: Form) {
    setError(null);
    setStatusMsg(null);
    try {
      const created = await productsApi.create(values);
      setProduct(created.product);
      setStatusMsg('Pending product created. Confirm registerProduct in MetaMask…');
      dispatch(setTxPending(true));
      const { hash } = await sendContractTx(
        created.blockchain.contractAddress,
        'registerProduct',
        [created.blockchain.args.productId, created.blockchain.args.metadataHash],
      );
      dispatch(setLastTxHash(hash));
      setStatusMsg('Tx mined. Verifying with backend…');
      const confirmed = await productsApi.confirmRegistration(
        created.product.publicProductId,
        hash,
      );
      setProduct(confirmed.product);
      setStatusMsg('Backend verified registration. Product is REGISTERED.');
    } catch (err) {
      setError(txErrorMessage(err) || apiErrorMessage(err));
    } finally {
      dispatch(setTxPending(false));
    }
  }

  return (
    <div>
      <PageHeader
        title="Register product"
        subtitle="Backend computes SHA-256 metadata hash; MetaMask submits registerProduct"
      />
      <form
        className="cv-card grid max-w-2xl gap-4 p-4 sm:p-6"
        onSubmit={form.handleSubmit((v) => void onSubmit(v))}
      >
        <FormField label="Product name" error={form.formState.errors.productName?.message}>
          <input className="cv-input" {...form.register('productName')} />
        </FormField>
        <FormField label="Manufacturer" error={form.formState.errors.manufacturer?.message}>
          <input className="cv-input" {...form.register('manufacturer')} />
        </FormField>
        <FormField label="Batch number" error={form.formState.errors.batchNumber?.message}>
          <input className="cv-input" {...form.register('batchNumber')} />
        </FormField>
        <FormField
          label="Manufacturing date (YYYY-MM-DD)"
          error={form.formState.errors.manufacturingDate?.message}
        >
          <input className="cv-input" type="date" {...form.register('manufacturingDate')} />
        </FormField>
        <FormField
          label="Description"
          error={form.formState.errors.productDescription?.message}
        >
          <textarea className="cv-input" rows={4} {...form.register('productDescription')} />
        </FormField>
        {error ? <ErrorState message={error} /> : null}
        {statusMsg ? (
          <div className="rounded-md bg-sky-50 p-3 text-sm text-sky-900">{statusMsg}</div>
        ) : null}
        <TransactionStatus pending={wallet.txPending} hash={wallet.lastTxHash} />
        <Button type="submit" className="w-full sm:w-auto" disabled={wallet.txPending}>
          Create & register on-chain
        </Button>
      </form>

      {product ? (
        <div className="cv-card mt-6 max-w-2xl space-y-2 p-4 text-sm sm:p-5">
          <div className="flex items-center gap-2">
            <strong>{product.publicProductId}</strong>
            <StatusBadge status={product.registrationStatus} />
          </div>
          <p>
            Metadata hash: <code className="break-all">{product.metadataHash}</code>
          </p>
          <p>
            Registration tx: <code className="break-all">{product.registrationTxHash || '—'}</code>
          </p>
          <Button
            variant="ghost"
            type="button"
            onClick={() => navigate(`/app/products/${product.publicProductId}`)}
          >
            Open product details
          </Button>
        </div>
      ) : null}
    </div>
  );
}
