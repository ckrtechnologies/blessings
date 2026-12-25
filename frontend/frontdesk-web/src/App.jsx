import { Provider } from 'react-redux';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProtoStoreProvider } from '@shared/mocks/ProtoStoreContext';
import { store } from './store';
import FrontDeskPanel from './routes';
import PublicIntakePage from './features/enquiries/screens/PublicIntakePage';

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter basename="/frontdesk">
        <ProtoStoreProvider>
          <Routes>
            <Route path="/q/:token" element={<PublicIntakePage />} />
            <Route path="/*" element={<FrontDeskPanel />} />
          </Routes>
        </ProtoStoreProvider>
      </BrowserRouter>
    </Provider>
  );
}
