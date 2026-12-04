import { Routes, Route } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import Dashboard from './pages/Dashboard';
import LotMap from './pages/LotMap';
import Properties from './pages/Properties';
import History from './pages/History';

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/map" element={<LotMap />} />
        <Route path="/properties" element={<Properties />} />
        <Route path="/history" element={<History />} />
      </Route>
    </Routes>
  );
}