// Socket.io realtime store: connects after login, listens for `alert:new`,
// dispatches toasts and exposes subscribe() for consumer components.
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { toast } from "sonner";
import { useAuth } from "./auth";

const RealtimeCtx = createContext({ subscribe: () => () => {}, connected: false });
const BACKEND_URL = (process.env.REACT_APP_BACKEND_URL || "").replace(/\/+$/, "");

export function RealtimeProvider({ children }) {
  const { user } = useAuth();
  const [connected, setConnected] = useState(false);
  const listenersRef = useRef(new Set());
  const socketRef = useRef(null);

  useEffect(() => {
    if (!user || user === false) return;
    const token = localStorage.getItem("access_token");
    if (!token) return;

    const s = io(BACKEND_URL || undefined, {
      path: "/api/socket.io",
      transports: ["websocket", "polling"],
      auth: { token },
    });
    socketRef.current = s;

    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    s.on("connect_error", () => setConnected(false));

    s.on("alert:new", (alert) => {
      // show a toast
      const fn = alert.severity === "critical" ? toast.error :
                 alert.severity === "warning" ? toast.warning : toast;
      fn(alert.title, { description: alert.message });
      // notify listeners (e.g. NotificationsBell)
      listenersRef.current.forEach((cb) => {
        try { cb(alert); } catch { /* ignore */ }
      });
    });

    return () => { s.disconnect(); socketRef.current = null; };
  }, [user]);

  const subscribe = (cb) => {
    listenersRef.current.add(cb);
    return () => listenersRef.current.delete(cb);
  };

  return (
    <RealtimeCtx.Provider value={{ subscribe, connected }}>
      {children}
    </RealtimeCtx.Provider>
  );
}

export const useRealtime = () => useContext(RealtimeCtx);
