import { useEffect, useState, lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { TimezoneProvider } from "@/contexts/TimezoneContext";
import { AppShell } from "@/components/AppShell";
import { StorageErrorAlert } from "@/components/StorageErrorAlert";
import { PinLockScreen } from "@/components/PinLockScreen";
import { ensureDatabaseReady, requestPersistentStorage } from "@/offline/localDb";
import { isPinEnabled } from "@/offline/pinLock";

// 5 Pilares
const Hoje = lazy(() => import("./pages/Hoje"));
const Dinheiro = lazy(() => import("./pages/Dinheiro"));
const Planejar = lazy(() => import("./pages/Planejar"));
const Organizar = lazy(() => import("./pages/Organizar"));
const Ajustes = lazy(() => import("./pages/Ajustes"));

// Módulos mantidos acessíveis dentro dos 5 pilares
const OrdemFinanceira = lazy(() => import("./pages/OrdemFinanceira"));
const TributosJuros = lazy(() => import("./pages/TributosJuros"));
const Previdencias = lazy(() => import("./pages/Previdencias"));
const AquisicoesRacionais = lazy(() => import("./pages/AquisicoesRacionais"));
const ConsumidorConsciente = lazy(() => import("./pages/ConsumidorConsciente"));
const EletronicosInformatica = lazy(() => import("./pages/EletronicosInformatica"));
const RaioXAutomotivo = lazy(() => import("./pages/RaioXAutomotivo"));
const RaioXMotociclismo = lazy(() => import("./pages/RaioXMotociclismo"));
const ImpostoRenda = lazy(() => import("./pages/ImpostoRenda"));
const Decisoes = lazy(() => import("./pages/Decisoes"));
const OrganizadorTarefas = lazy(() => import("./pages/OrganizadorTarefas"));
const LidesProcessos = lazy(() => import("./pages/LidesProcessos"));
const VaultSeguro = lazy(() => import("./pages/VaultSeguro"));
const RelatoriosONC = lazy(() => import("./pages/RelatoriosONC"));
const ManualONC = lazy(() => import("./pages/ManualONC"));
const Sobre = lazy(() => import("./pages/Sobre"));

function FullScreenLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

const App = () => {
  const [pinEnabled, setPinEnabled] = useState(false);
  const [locked, setLocked] = useState(false);
  const [bootChecked, setBootChecked] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        await ensureDatabaseReady();
        void requestPersistentStorage();
        const enabled = await isPinEnabled();
        if (active) {
          setPinEnabled(enabled);
          setLocked(enabled);
        }
      } catch {
        /* StorageErrorAlert handles storage errors explicitly */
      } finally {
        if (active) setBootChecked(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const basename = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "") || "/";

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <StorageErrorAlert />
            {bootChecked && locked && (
              <PinLockScreen onUnlock={() => setLocked(false)} />
            )}
            <BrowserRouter basename={basename}>
              <AuthProvider>
                <TimezoneProvider>
                  <AppShell
                    pinEnabled={pinEnabled}
                    onLockNow={() => setLocked(true)}
                  >
                    <Suspense fallback={<FullScreenLoader />}>
                      <Routes>
                        <Route path="/" element={<Navigate to="/hoje" replace />} />
                        <Route path="/hub" element={<Navigate to="/hoje" replace />} />
                        <Route path="/auth" element={<Navigate to="/hoje" replace />} />

                        {/* 5 Pilares */}
                        <Route path="/hoje" element={<Hoje />} />
                        <Route path="/dinheiro" element={<Dinheiro />} />
                        <Route path="/planejar" element={<Planejar />} />
                        <Route path="/organizar" element={<Organizar />} />
                        <Route
                          path="/ajustes"
                          element={
                            <Ajustes
                              onPinConfigChange={(enabled) => {
                                setPinEnabled(enabled);
                                if (!enabled) setLocked(false);
                              }}
                              onLockNow={() => setLocked(true)}
                            />
                          }
                        />
                        <Route path="/configuracoes" element={<Navigate to="/ajustes" replace />} />

                        {/* Módulos locais mantidos */}
                        <Route path="/ordem-financeira" element={<OrdemFinanceira />} />
                        <Route path="/tributos-juros" element={<TributosJuros />} />
                        <Route path="/relatorios" element={<RelatoriosONC />} />
                        <Route path="/previdencias" element={<Previdencias />} />
                        <Route path="/aquisicoes" element={<AquisicoesRacionais />} />
                        <Route path="/consumidor-consciente" element={<ConsumidorConsciente />} />
                        <Route path="/eletronicos" element={<EletronicosInformatica />} />
                        <Route path="/raio-x-auto" element={<RaioXAutomotivo />} />
                        <Route path="/raio-x-moto" element={<RaioXMotociclismo />} />
                        <Route path="/imposto-renda" element={<ImpostoRenda />} />
                        <Route path="/decisoes" element={<Decisoes />} />
                        <Route path="/tarefas" element={<OrganizadorTarefas />} />
                        <Route path="/lides-processos" element={<LidesProcessos />} />
                        <Route path="/vault" element={<VaultSeguro />} />
                        <Route path="/manual" element={<ManualONC />} />
                        <Route path="/sobre" element={<Sobre />} />

                        <Route path="*" element={<Navigate to="/hoje" replace />} />
                      </Routes>
                    </Suspense>
                  </AppShell>
                </TimezoneProvider>
              </AuthProvider>
            </BrowserRouter>
          </TooltipProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
