import { Provider } from 'react-redux';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import ErrorBoundary from '@shared/ui/ErrorBoundary';
import { store } from './store';
import AdminPanel from './routes';

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter basename="/admin">
        <ErrorBoundary>
          <Routes>
            <Route path="/*" element={<AdminPanel />} />
          </Routes>
        </ErrorBoundary>
      </BrowserRouter>
    </Provider>
  );
}
