import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import { AdminRoute, ProtectedRoute } from "./components/RouteGuards";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import { EventsPage } from "./pages/EventsPage";
import { MyBookingsPage } from "./pages/MyBookingsPage";
import { AdminEventsPage } from "./pages/admin/AdminEventsPage";
import { EventFormPage } from "./pages/admin/EventFormPage";
import "./App.css";

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/events" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/events" element={<EventsPage />} />
        <Route path="/bookings" element={<MyBookingsPage />} />
        <Route element={<AdminRoute />}>
          <Route
            path="/admin"
            element={<Navigate to="/admin/events" replace />}
          />
          <Route path="/admin/events" element={<AdminEventsPage />} />
          <Route path="/admin/events/new" element={<EventFormPage />} />
          <Route path="/admin/events/:id/edit" element={<EventFormPage />} />
        </Route>
      </Route>
      <Route
        path="*"
        element={
          <main className="not-found">
            <h1>Page not found</h1>
            <Link to="/events">Back to events</Link>
          </main>
        }
      />
    </Routes>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster position="top-center" toastOptions={{ duration: 3500 }} />
      </AuthProvider>
    </BrowserRouter>
  );
}
