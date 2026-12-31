import { Link } from 'react-router-dom'
import { ArrowUpRight, Moon, Sun } from 'lucide-react'
import { useUIStore } from '../store/useUIStore'

export default function LandingPage() {
  const theme = useUIStore((s) => s.theme)
  const toggleTheme = useUIStore((s) => s.toggleTheme)

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <header className="border-b border-line bg-surface/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold tracking-widest uppercase">
              PLANA
            </span>
            <span className="hidden sm:inline text-[11px] font-mono text-muted border-l border-line pl-3">
              DENAH 2D/3D + RAB
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="flex items-center gap-1.5 rounded-md border border-line bg-panel hover:bg-surface px-2.5 py-1.5 text-xs text-muted hover:text-ink transition"
              title="Ganti tema"
            >
              {theme === 'light' ? <Moon size={13} /> : <Sun size={13} />}
              <span className="font-mono text-[11px]">
                {theme === 'light' ? 'Malam' : 'Siang'}
              </span>
            </button>
            <Link
              to="/editor"
              className="inline-flex items-center gap-1.5 rounded-md bg-ink text-canvas hover:opacity-90 px-3.5 py-1.5 text-xs font-semibold transition"
            >
              Buka Editor <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6">
        <section className="pt-16 pb-14 grid lg:grid-cols-12 gap-10 items-center border-b border-line">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-accent border-l-2 border-accent pl-2.5">
              <span>Alat gambar arsitektur</span>
              <span className="text-muted">/</span>
              <span className="text-muted">Browser-native</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08]">
              Gambar denah rumah.
              <br />
              <span className="text-muted">Hitung rencana biaya.</span>
            </h1>

            <p className="text-muted text-sm sm:text-base leading-relaxed max-w-lg">
              Plana adalah workspace 2D &amp; 3D di browser untuk menggambar denah ruangan dan
              menghitung estimasi RAB secara instan. Tanpa login, tanpa langganan — data
              tersimpan lokal di perangkatmu.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/editor"
                className="inline-flex items-center gap-2 rounded-md bg-accent text-accent-fg hover:opacity-90 px-5 py-2.5 text-sm font-medium transition"
              >
                Mulai di Editor <ArrowUpRight size={16} />
              </Link>
              <a
                href="#spesifikasi"
                className="rounded-md border border-line bg-surface hover:border-accent px-4 py-2.5 text-sm text-muted hover:text-ink transition"
              >
                Lihat alur kerja
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-line font-mono text-[11px]">
              <div>
                <div className="text-muted">UNIT</div>
                <div className="text-ink mt-0.5">cm / m²</div>
              </div>
              <div>
                <div className="text-muted">ENGINE</div>
                <div className="text-ink mt-0.5">Three.js</div>
              </div>
              <div>
                <div className="text-muted">STORAGE</div>
                <div className="text-ink mt-0.5">IndexedDB</div>
              </div>
              <div>
                <div className="text-muted">BIAYA</div>
                <div className="text-accent mt-0.5">Rp 0</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-lg border border-line bg-surface p-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-line pb-2.5 mb-4 font-mono text-[11px] text-muted">
                <span>PLAN SHEET — TIPE 36 / CONTOH</span>
                <span>SKALA 1:100</span>
              </div>

              <svg
                viewBox="0 0 520 320"
                className="w-full h-auto text-ink"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <pattern id="cadGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="520" height="320" fill="url(#cadGrid)" />

                <g stroke="currentColor" strokeOpacity="0.25" strokeWidth="1">
                  <line x1="70" y1="260" x2="450" y2="260" />
                  <line x1="70" y1="260" x2="70" y2="275" />
                  <line x1="450" y1="260" x2="450" y2="275" />
                </g>
                <text x="260" y="278" textAnchor="middle" fill="currentColor" fillOpacity="0.6" fontSize="10" fontFamily="monospace">
                  9.00 m
                </text>

                <g stroke="currentColor" strokeOpacity="0.25" strokeWidth="1">
                  <line x1="55" y1="60" x2="55" y2="230" />
                  <line x1="45" y1="60" x2="55" y2="60" />
                  <line x1="45" y1="230" x2="55" y2="230" />
                </g>
                <text x="36" y="148" textAnchor="middle" fill="currentColor" fillOpacity="0.6" fontSize="10" fontFamily="monospace" transform="rotate(-90 36 148)">
                  5.00 m
                </text>

                <rect x="70" y="60" width="380" height="170" fill="currentColor" fillOpacity="0.03" stroke="currentColor" strokeWidth="6" />

                <line x1="240" y1="60" x2="240" y2="230" stroke="currentColor" strokeWidth="4" />
                <line x1="310" y1="145" x2="450" y2="145" stroke="currentColor" strokeWidth="4" />
                <line x1="310" y1="145" x2="310" y2="230" stroke="currentColor" strokeWidth="4" />

                <rect x="226" y="130" width="28" height="6" fill="var(--canvas)" stroke="currentColor" strokeWidth="1.5" />
                <rect x="365" y="135" width="6" height="28" fill="var(--canvas)" stroke="currentColor" strokeWidth="1.5" />

                <g fill="currentColor" textAnchor="middle" fontFamily="system-ui, sans-serif">
                  <text x="155" y="140" fontSize="11" fontWeight="600">RUANG TAMU</text>
                  <text x="155" y="156" fontSize="10" fillOpacity="0.6" fontFamily="monospace">17.00 m²</text>

                  <text x="275" y="140" fontSize="11" fontWeight="600">DAPUR</text>
                  <text x="275" y="156" fontSize="10" fillOpacity="0.6" fontFamily="monospace">5.95 m²</text>

                  <text x="380" y="102" fontSize="11" fontWeight="600">KAMAR UTAMA</text>
                  <text x="380" y="118" fontSize="10" fillOpacity="0.6" fontFamily="monospace">11.90 m²</text>

                  <text x="380" y="188" fontSize="11" fontWeight="600">KM / WC</text>
                  <text x="380" y="204" fontSize="10" fillOpacity="0.6" fontFamily="monospace">4.08 m²</text>
                </g>

                <g transform="translate(420, 32)" fill="currentColor" fillOpacity="0.55" fontFamily="monospace" fontSize="9">
                  <text x="0" y="0">N</text>
                  <line x1="5" y1="4" x2="5" y2="18" stroke="currentColor" strokeWidth="1" />
                </g>
              </svg>
            </div>
          </div>
        </section>

        <section id="spesifikasi" className="py-14 border-b border-line">
          <div className="flex items-baseline justify-between mb-8">
            <h2 className="text-xs font-mono uppercase tracking-widest text-muted">
              01 — Lingkup Alur Kerja
            </h2>
            <span className="text-xs font-mono text-muted">FASE 1 MVP AKTIF</span>
          </div>

          <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-line border-y border-line">
            <div className="py-6 md:pr-6 space-y-2">
              <div className="font-mono text-xs text-accent">01 / GEOMETRI 2D</div>
              <h3 className="font-semibold text-base">Gambar dinding &amp; ruangan</h3>
              <p className="text-sm text-muted leading-relaxed">
                Grid 50 cm dengan snap 10 cm. Gambar dinding lewat drag atau tutup poligon ruangan
                untuk menghitung luas dan keliling secara otomatis.
              </p>
            </div>

            <div className="py-6 md:px-6 space-y-2">
              <div className="font-mono text-xs text-accent">02 / TAMPILAN 3D</div>
              <h3 className="font-semibold text-base">Ekstrusi langsung</h3>
              <p className="text-sm text-muted leading-relaxed">
                Setiap dinding dan slab ruangan di-ekstrusi ke Three.js. Multi-lantai ditumpuk
                sesuai elevasi, bisa diorbit dan diinspeksi seketika.
              </p>
            </div>

            <div className="py-6 md:pl-6 space-y-2">
              <div className="font-mono text-xs text-accent">03 / ESTIMASI RAB</div>
              <h3 className="font-semibold text-base">Hitung biaya per m²</h3>
              <p className="text-sm text-muted leading-relaxed">
                Total luas semua lantai dikalikan preset harga kualitas (standar, menengah,
                premium) plus kontingensi 7%. Harga per m² bebas diubah manual.
              </p>
            </div>
          </div>
        </section>

        <section className="py-12 grid md:grid-cols-2 gap-8 items-start">
          <div className="space-y-2">
            <h2 className="text-xs font-mono uppercase tracking-widest text-muted">
              02 — Arsitektur &amp; Privasi
            </h2>
            <p className="text-lg font-medium tracking-tight">
              Semua perhitungan berjalan di browser kamu.
            </p>
          </div>
          <div className="text-sm text-muted space-y-2 leading-relaxed">
            <p>
              Tidak ada akun, tidak ada server backend, tidak ada pelacakan. Proyek disimpan
              memakai IndexedDB lokal dan bisa diekspor sebagai denah/RAB.
            </p>
            <p className="font-mono text-xs text-ink pt-2">
              React + Vite + TypeScript · Three.js / R3F · Zustand · Tailwind v4
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-6">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-mono text-muted">
          <span>PLANA — OPEN SOURCE / FREE</span>
          <span>NO LOGIN · LOCAL-FIRST · RP 0</span>
        </div>
      </footer>
    </div>
  )
}
