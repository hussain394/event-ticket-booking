import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, Ticket, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className="site-header">
      <Link to="/events" className="brand">
        <span className="brand-icon">
          <Ticket size={19} />
        </span>
        Tixly
      </Link>
      <button
        className="mobile-menu"
        type="button"
        aria-label={open ? "Close navigation" : "Open navigation"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav
        className={open ? "site-nav is-open" : "site-nav"}
        aria-label="Main navigation"
      >
        <NavLink to="/events" onClick={close}>
          Events
        </NavLink>
        <NavLink to="/bookings" onClick={close}>
          My Bookings
        </NavLink>
        {isAdmin && (
          <NavLink to="/admin/events" onClick={close}>
            Admin
          </NavLink>
        )}
        <span className="nav-user">{user?.name}</span>
        <button
          type="button"
          className="nav-logout"
          onClick={() => {
            close();
            logout();
          }}
        >
          Log out
        </button>
      </nav>
    </header>
  );
}
