import Navbar from "./components/Navbar";

import HomePage from "./pages/HomePage";
import SignUpPage from "./pages/SignUpPage";
import LoginPage from "./pages/LoginPage";
import SettingsPage from "./pages/SettingsPage";
import ProfilePage from "./pages/ProfilePage";

import VerificationPage from "./pages/VerificationPage";

import { Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "./store/useAuthStore";
import { useThemeStore } from "./store/useThemeStore";
import { useEffect } from "react";

import { Loader } from "lucide-react";
import { Toaster } from "react-hot-toast";

const App = () => {
  const { authUser, checkAuth, isCheckingAuth, onlineUsers } = useAuthStore();
  const { theme } = useThemeStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  if (isCheckingAuth && !authUser)
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader className="size-10 animate-spin" />
      </div>
    );

  return (
    <div data-theme={theme}>
      <Navbar />

      <Routes>
        <Route path="/" element={authUser ? (authUser.emailVerified ? <HomePage /> : <Navigate to="/verify" />) : <Navigate to="/login" />} />
        <Route path="/signup" element={!authUser ? <SignUpPage /> : (authUser.emailVerified ? <Navigate to="/" /> : <Navigate to="/verify" />)} />
        <Route path="/login" element={!authUser ? <LoginPage /> : (authUser.emailVerified ? <Navigate to="/" /> : <Navigate to="/verify" />)} />
        <Route path="/verify" element={authUser && !authUser.emailVerified ? <VerificationPage /> : <Navigate to="/" />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/profile" element={authUser && authUser.emailVerified ? <ProfilePage /> : <Navigate to="/login" />} />
      </Routes>

      <Toaster />
    </div>
  );
};
export default App;