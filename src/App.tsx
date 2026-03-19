import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import IntersectObserver from '@/components/common/IntersectObserver';
import { Toaster } from '@/components/ui/sonner';
import { PhoneFrame } from '@/components/layouts/PhoneFrame';
import { BottomNav } from '@/components/layouts/BottomNav';

import routes from './routes';

const App: React.FC = () => {
  return (
    <Router>
      <IntersectObserver />
      <PhoneFrame>
        <div className="flex flex-col h-full">
          <div className="flex-1 overflow-hidden">
            <Routes>
              {routes.map((route, index) => (
                <Route
                  key={index}
                  path={route.path}
                  element={route.element}
                />
              ))}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
          <BottomNav />
        </div>
      </PhoneFrame>
      <Toaster />
    </Router>
  );
};

export default App;
