import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, FileSearch, FileText, ScanSearch } from "lucide-react";
import { motion } from "framer-motion";
import AuthTransition from "../components/AuthTransition";

import useAuthStore from "../store/authStore";
import { getErrorMessage } from "../lib/utils";
import { AnimatedBackground } from "../components/AnimatedBackground";

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm((f) => ({
      ...f,
      [e.target.name]: e.target.value,
    }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      await login(form);
      navigate("/");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthTransition>
        <AnimatedBackground>
      <div className="min-h-screen flex items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="w-full max-w-sm"
        >
          {/* Header */}
          <div className="mb-10 flex flex-col items-center text-center">
            <Wordmark />

            <h1 className="mt-8 text-3xl tracking-tight text-zinc-100">
              Resume Analysis
            </h1>

            <p className="mt-3 text-sm text-zinc-500">
              Connect to your workspace to pick up where you left off.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
            />

            {/* Password */}
            <div className="space-y-1.5">
              <label className="block font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                Password
              </label>

              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  className="
                    w-full
                    rounded-lg
                    border
                    border-zinc-800
                    bg-zinc-900/60
                    px-3
                    py-3
                    pr-10
                    text-sm
                    text-zinc-100
                    placeholder:text-zinc-600
                    outline-none
                    transition-colors
                    focus:border-zinc-600
                  "
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="
                    absolute
                    right-3
                    top-1/2
                    -translate-y-1/2
                    text-zinc-600
                    hover:text-zinc-300
                    transition-colors
                  "
                >
                  {showPassword ? (
                    <EyeOff size={15} />
                  ) : (
                    <Eye size={15} />
                  )}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <p
                className="
                  rounded-lg
                  border
                  border-red-500/20
                  bg-red-500/5
                  px-3
                  py-2
                  font-mono
                  text-xs
                  text-red-400
                "
              >
                {error}
              </p>
            )}

            {/* Button */}
            <button
              type="submit"
              disabled={loading}
              className="
                w-full
                rounded-lg
                bg-zinc-100
                py-3
                text-sm
                font-medium
                text-zinc-950
                transition-colors
                hover:bg-zinc-200
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          {/* Footer */}
          <p className="mt-6 text-center text-sm text-zinc-500">
            No account?{" "}
            <Link
              to="/register"
              className="text-zinc-300 transition-colors hover:text-zinc-100"
            >
              Create one
            </Link>
          </p>

          {/* Tiny metadata */}
          <div className="mt-12 flex items-center justify-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-700">
            <div className="h-1 w-1 rounded-full bg-zinc-700" />
            Semantic document intelligence
          </div>
        </motion.div>
      </div>
    </AnimatedBackground>
    </AuthTransition>
  );
}

function Wordmark() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-zinc-100">
        <ScanSearch
          size={14}
          className="text-zinc-950"
          strokeWidth={2.5}
        />
      </div>

      <span className="font-serif text-xl tracking-tight text-zinc-100">
        AURELIA
      </span>
    </div>
  );
}

function Field({
  label,
  name,
  type,
  value,
  onChange,
  placeholder,
  required,
}) {
  return (
    <div className="space-y-1.5">
      <label className="block font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
        {label}
      </label>

      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className="
          w-full
          rounded-lg
          border
          border-zinc-800
          bg-zinc-900/60
          px-3
          py-3
          text-sm
          text-zinc-100
          placeholder:text-zinc-600
          outline-none
          transition-colors
          focus:border-zinc-600
        "
      />
    </div>
  );
}