import { HashRouter, Route, Routes } from 'react-router-dom';
import SetupCheckPage from './pages/SetupCheckPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<SetupCheckPage />} />
        <Route path="*" element={<SetupCheckPage />} />
      </Routes>
    </HashRouter>
  );
}
