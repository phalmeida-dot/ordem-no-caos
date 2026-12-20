import { installOfflineNetworkGuard } from "@/offline/networkGuard";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "@fontsource/inter/300.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/600.css";
import "./index.css";
import { initPWAInstallCapture } from "./lib/pwa-install";

installOfflineNetworkGuard();

// Capture beforeinstallprompt as early as possible — it usually fires once,
// before any React component is mounted. Without this, install buttons stay
// disabled because the event is never re-emitted by the browser.
initPWAInstallCapture();

// IMPORTANT: render the app IMMEDIATELY. Do NOT block boot on cache cleanup
// or version checks — in an installed PWA (standalone), any async failure
// before render shows up as a permanent black screen. `useBuildGuard` already
// checks for new builds in the background once React is mounted.
createRoot(document.getElementById("root")!).render(<App />);
