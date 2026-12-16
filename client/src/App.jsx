import { Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import IncidentList from './pages/IncidentList';
import NewIncident from './pages/NewIncident';
import IncidentDetail from './pages/IncidentDetail';

function NotFoundPage() {
  return (
    <section className="panel">
      <h1>Page not found</h1>
      <p>That address is not part of IncidentDesk.</p>
      <Link to="/">Back to dashboard</Link>
    </section>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/incidents" element={<IncidentList />} />
        <Route path="/incidents/new" element={<NewIncident />} />
        <Route path="/incidents/:id" element={<IncidentDetail />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
