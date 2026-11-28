"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient, isSupabaseClientConfigured } from "@/lib/supabase/client";
import { ShieldCheck, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nomeAzienda, setNomeAzienda] = useState("");
  const [partitaIva, setPartitaIva] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const configured = isSupabaseClientConfigured();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!configured) {
      setMessage({
        ok: false,
        text: "Configura NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local o su Vercel.",
      });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const supabase = createClient();

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setMessage({ ok: false, text: "Credenziali non valide o email non confermata." });
        } else {
          router.push("/operatori");
          router.refresh();
        }
      } else if (mode === "signup") {
        if (password.length < 8) {
          setMessage({
            ok: false,
            text: "La password deve contenere almeno 8 caratteri.",
          });
          setLoading(false);
          return;
        }
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              nome_azienda: nomeAzienda.trim() || "Azienda Agricola Taviano",
              partita_iva: partitaIva.trim(),
              sede: "Taviano (LE)",
            },
          },
        });
        if (error) {
          setMessage({ ok: false, text: error.message });
        } else {
          setMessage({
            ok: true,
            text: "Registrazione completata! Controlla la tua email per confermare l'account, poi effettua l'accesso.",
          });
          setMode("login");
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/login`,
        });
        if (error) {
          setMessage({ ok: false, text: error.message });
        } else {
          setMessage({
            ok: true,
            text: "Ti abbiamo inviato un link sicuro via email per reimpostare la password.",
          });
        }
      }
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof Error ? err.message : "Errore durante l'autenticazione.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-5 py-14 sm:px-8">
      <div className="rounded-2xl border border-[#e3ddd0] bg-white p-7 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#1b4332] uppercase">
          <ShieldCheck className="h-4 w-4" />
          Accesso Protetto · Supabase Auth
        </div>
        <h1 className="font-editorial mt-2 text-2xl font-semibold text-[#1a241f]">
          {mode === "login"
            ? "Area Operatori & Produttori"
            : mode === "signup"
              ? "Registra la tua Azienda"
              : "Recupero Password Sicuro"}
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[#4a5951]">
          Autenticazione cifrata con gestione sessione server-side. Nessuna password viene
          salvata o inviata in chiaro.
        </p>

        {!configured && (
          <div className="mt-4 rounded-lg border border-[#d8b49e] bg-[#f8ebe5] p-3 text-xs text-[#7c371d]">
            Supabase non è configurato in questo ambiente locale. Aggiungi le chiavi nel file{" "}
            <code>.env.local</code> o nelle Environment Variables di Vercel.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
          {mode === "signup" && (
            <>
              <div>
                <label className="text-xs font-semibold text-[#4a5951]">
                  Nome Azienda Agricola *
                </label>
                <input
                  required
                  value={nomeAzienda}
                  onChange={(e) => setNomeAzienda(e.target.value)}
                  placeholder="Es. Azienda Agricola Salento Verde"
                  className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b4332]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#4a5951]">
                  Partita IVA (opzionale)
                </label>
                <input
                  value={partitaIva}
                  onChange={(e) => setPartitaIva(e.target.value)}
                  placeholder="IT00000000000"
                  className="font-code mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b4332]"
                />
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-semibold text-[#4a5951]">Email *</label>
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@azienda.it"
              className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b4332]"
            />
          </div>

          {mode !== "reset" && (
            <div>
              <label className="text-xs font-semibold text-[#4a5951]">Password *</label>
              <input
                required
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimo 8 caratteri"
                className="mt-1 w-full rounded-lg border border-[#e3ddd0] bg-[#faf8f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b4332]"
              />
            </div>
          )}

          {message && (
            <div
              className={`rounded-lg p-3 text-xs font-medium ${
                message.ok
                  ? "bg-[#e6f0ea] text-[#1b4332]"
                  : "bg-[#f8ebe5] text-[#9a4626]"
              }`}
            >
              {message.text}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1b4332] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2d6a4f] disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "login"
              ? "Accedi"
              : mode === "signup"
                ? "Crea Account Operatore"
                : "Invia Link di Ripristino"}
          </button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#eee8dc] pt-4 text-xs">
          {mode === "login" ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setMessage(null);
                }}
                className="font-semibold text-[#1b4332] hover:underline"
              >
                Nuovo operatore? Registrati
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("reset");
                  setMessage(null);
                }}
                className="text-[#6f7d75] hover:underline"
              >
                Password dimenticata?
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setMessage(null);
              }}
              className="font-semibold text-[#1b4332] hover:underline"
            >
              Torna al login
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
