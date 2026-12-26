"use client";

import { useEffect, useState } from "react";

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function toBytes(base64url: string) {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

/** Push notifications. Hidden until the server has its notification keys. */
export function Notifications({ onMessage }: { onMessage: (message: string) => void }) {
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!PUBLIC_KEY || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => registration.pushManager.getSubscription())
      .then((subscription) => setActive(!!subscription))
      .catch(() => undefined);
  }, []);

  if (!PUBLIC_KEY) return null;

  async function activate() {
    if (!("Notification" in window) || !("PushManager" in window)) {
      return onMessage("Este navegador no permite avisos. En iPhone, añade primero la app a la pantalla de inicio.");
    }
    setBusy(true);
    try {
      if ((await Notification.requestPermission()) !== "granted") {
        onMessage("Los avisos siguen desactivados. Puedes permitirlos en los ajustes del navegador.");
      } else {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(PUBLIC_KEY!) });
        const response = await fetch("/api/push", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(subscription),
        });
        if (!response.ok) throw new Error();
        setActive(true);
        onMessage("Avisos activados en este dispositivo.");
      }
    } catch {
      onMessage("No se pudieron activar los avisos. Inténtalo de nuevo.");
    }
    setBusy(false);
  }

  return (
    <>
      <div className="notification-box">
        <div>
          <strong>Avisos en tu móvil</strong>
          <p>{active ? "Están activos en este dispositivo." : "Actívalos para enterarte al momento."}</p>
        </div>
        <button onClick={activate} disabled={active || busy}>{active ? "Listo" : "Activar"}</button>
      </div>
      <p className="ios-note">En iPhone y iPad, añade Casa Común a la pantalla de inicio. Los avisos web funcionan desde iOS/iPadOS 16.4.</p>
    </>
  );
}
