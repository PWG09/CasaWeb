"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Notifications } from "@/components/notifications";
import { applyAction, users, type Action, type HouseState, type UserId } from "@/lib/users";

const REFRESH_MS = 10_000;

export function House({ userId }: { userId: UserId }) {
  const router = useRouter();
  const me = users.find((user) => user.id === userId)!;
  const [state, setState] = useState<HouseState | null>(null);
  const [online, setOnline] = useState(true);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const latest = useRef(0); // ignores replies that arrive out of order

  const request = useCallback(async (action?: Action) => {
    const turn = ++latest.current;
    try {
      const response = await fetch("/api/state", action && {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action),
      });
      if (response.status === 401) return router.refresh(); // back to the login screen
      if (!response.ok) throw new Error();
      const next = (await response.json()) as HouseState;
      if (turn === latest.current) setState(next);
      setOnline(true);
      return true;
    } catch {
      setOnline(false);
    }
  }, [router]);

  // Refresh while the app is on screen and as soon as it comes back.
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") void request(); };
    refresh();
    const timer = window.setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [request]);

  async function save(action: Action, done = "") {
    const before = state;
    setSaving(true);
    setState(before && applyAction(before, action, userId)); // show it right away
    const ok = await request(action);
    if (!ok) setState(before);
    setNotice(ok ? done : "No se pudo guardar el cambio. Inténtalo de nuevo.");
    setSaving(false);
    return ok;
  }

  async function add(event: FormEvent<HTMLFormElement>, list: UserId) {
    event.preventDefault();
    const form = event.currentTarget;
    const text = String(new FormData(form).get("text")).trim();
    if (text && (await save({ type: "add", list, text }))) form.reset();
  }

  async function leave() {
    await fetch("/api/session", { method: "DELETE" }).catch(() => undefined);
    router.refresh();
  }

  const busy = state?.occupiedBy === userId;
  const pending = state ? Object.values(state.lists).flat().filter((item) => !item.done).length : 0;

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="wordmark"><span>CC</span><strong>Casa Común</strong></div>
        <div className="topbar-actions">
          <span className={online ? "live-dot" : "live-dot offline"} role="status">● {online ? "Todo al día" : "Sin conexión"}</span>
          <button className="text-button" onClick={leave}>Salir</button>
        </div>
      </header>
      <div className="app-content">
        <aside className="sidebar">
          <p className="eyebrow">NUESTRO ESPACIO</p>
          <h1>Hola, {me.name}.</h1>
          <p className="muted">Aquí sabemos qué falta, quién está y cuándo necesitamos un poco de casa.</p>
          <div className="sidebar-rule" />
          <p className="eyebrow">LAS TRES LLAVES</p>
          <div className="people-list">
            {users.map((user) => {
              const needsHouse = state?.occupiedBy === user.id;
              return (
                <div className={`person-row ${needsHouse ? "is-occupied" : ""}`} key={user.id}>
                  <span className={`avatar ${user.color}`}>{user.initials}</span>
                  <div>
                    <strong>{user.name}{user.id === userId ? " (tú)" : ""}</strong>
                    <small>{needsHouse ? "Necesita la casa ahora" : "Disponible"}</small>
                  </div>
                  <span className={`status ${needsHouse ? "busy" : "free"}`} />
                </div>
              );
            })}
          </div>
          <button
            className={`house-button ${busy ? "active" : ""}`}
            disabled={!state || saving}
            onClick={() => save({ type: "house", busy: !busy }, busy ? "La casa vuelve a estar disponible." : "Listo. Los demás ya pueden verlo.")}
          >
            {busy ? "Ya no necesito la casa" : "Necesito la casa ahora"}<span aria-hidden="true">{busy ? "×" : "!"}</span>
          </button>
          <Notifications onMessage={setNotice} />
        </aside>
        <section className="workspace">
          <div className="workspace-heading">
            <div><p className="eyebrow">LISTA COMPARTIDA</p><h2>Lo que hace falta</h2></div>
            <span className="count-badge">{pending} pendientes</span>
          </div>
          {notice && (
            <div className="notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Cerrar aviso">×</button></div>
          )}
          {state ? (
            <div className="lists-grid">
              {users.map((user) => {
                const items = state.lists[user.id];
                const mine = user.id === userId;
                return (
                  <article className={`list-card ${mine ? "your-list" : ""}`} key={user.id}>
                    <div className="list-card-heading">
                      <span className={`avatar small-avatar ${user.color}`}>{user.initials}</span>
                      <div>
                        <h3>{mine ? "Tu lista" : `Lista de ${user.name}`}</h3>
                        <p>{items.filter((item) => !item.done).length} por comprar</p>
                      </div>
                      {mine && <span className="you-label">TÚ</span>}
                    </div>
                    <div className="items">
                      {items.map((item) => (
                        <label className={`item ${item.done ? "done" : ""}`} key={item.id}>
                          <input
                            type="checkbox"
                            checked={item.done}
                            disabled={saving}
                            onChange={(event) => save({ type: "check", list: user.id, id: item.id, done: event.target.checked })}
                          />
                          <span>{item.text}</span>
                        </label>
                      ))}
                    </div>
                    <form className="add-item" onSubmit={(event) => add(event, user.id)}>
                      <input name="text" maxLength={120} placeholder="Añadir algo..." aria-label={`Añadir a la lista de ${user.name}`} />
                      <button aria-label="Añadir producto" disabled={saving}>+</button>
                    </form>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="muted">{online ? "Cargando las listas…" : "No podemos conectar con el servidor. Volveremos a intentarlo en unos segundos."}</p>
          )}
          <footer className="workspace-footer">
            <span><strong>{pending}</strong> cosas pendientes en casa</span>
            <span>Lo comprado desaparece a las 24 horas</span>
          </footer>
        </section>
      </div>
    </main>
  );
}
