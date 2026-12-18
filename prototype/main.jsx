import React from 'react';
import { createRoot } from 'react-dom/client';
import './workbench/theme/workbench.css';
import './parent-app/theme/css/index.css';
import './teacher-app/theme/css/index.css';
import './front-desk/theme/css/index.css';
import './admin-panel/theme/css/index.css';
import App from './App';

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
