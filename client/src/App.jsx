import { Routes, Route } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import LotMap from './pages/LotMap';
import Properties from './pages/Properties';
import History from './pages/History';

export default function App() {
  return (
    <Routes>
      {/* Public entry points */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      {/* Admin shell: everything below is protected */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/map" element={<LotMap />} />
        <Route path="/properties" element={<Properties />} />
        <Route path="/history" element={<History />} />
      </Route>
    </Routes>
  );
}