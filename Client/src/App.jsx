import { useEffect, useState } from 'react';
import { currentUser } from './api';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Chat from './pages/Chat';
import Admin from './pages/Admin';
import Landing from './pages/Landing';
import { LanguageProvider } from './context/LanguageContext';
import AnimatedBackground from './components/AnimatedBackground';

const PrivateRoute = ({ component: Page, adminOnly = false }) => {
  const [profile, setProfile] = useState(undefined);
  useEffect(() => {
    let active = true;
    currentUser().then(user => { if (active) setProfile(user); })
      .catch(() => { if (active) setProfile(null); });
    return () => { active = false; };
  }, []);
  if (profile === undefined) return null;
  if (!profile) return <Navigate to="/login" replace />;
  if (adminOnly && !profile.isAdmin) return <Navigate to="/chat" replace />;
  return <Page user={profile} />;
};

function App() {
  return (
    <LanguageProvider>
      <AnimatedBackground />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/chat"
            element={
              <PrivateRoute component={Chat} />
            }
          />
          <Route
            path="/admin"
            element={
              <PrivateRoute adminOnly component={Admin} />
            }
          />
        </Routes>
      </BrowserRouter>
    </LanguageProvider>
  );
}

export default App;
