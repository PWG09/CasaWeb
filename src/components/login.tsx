"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function Login() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)));
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body });
      if (response.ok) return router.refresh();
      setError((await response.json()).error);
    } catch {
      setError("Sin conexión. Inténtalo de nuevo.");
    }
    setLoading(false);
  }

  return (
    <main className="login-shell">
      <section className="login-copy">
        <p className="eyebrow">CASA COMÚN / 03</p>
        <h1>La casa,<br /><em>en sintonía.</em></h1>
        <p className="intro">Un lugar pequeño para coordinar lo cotidiano sin llenar el chat de mensajes.</p>
        <p className="login-note">● Espacio privado para tres personas</p>
      </section>
      <section className="login-panel">
        <div className="brand-mark">CC</div>
        <p className="eyebrow">ENTRAR AL ESPACIO</p>
        <h2>Qué bueno verte.</h2>
        <form onSubmit={submit} className="login-form">
          <label>Usuario<input name="username" autoComplete="username" autoCapitalize="none" required /></label>
          <label>Contraseña<input name="password" type="password" autoComplete="current-password" required /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button" disabled={loading}>{loading ? "Entrando…" : "Entrar a Casa Común"} <span aria-hidden="true">↗</span></button>
        </form>
      </section>
    </main>
  );
}
