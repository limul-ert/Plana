import { Link } from 'react-router-dom'
import { ArrowRight, Calculator, Cuboid, LayoutGrid } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-md bg-blue-600 flex items-center justify-center text-xs font-bold">P</div>
          <span className="font-bold tracking-tight text-lg">Plana</span>
        </div>
        <Link
          to="/editor"
          className="rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2 text-sm font-medium transition"
        >
          Buka Editor
        </Link>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-16 pb-24">
        <div className="max-w-2xl space-y-5">
          <div className="inline-block rounded-full bg-blue-600/10 border border-blue-500/30 px-3 py-1 text-xs font-medium text-blue-300">
            100% Gratis — Tanpa Login Wajib
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight">
            Desain denah rumah 2D &amp; 3D, <span className="text-blue-400">hitung RAB otomatis.</span>
          </h1>
          <p className="text-slate-400 text-base leading-relaxed">
            Plana adalah editor denah pro-teknis di browser. Gambar dinding, atur ruangan,
            lihat 3D, dan dapatkan rincian biaya material + upah — semuanya tersimpan di browser kamu.
          </p>
          <div className="flex items-center gap-3 pt-2">
            <Link
              to="/editor"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 px-5 py-2.5 text-sm font-semibold transition"
            >
              Mulai Desain <ArrowRight size={16} />
            </Link>
            <a
              href="#fitur"
              className="rounded-lg border border-slate-800 hover:border-slate-700 px-5 py-2.5 text-sm text-slate-300 transition"
            >
              Lihat Fitur
            </a>
          </div>
        </div>

        <section id="fitur" className="mt-24 grid md:grid-cols-3 gap-5">
          {[
            {
              icon: LayoutGrid,
              title: 'Editor Denah 2D',
              desc: 'Grid presisi, snap 10 cm, dinding multi-lantai, dan pengaturan properti ala AutoCAD.',
            },
            {
              icon: Cuboid,
              title: 'Tampilan 3D',
              desc: 'Dinding otomatis di-extrude ke 3D. Cek proporsi ruangan sebelum dibangun.',
            },
            {
              icon: Calculator,
              title: 'RAB Detail',
              desc: 'Breakdown semen, bata, pasir, besi, upah, plus preset harga per kota.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-3 hover:border-slate-700 transition"
            >
              <div className="h-9 w-9 rounded-lg bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-300">
                <Icon size={18} />
              </div>
              <h3 className="font-semibold">{title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-slate-900 py-6 text-center text-xs text-slate-600">
        Plana — proyek gratis &amp; open-source. Data tersimpan lokal di browser.
      </footer>
    </div>
  )
}
