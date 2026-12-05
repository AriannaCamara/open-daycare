import type { Metadata } from "next";
import Link from "next/link";
import { loginAsDemo } from "@/app/_actions/demo";
import { BRAND_NAME, PawIcon } from "@/app/_components/brand";

// Landing pública en "/" (SPEC 31): server component estático, sin fetch.
export const metadata: Metadata = {
  // `absolute` evita que el template "%s · Huellitas" duplique la marca.
  title: { absolute: `${BRAND_NAME} · Guardería Sala Soles` },
  description:
    "Publicá momentos, gestioná las salas y mantené a las familias cerca, desde un solo lugar.",
  alternates: {
    canonical: "/",
  },
};

const HERO_CTA_CLASSES =
  "inline-block rounded-[15px] bg-white px-7 py-[14px] text-[16px] font-extrabold text-[#B3452E] shadow-[0_10px_22px_-8px_rgba(0,0,0,.28)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

const CTA_CLASSES =
  "inline-block rounded-[15px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] px-7 py-[14px] text-[16px] font-extrabold text-white shadow-[0_10px_22px_-8px_rgba(238,129,100,.7)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B3452E]";

const FEATURES = [
  {
    title: "Momentos en el feed",
    description:
      "Publicá fotos y novedades de la sala; las familias las ven con reacciones y comentarios.",
    emoji: "📸",
    tint: "bg-[#FBE3D8]",
  },
  {
    title: "Resumen del día",
    description:
      "Cada tarde, el resumen de cada niño: comidas, siestas, actividades y el momento destacado.",
    emoji: "☀️",
    tint: "bg-[#F1F8F0]",
  },
  {
    title: "Avisos",
    description:
      "Comunicados de la guardería en un solo lugar, para que ninguna novedad se pierda.",
    emoji: "📣",
    tint: "bg-[#F6ECDF]",
  },
  {
    title: "Fotos y comentarios",
    description:
      "Galería de fotos por niño con visor a pantalla completa y conversación en cada publicación.",
    emoji: "💬",
    tint: "bg-[#FFFDF9]",
  },
] as const;

function BrandMark({ size = 26 }: { size?: number }) {
  return (
    <div className="flex h-[46px] w-[46px] items-center justify-center rounded-[14px] bg-white/22">
      <PawIcon size={size} />
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FBF4EC] text-ink">
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-[linear-gradient(155deg,#F6A98E_0%,#F2937A_45%,#EC7E62_100%)] px-6 py-14 text-white md:py-24">
          <div className="absolute -top-[140px] -right-[120px] h-[420px] w-[420px] rounded-full bg-white/12" />
          <div className="absolute -bottom-[110px] -left-[80px] h-[300px] w-[300px] rounded-full bg-white/10" />

          <div className="relative mx-auto flex max-w-[1100px] flex-col items-start gap-8 md:gap-10">
            <div className="flex items-center gap-[13px]">
              <BrandMark />
              <span className="font-display text-[21px] font-semibold tracking-[.5px]">
                {BRAND_NAME}
              </span>
            </div>

            <div>
              <h1 className="mb-[18px] max-w-[640px] font-display text-[34px] leading-[1.12] font-semibold md:text-[46px]">
                El día de cada niño,
                <br className="hidden sm:inline" /> compartido con su familia.
              </h1>
              <p className="m-0 max-w-[520px] text-[16px] leading-[1.6] text-white/92 md:text-[17px]">
                Publicá momentos, gestioná las salas y mantené a las familias
                cerca, desde un solo lugar.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <Link href="/login" className={HERO_CTA_CLASSES}>
                Iniciar sesión
              </Link>
              {/* SPEC 33: server action, sin JS de cliente ni credenciales
                  en el bundle. */}
              <form action={loginAsDemo}>
                <button
                  type="submit"
                  className="cursor-pointer rounded-[15px] border border-white/70 bg-white/10 px-7 py-[13px] text-[16px] font-extrabold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Ver demo
                </button>
              </form>
              <span className="text-[14px] text-white/90">
                🌿 Guardería Sala Soles
              </span>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="px-6 py-14 md:py-20">
          <div className="mx-auto max-w-[1100px]">
            <h2 className="text-center font-display text-[26px] font-semibold md:text-[30px]">
              Todo el día de tus hijos, en un solo lugar
            </h2>
            <p className="mt-2 text-center text-[15px] text-muted">
              Lo que la guardería ya comparte con las familias.
            </p>

            <div className="mt-9 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => (
                <article
                  key={feature.title}
                  className={`rounded-[18px] border border-[#EADFD0] p-5 ${feature.tint}`}
                >
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[13px] border border-[#EADFD0] bg-white text-[20px]">
                    <span aria-hidden="true">{feature.emoji}</span>
                  </div>
                  <h3 className="font-display text-[17px] font-semibold">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-[14.5px] leading-[1.6] text-muted">
                    {feature.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Cierre */}
        <section className="px-6 pb-14 md:pb-20">
          <div className="mx-auto max-w-[1100px] rounded-[22px] border border-[#EADFD0] bg-white px-6 py-10 text-center md:px-12">
            <h2 className="font-display text-[24px] font-semibold md:text-[28px]">
              ¿Listo para ver el día de hoy?
            </h2>
            <p className="mx-auto mt-2 max-w-[520px] text-[15px] text-muted">
              Ingresá con tu cuenta para seguir los momentos de tu hijo.
            </p>
            <div className="mt-6">
              <Link href="/login" className={CTA_CLASSES}>
                Iniciar sesión
              </Link>
            </div>
            <p className="mt-4 text-[14px] text-muted">
              Las cuentas se crean por invitación.
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#EADFD0] bg-white/70 px-6 py-6">
        <div className="mx-auto flex max-w-[1100px] flex-col items-center justify-between gap-3 text-[14px] text-muted sm:flex-row">
          <span className="flex items-center gap-2 font-display font-semibold text-ink">
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[linear-gradient(180deg,#F4977E,#EE8164)]">
              <PawIcon size={17} />
            </span>
            {BRAND_NAME}
          </span>
          {/* Año fijo: `new Date()` rompe el prerender con cacheComponents. */}
          <span>© 2026 {BRAND_NAME} · Guardería Sala Soles</span>
        </div>
      </footer>
    </div>
  );
}
