import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { InputPage } from '@/pages/InputPage';
import { ListPage } from '@/pages/ListPage';
import { MigrationPage } from '@/pages/MigrationPage';
import { BrokerManagementPage } from '@/pages/BrokerManagementPage';

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<InputPage />} />
          <Route path="/list" element={<ListPage />} />
          <Route path="/migrate" element={<MigrationPage />} />
          <Route path="/brokers" element={<BrokerManagementPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
