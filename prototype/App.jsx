import { HashRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PrototypeProvider, usePrototype } from '@workbench/context/PrototypeContext';
import { ProtoStoreProvider } from '@shared/mocks/ProtoStoreContext';
import AccessGate from '@workbench/AccessGate';
import Launcher from '@workbench/Launcher';
import PageLayout from '@workbench/PageLayout';
import SignOff from '@workbench/SignOff';

function Guard({ children }) { return usePrototype().authed ? children : <Navigate to="/login" replace />; }

// Hosted preview (single-file build) keeps routes in memory; the server build uses hash routes for shareable links.
const Router = import.meta.env.VITE_SINGLE ? (p) => <MemoryRouter initialEntries={['/login']} {...p} /> : HashRouter;

// Gate → Launcher → Workbench (/<domain-id>/<screen-path>). Hash routing so the build works under any path.
export default function App() {
  return (
    <PrototypeProvider>
      <ProtoStoreProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<AccessGate />} />
            <Route path="/" element={<Guard><Launcher /></Guard>} />
            <Route path="/signoff" element={<Guard><SignOff /></Guard>} />
            <Route path="/:domainId/*" element={<Guard><PageLayout /></Guard>} />
          </Routes>
        </Router>
      </ProtoStoreProvider>
    </PrototypeProvider>
  );
}
