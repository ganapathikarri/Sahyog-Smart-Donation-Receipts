import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import './index.css';
import { PrintHost } from './components/actions';
import { Layout } from './components/Layout';
import { Toasts } from './components/toast';
import Dashboard from './pages/Dashboard';
import Donors from './pages/Donors';
import Login from './pages/Login';
import NewDonation from './pages/NewDonation';
import Receipts from './pages/Receipts';
import Settings from './pages/Settings';
import Studio from './pages/Studio';

for (const f of ['sans', 'sansb', 'serif', 'serifb', 'serifi', 'disp']) void document.fonts.load(`12px r-${f}`, 'A₹');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="donations/new" element={<NewDonation />} />
          <Route path="studio/:id?" element={<Studio />} />
          <Route path="receipts" element={<Receipts />} />
          <Route path="donors/:key?" element={<Donors />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
    <PrintHost />
    <Toasts />
  </StrictMode>,
);
