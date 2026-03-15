import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AnnotationPage } from './pages/AnnotationPage';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AnnotationPage />} />
        <Route path="/annotate" element={<AnnotationPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
