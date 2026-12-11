import Link from "next/link";
import { ExternalLink, ShieldCheck } from "lucide-react";

export function Footer() {
  const gasLabUrl = process.env.NEXT_PUBLIC_GAS_LAB_URL;

  return (
    <footer className="no-print border-t border-[#e3ddd0] bg-[#f2ede2]">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-editorial text-xl font-semibold text-[#1a241f]">
              Agri-Hub Taviano
            </p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-[#4a5951]">
              Nucleo pilota digitale dedicato al rilancio dei mercati all&apos;ingrosso
              ortofrutticolo e floricolo di Taviano e della filiera agricola del Basso
              Salento. Tracciabilità, dati satellitari Copernicus e trasparenza di mercato.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-md border border-[#d8d0c0] bg-[#faf8f4] px-3 py-1.5 text-xs text-[#4a5951]">
              <ShieldCheck className="h-4 w-4 text-[#1b4332]" />
              Dati ospitati su PostgreSQL/Supabase con Row Level Security · GDPR-ready
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-bold tracking-widest text-[#6f7d75] uppercase">
              Moduli Pilota
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#4a5951]">
              <li>
                <Link href="/mercato" className="hover:text-[#1b4332] hover:underline">
                  Osservatorio Mercati &amp; Vetrina
                </Link>
              </li>
              <li>
                <Link href="/aziende" className="hover:text-[#1b4332] hover:underline">
                  Hub Aziende &amp; Applicativi Connessi
                </Link>
              </li>
              <li>
                <Link href="/canvas" className="hover:text-[#1b4332] hover:underline">
                  Business Model Canvas &amp; Mentor AI
                </Link>
              </li>
              <li>
                <Link href="/pass" className="hover:text-[#1b4332] hover:underline">
                  Gestione Digitale Pass Mercati
                </Link>
              </li>
              <li>
                <Link href="/mezzi" className="hover:text-[#1b4332] hover:underline">
                  Parco Macchine Condiviso (Agri-Sharing)
                </Link>
              </li>
              <li>
                <Link href="/lavoro" className="hover:text-[#1b4332] hover:underline">
                  Lavoro Agricolo Sicuro &amp; Patentini
                </Link>
              </li>
              <li>
                <Link href="/tracciabilita" className="hover:text-[#1b4332] hover:underline">
                  Tracciabilità Lotti &amp; QR
                </Link>
              </li>
              <li>
                <Link href="/ambiente" className="hover:text-[#1b4332] hover:underline">
                  Ambiente, Copernicus NDVI &amp; Meteo
                </Link>
              </li>
              <li>
                <Link href="/saperi" className="hover:text-[#1b4332] hover:underline">
                  Saperi Salentini &amp; Tutor Agronomico
                </Link>
              </li>
              <li>
                <Link href="/tour-builder" className="hover:text-[#1b4332] hover:underline">
                  Virtual Tour Builder (Cultivar, Sensi &amp; Km 0)
                </Link>
              </li>
              <li>
                <Link href="/sistema-solare" className="hover:text-[#1b4332] hover:underline">
                  🪐 Sistema Solare delle Cultivar (Gioco Didattico)
                </Link>
              </li>
              <li>
                <Link href="/notti-masseria" className="hover:text-[#1b4332] hover:underline">
                  🔦 5 Notti in Masseria (Sala CAM Cultivar)
                </Link>
              </li>
              <li>
                <Link href="/presentazione" className="hover:text-[#1b4332] hover:underline">
                  📽️ Modalità Presentazione (Demo Day Live)
                </Link>
              </li>
              <li>
                <Link href="/operatori" className="hover:text-[#1b4332] hover:underline">
                  Area Operatori &amp; Diario di Campo
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-bold tracking-widest text-[#6f7d75] uppercase">
              Rete Istituzionale &amp; Laboratorio
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#4a5951]">
              Iniziativa nata in collaborazione con il <strong>Comune di Taviano</strong>,
              in dialogo con la <strong>Camera di Commercio di Lecce</strong>, gli istituti
              del territorio e le istituzioni ambientali europee.
            </p>
            {gasLabUrl && (
              <div className="mt-4">
                <a
                  href={gasLabUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1b4332] underline-offset-4 hover:underline"
                >
                  Apri il Laboratorio Idee (Prototipo completo su Apps Script)
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#ddd6c6] pt-6 text-xs text-[#6f7d75] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Agri-Hub Taviano — Nucleo Pilota Filiera Salentina</p>
          <p>Taviano (LE), Puglia · Ambiente dimostrativo e sperimentale</p>
        </div>
      </div>
    </footer>
  );
}
