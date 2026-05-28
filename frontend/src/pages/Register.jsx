import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  ScanSearch,
} from "lucide-react";

import { motion } from "framer-motion";

import useAuthStore from "../store/authStore";
import { getErrorMessage } from "../lib/utils";
import { AnimatedBackground } from "../components/AnimatedBackground";

export default function RegisterPage() {
  const navigate = useNavigate();

  const register = useAuthStore(
    (s) => s.register
  );

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] = useState("");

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
      await register(form);

      navigate("/login");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatedBackground>
      <div className="min-h-screen flex items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="
            w-full
            max-w-sm
            rounded-2xl
            border
            border-zinc-800/80
            bg-zinc-900/30
            backdrop-blur-sm
            p-8
          "
        >
          {/* Logo */}
          <div className="mb-12 text-center">
            <div className="mb-5 flex justify-center">
              <div
                className="
                  flex
                  h-10
                  w-10
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-zinc-800
                  bg-zinc-900
                "
              >
                <ScanSearch
                  size={18}
                  className="text-zinc-100"
                  strokeWidth={2.2}
                />
              </div>
            </div>

            <h1
              className="
                font-serif
                text-4xl
                tracking-tight
                text-zinc-100
              "
            >
              AURELIA
            </h1>

            <p
              className="
                mt-3
                font-mono
                text-[11px]
                uppercase
                tracking-[0.25em]
                text-zinc-600
              "
            >
              semantic document intelligence
            </p>
          </div>

          {/* Heading */}
          <div className="mb-8 text-center">
            <h2
              className="
                text-2xl
                tracking-tight
                text-zinc-100
              "
            >
              Initialize Session
            </h2>

            <p className="mt-2 text-sm text-zinc-500">
              Create your workspace access
            </p>
          </div>

          {/* Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <Field
              label="Name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              placeholder="Your name"
              required
            />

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
              <label
                className="
                  block
                  font-mono
                  text-[11px]
                  uppercase
                  tracking-[0.18em]
                  text-zinc-500
                "
              >
                Password
              </label>

              <div className="relative">
                <input
                  name="password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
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
                    focus:border-amber-500/40
                  "
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((v) => !v)
                  }
                  className="
                    absolute
                    right-3
                    top-1/2
                    -translate-y-1/2
                    text-zinc-600
                    transition-colors
                    hover:text-zinc-300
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

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="
                w-full
                rounded-xl
                border
                border-zinc-700
                bg-zinc-100
                py-3
                text-sm
                font-medium
                text-zinc-950
                transition-all
                hover:border-zinc-500
                hover:bg-white
                active:scale-[0.99]
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {loading
                ? "Creating workspace..."
                : "Create Workspace"}
            </button>
          </form>

          {/* Footer */}
          <p
            className="
              mt-6
              text-center
              text-sm
              text-zinc-500
            "
          >
            Already registered?{" "}
            <Link
              to="/login"
              className="
                text-zinc-300
                transition-colors
                hover:text-zinc-100
              "
            >
              Sign in
            </Link>
          </p>

          {/* Metadata */}
          <div
            className="
              mt-10
              flex
              items-center
              justify-center
              gap-2
              font-mono
              text-[10px]
              uppercase
              tracking-[0.18em]
              text-zinc-700
            "
          >
            <div className="h-1 w-1 rounded-full bg-amber-400/70" />
            secure semantic workspace
          </div>
        </motion.div>
      </div>
    </AnimatedBackground>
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
      <label
        className="
          block
          font-mono
          text-[11px]
          uppercase
          tracking-[0.18em]
          text-zinc-500
        "
      >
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
          focus:border-amber-500/40
        "
      />
    </div>
  );
}