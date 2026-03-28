import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './index.css';
import Home from './views/Home';
import Category from './views/Category';
import ProjectDetail from './views/ProjectDetail';
import Session from './views/Session';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/category/:category" element={<Category />} />
        <Route path="/project/:id" element={<ProjectDetail />} />
        <Route path="/session/:id" element={<Session />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
