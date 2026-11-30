import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

// StrictMode is intentionally not used: the 3D scene is created once and
// StrictMode's double-mount in dev would build it twice.
createRoot(document.getElementById('root')).render(<App />);
