import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store, useAppDispatch } from './store';
import { bootstrapAuth } from './store/authSlice';
import { AppLayout, PublicLayout } from './components/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/public/LandingPage';
import { AboutPage } from './pages/public/AboutPage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { VerifyPage } from './pages/public/VerifyPage';
import { DashboardPage } from './pages/app/DashboardPage';
import { ProfilePage } from './pages/app/ProfilePage';
import { WalletPage } from './pages/app/WalletPage';
import { PendingPage } from './pages/app/PendingPage';
import { ProductDetailPage } from './pages/app/ProductDetailPage';
import { IncomingTransfersPage } from './pages/app/IncomingTransfersPage';
import { ParticipantsPage } from './pages/admin/ParticipantsPage';
import { TransfersOverviewPage } from './pages/admin/TransfersOverviewPage';
import { TransactionsMonitorPage } from './pages/admin/TransactionsMonitorPage';
import { RegisterProductPage } from './pages/manufacturer/RegisterProductPage';
import { ProductsListPage } from './pages/manufacturer/ProductsListPage';

function Bootstrap() {
  const dispatch = useAppDispatch();
  useEffect(() => {
    void dispatch(bootstrapAuth());
  }, [dispatch]);
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/verify" element={<VerifyPage />} />
          <Route path="/verify/:id" element={<VerifyPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="wallet" element={<WalletPage />} />
            <Route path="pending" element={<PendingPage />} />
            <Route path="products/:id" element={<ProductDetailPage />} />

            <Route element={<ProtectedRoute roles={['ADMIN']} />}>
              <Route path="admin/participants" element={<ParticipantsPage />} />
              <Route path="admin/products" element={<ProductsListPage mode="all" />} />
              <Route path="admin/transfers" element={<TransfersOverviewPage />} />
              <Route path="admin/transactions" element={<TransactionsMonitorPage />} />
            </Route>

            <Route element={<ProtectedRoute roles={['MANUFACTURER']} requireActive />}>
              <Route path="manufacturer/register" element={<RegisterProductPage />} />
              <Route path="manufacturer/products" element={<ProductsListPage mode="mine" />} />
            </Route>

            <Route
              element={
                <ProtectedRoute roles={['DISTRIBUTOR', 'RETAILER', 'MANUFACTURER']} />
              }
            >
              <Route path="inventory" element={<ProductsListPage mode="inventory" />} />
              <Route path="incoming" element={<IncomingTransfersPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <Bootstrap />
    </Provider>
  );
}
