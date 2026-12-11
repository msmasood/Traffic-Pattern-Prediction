import Image from "next/image";
import zeroPointImg from "@/public/images/islamabad-zeropoint-aerial.jpg";
import blueAreaImg from "@/public/images/islamabad-bluearea-avenue.jpg";
import transitImg from "@/public/images/islamabad-transit-expressway.jpg";

export default function CorridorEvidenceBento() {
  return (
    <section id="research" className="bg-slate-50 py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-wider text-emerald-700">
            Field Research · Islamabad Capital Territory
          </p>
          <h2 className="mt-2 text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Why generic navigation apps miss Islamabad’s true congestion patterns
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Islamabad’s orthogonal sector grid behaves differently from other
            cities. Daily twin-city inflows from Rawalpindi collide with
            unscheduled Red Zone security cordons, concentrated school hubs, and
            rapid transit corridors.
          </p>
        </div>

        {/* Asymmetric Editorial Bento Grid (col-span-2 + col-span-1) */}
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Featured 2-column visual card: Zero Point & Twin-City Tidal Surge */}
          <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-2">
            <div className="relative aspect-[16/9] w-full bg-slate-200">
              <Image
                src={zeroPointImg}
                alt="Aerial golden hour view of Islamabad Zero Point cloverleaf highway interchange surrounded by green planned sectors"
                fill
                sizes="(max-width: 1024px) 100vw, 66vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-6">
                <p className="text-xs text-slate-200">
                  Zero Point &amp; Faizabad Interchanges · Islamabad Expressway
                </p>
                <h3 className="mt-1 text-xl font-bold text-white sm:text-2xl">
                  01. Twin-City Tidal Bottlenecks
                </h3>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <p className="text-sm leading-relaxed text-slate-600">
                  Between 7:45 AM and 9:45 AM, commuter inflows from Rawalpindi,
                  Koral, Khanna Pul, and Bahria funnel through Faizabad and Zero
                  Point. Evening outbound demand reverses sharply between 4:30
                  PM and 7:30 PM, creating 25–35 minute delays when heavy
                  vehicles or bus-terminal spillover compress merging lanes.
                </p>
              </div>
              <div className="flex flex-col justify-between border-t border-slate-200 pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
                <div>
                  <p className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                    +28 min
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Peak evening delay along Faizabad–Koral Expressway funnel
                  </p>
                </div>
                <p className="mt-4 text-xs font-medium text-emerald-700">
                  Bypass modeled: 9th Ave, Park Rd &amp; Old Airport Rd
                </p>
              </div>
            </div>
          </article>

          {/* Right 1-column card: Blue Area & VIP Security Protocols */}
          <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="relative aspect-[4/3] w-full bg-slate-200">
              <Image
                src={blueAreaImg}
                alt="Daytime architectural view of Jinnah Avenue in Blue Area Islamabad with glass commercial towers and rapid transit corridor"
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <p className="text-xs text-slate-500">
                  Jinnah Avenue · Serena Chowk · Diplomatic Enclave
                </p>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900">
                  02. VIP &amp; Red Zone Protocol Closures
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  State delegations, diplomatic convoys, and security alerts
                  around Express Chowk, NADRA Chowk, and Srinagar Highway cause
                  abrupt diversions that standard global routing only detects
                  after drivers are trapped.
                </p>
              </div>
              <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
                Aligned with ITP FM 92.4 &amp; Helpline 1915 diversion protocols
              </p>
            </div>
          </article>

          {/* Bottom-left 1-column card: H-8 Education Hub & School Surge */}
          <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
            <div>
              <p className="text-xs text-slate-500">
                H-8 Hub · F-8 Exchange · IJP Road · Shaheen Chowk
              </p>
              <h3 className="mt-1.5 text-lg font-bold text-slate-900">
                03. Three-Peak School &amp; Campus Windows
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Unlike standard two-peak office grids, H-8, F-8, and IJP Road
                experience a sharp third congestion surge between{" "}
                <span className="font-mono font-medium tabular-nums text-slate-900">
                  1:30–2:45 PM
                </span>{" "}
                during school and university dispersal, compounding commercial
                freight movement along Karnal Sher Khan Shaheed Road.
              </p>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
              <div>
                <p className="font-mono text-lg font-bold tabular-nums text-slate-900">
                  3 Peaks/Day
                </p>
                <p className="text-xs text-slate-500">H-8 &amp; F-8 service roads</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold tabular-nums text-slate-900">
                  90% Core
                </p>
                <p className="text-xs text-slate-500">Safe City optical coverage</p>
              </div>
            </div>
          </article>

          {/* Bottom-right 2-column visual card: Metro & EV Feeder Relief */}
          <article className="grid grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white sm:grid-cols-5 lg:col-span-2">
            <div className="relative min-h-56 bg-slate-200 sm:col-span-2">
              <Image
                src={transitImg}
                alt="Islamabad dedicated rapid transit busway and electric city bus moving alongside expressway with Margalla Hills in background"
                fill
                sizes="(max-width: 1024px) 100vw, 30vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-between p-6 sm:col-span-3">
              <div>
                <p className="text-xs text-slate-500">
                  Rawalpindi–Islamabad BRT · CDA Electric Bus Feeders
                </p>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900">
                  04. Public Transit Mode-Shift &amp; Corridor Relief
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  Islamabad’s expanded Metro Bus and CDA electric feeder fleet
                  carry over 150,000 daily passengers—exceeding 13 million trips
                  per quarter. FlowTact models how transit feeder demand interacts
                  with Peshawar Mor, Zero Point, and Blue Area surface lanes so
                  planners can quantify congestion relief.
                </p>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-6 border-t border-slate-100 pt-4 text-xs text-slate-600">
                <span>
                  <strong className="font-mono text-sm font-bold tabular-nums text-slate-900">
                    150,000+
                  </strong>{" "}
                  daily transit riders
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>
                  <strong className="font-mono text-sm font-bold tabular-nums text-slate-900">
                    13M+
                  </strong>{" "}
                  quarterly passenger journeys
                </span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
