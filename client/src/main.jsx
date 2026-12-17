import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AppAuthProvider } from './context/AuthContext';
import { CoursesProvider } from './context/CoursesContext';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AppAuthProvider>
        <CoursesProvider>
          <App />
        </CoursesProvider>
      </AppAuthProvider>
    </BrowserRouter>
  </StrictMode>
);
