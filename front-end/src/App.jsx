import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';

// Components
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Login from './pages/auth/Login';
import SetPassword from './pages/auth/SetPassword';
import PoliceDashboard from './pages/police/Dashboard';
import FIRList from './pages/police/FIRList';
import FIRForm from './pages/police/FIRForm';
import FIRDetail from './pages/police/FIRDetail';
import AccusedProfile from './pages/police/AccusedProfile';
import EvidenceLog from './pages/police/EvidenceLog';
import CourtCalendar from './pages/police/CourtCalendar';

import CourtDashboard from './pages/court/Dashboard';
import CaseList from './pages/court/CaseList';
import HearingScheduler from './pages/court/HearingScheduler';
import JudgementForm from './pages/court/JudgementForm';
import JudgementsList from './pages/court/JudgementsList';

import VictimDashboard from './pages/victim/Dashboard';
import CaseTracker from './pages/victim/CaseTracker';

import UserManagement from './pages/admin/UserManagement';
import Settings from './pages/common/Settings';

const App = () => {
  const { token, role } = useAuthStore();

  return (
    <div className="min-h-screen bg-background text-on-surface">
      {token && <Navbar />}
      <div className="flex">
        {token && <Sidebar />}
        <main className={`flex-1 ${token ? 'pt-16 md:ml-64' : ''}`}>
          <Routes>
            <Route path="/login" element={
              token ? <Navigate to={role === 'officer' ? '/police' : role === 'judge' ? '/court' : `/${role}`} replace /> : <Login />
            } />
            <Route path="/setup-password/:token" element={<SetPassword />} />

            {/* Police portal */}
            <Route path="/police" element={<ProtectedRoute role="officer" />}>
              <Route index element={<PoliceDashboard />} />
              <Route path="fir" element={<FIRList />} />
              <Route path="fir/new" element={<FIRForm />} />
              <Route path="fir/:id" element={<FIRDetail />} />
              <Route path="accused/:id" element={<AccusedProfile />} />
              <Route path="evidence" element={<EvidenceLog />} />
              <Route path="calendar" element={<CourtCalendar />} />
            </Route>

            {/* Court portal */}
            <Route path="/court" element={<ProtectedRoute role="judge" />}>
              <Route index element={<CourtDashboard />} />
              <Route path="cases" element={<CaseList />} />
              <Route path="cases/:id" element={<JudgementForm />} />
              <Route path="judgements" element={<JudgementsList />} />
              <Route path="hearings" element={<HearingScheduler />} />
              <Route path="judgement/:id" element={<JudgementForm />} />
            </Route>

            {/* Victim portal */}
            <Route path="/victim" element={<ProtectedRoute role="victim" />}>
              <Route index element={<VictimDashboard />} />
              <Route path="track" element={<CaseTracker />} />
            </Route>

            {/* Admin portal */}
            <Route path="/admin" element={<ProtectedRoute role="admin" />}>
              <Route index element={<Navigate to="/admin/users" replace />} />
              <Route path="users" element={<UserManagement />} />
            </Route>

            {/* Common Settings (All roles) */}
            <Route path="/settings" element={<ProtectedRoute />}>
              <Route index element={<Settings />} />
            </Route>

            {/* Default redirect */}
            <Route path="/" element={
              token ? <Navigate to={role === 'officer' ? '/police' : role === 'judge' ? '/court' : `/${role}`} replace /> : <Navigate to="/login" replace />
            } />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default App;
