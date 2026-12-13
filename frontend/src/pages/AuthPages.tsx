import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Eye, EyeOff, Ticket } from "lucide-react";
import { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});
const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters"),
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
type LoginFields = z.infer<typeof loginSchema>;
type RegisterFields = z.infer<typeof registerSchema>;

function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <main className="auth-layout">
      <section className="auth-intro">
        <Link to="/login" className="brand">
          <span className="brand-icon">
            <Ticket size={20} />
          </span>{" "}
          Tixly
        </Link>
        <div>
          <span className="eyebrow">LIVE EXPERIENCES, MADE EASY</span>
          <h1>
            Make room for
            <br />
            <em>something memorable.</em>
          </h1>
          <p>Find your next favorite night out, all in one place.</p>
        </div>
        <small>© 2026 Tixly Events</small>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <span className="eyebrow">YOUR NEXT STORY STARTS HERE</span>
          <h2>{title}</h2>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
          <div className="auth-footer">{footer}</div>
        </div>
      </section>
    </main>
  );
}
export function LoginPage() {
  const { login, token } = useAuth();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFields>({ resolver: zodResolver(loginSchema) });
  if (token) return <Navigate to="/events" replace />;
  const submit = async (data: LoginFields) => {
    try {
      await login(data.email, data.password);
      navigate("/events", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to pick up where the fun begins."
      footer={
        <>
          New to Tixly? <Link to="/register">Create an account</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} noValidate>
        <label>
          Email address
          <input
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            {...register("email")}
          />
        </label>
        {errors.email && (
          <span className="field-error">{errors.email.message}</span>
        )}
        <label>
          Password
          <span className="password-wrap">
            <input
              type={show ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Your password"
              {...register("password")}
            />
            <button
              type="button"
              className="password-toggle"
              aria-label={show ? "Hide password" : "Show password"}
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </span>
        </label>
        {errors.password && (
          <span className="field-error">{errors.password.message}</span>
        )}
        <button className="primary-button" disabled={isSubmitting}>
          {isSubmitting ? "Signing in…" : "Sign in"} <span>→</span>
        </button>
      </form>
      {import.meta.env.DEV && (
        <aside className="demo-hint">
          <strong>Demo access</strong>
          <span>admin@tickets.dev · Admin@123</span>
          <span>user@tickets.dev · User@123</span>
        </aside>
      )}
    </AuthShell>
  );
}
export function RegisterPage() {
  const { register: createAccount, token } = useAuth();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFields>({ resolver: zodResolver(registerSchema) });
  if (token) return <Navigate to="/events" replace />;
  const submit = async (data: RegisterFields) => {
    try {
      await createAccount(data.name, data.email, data.password);
      navigate("/events", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };
  return (
    <AuthShell
      title="Create your account"
      subtitle="A few details and you're ready to go."
      footer={
        <>
          Already have an account? <Link to="/login">Sign in</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} noValidate>
        <label>
          Full name
          <input
            autoComplete="name"
            placeholder="Alex Morgan"
            {...register("name")}
          />
        </label>
        {errors.name && (
          <span className="field-error">{errors.name.message}</span>
        )}
        <label>
          Email address
          <input
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            {...register("email")}
          />
        </label>
        {errors.email && (
          <span className="field-error">{errors.email.message}</span>
        )}
        <label>
          Password
          <input
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            {...register("password")}
          />
        </label>
        {errors.password && (
          <span className="field-error">{errors.password.message}</span>
        )}
        <label>
          Confirm password
          <input
            type="password"
            autoComplete="new-password"
            placeholder="Type your password again"
            {...register("confirmPassword")}
          />
        </label>
        {errors.confirmPassword && (
          <span className="field-error">{errors.confirmPassword.message}</span>
        )}
        <button className="primary-button" disabled={isSubmitting}>
          {isSubmitting ? "Creating account…" : "Create account"} <span>→</span>
        </button>
      </form>
    </AuthShell>
  );
}
