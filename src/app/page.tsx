import type { ReactNode } from "react";
import { Constellation } from "@/components/Constellation";
import { ContactForm } from "@/components/ContactForm";
import { COBALT as BL, OPaths, OSymbol, QuarterRing, SKY, Wordmark } from "@/components/Logo";
import { Nav } from "@/components/Nav";
import { CubeField3D } from "@/components/CubeField3D";
import { Motion } from "@/components/Motion";

const NV = "#081A33";

// Iconos derivados de los patrones de la ö: anillo, módulos, órbita, constelación
const icons: Record<string, ReactNode> = {
  ring: (
    <>
      <path d="M28 46A14 14 0 1 1 42 32" fill="none" stroke={NV} strokeWidth="9" />
      <path d="M45 35A14 14 0 0 1 31 49" fill="none" stroke={BL} strokeWidth="9" />
      <circle cx="19" cy="8" r="5" fill={NV} />
      <circle cx="37" cy="8" r="5" fill={NV} />
    </>
  ),
  mod: (
    <>
      <path d="M4 4h24v24A24 24 0 0 1 4 4z" fill={NV} />
      <path d="M52 28H28V4a24 24 0 0 1 24 24z" fill={BL} />
      <circle cx="16" cy="40" r="9" fill="none" stroke={NV} strokeWidth="6" />
      <path d="M28 52a24 24 0 0 1 24-24v24z" fill={NV} />
    </>
  ),
  orbit: (
    <>
      <circle cx="28" cy="28" r="22" fill="none" stroke={NV} strokeWidth="2.5" />
      <circle cx="44" cy="13" r="5" fill={BL} />
      <circle cx="50" cy="22" r="5" fill={BL} />
    </>
  ),
  dots: (
    <>
      <g fill={NV}>
        {[10, 21, 35, 46].flatMap((x) => [12, 44].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4" />))}
      </g>
      <circle cx="22" cy="28" r="5" fill={BL} />
      <circle cx="34" cy="28" r="5" fill={BL} />
    </>
  ),
};

const services = [
  { i: "ring", t: "Consultoría y diagnóstico", d: "Entendemos tu operación y aterrizamos qué conviene construir, comprar o dejar como está.", l: ["Diagnóstico de procesos", "Arquitectura y stack", "Roadmap priorizado"] },
  { i: "mod", t: "Desarrollo a la medida", d: "Aplicaciones web y móviles, sistemas internos e integraciones que se adaptan a cómo trabajas.", l: ["Web y apps", "APIs e integraciones", "Automatización"] },
  { i: "orbit", t: "Diseño de producto", d: "Prototipos que se pueden probar antes de escribir la primera línea de producción.", l: ["UX e interfaces", "Prototipos navegables", "Validación con usuarios"] },
  { i: "dots", t: "Acompañamiento", d: "Nos quedamos después del lanzamiento: mejoras, soporte y evolución del sistema.", l: ["Mantenimiento", "Mejora continua", "Soporte técnico"] },
];

const steps = [
  { t: "Entender", d: "Escuchamos, preguntamos y revisamos lo que ya tienes. Definimos el problema real.", o: "Sale: un diagnóstico claro" },
  { t: "Diseñar", d: "Proponemos la solución, la arquitectura y un prototipo que puedas tocar.", o: "Sale: plan y prototipo" },
  { t: "Construir", d: "Desarrollamos en ciclos cortos con entregas que puedes probar desde el inicio.", o: "Sale: software funcionando" },
  { t: "Acompañar", d: "Lanzamos, medimos y seguimos mejorando contigo.", o: "Sale: un sistema que evoluciona" },
];

const points = [
  { t: "Decisiones con contexto", d: "Antes de cotizar, entendemos. Te decimos qué no hace falta construir." },
  { t: "Avances que se ven", d: "Entregas frecuentes que puedes usar, no reportes de porcentaje." },
  { t: "Código que es tuyo", d: "Documentado y entendible, para que no dependas de nosotros para siempre." },
];

// Roles, fotos y bios: por definir con el equipo.
const people = [
  { n: "Sebis", r: "Desarrollo y diseño de soluciones" },
  { n: "Serch", r: "Desarrollo y diseño de soluciones" },
  { n: "Charlie", r: "Desarrollo y diseño de soluciones" },
];

export default function Home() {
  return (
    <>
      <a className="skip" href="#top">Saltar al contenido</a>
      <Nav />
      <Motion />

      <header className="hero" id="top">
        <CubeField3D />
        <div className="hero-shade" aria-hidden="true" />
        <div className="in">
          <div className="wrap">
            <h1 className="intro">
              Software que resuelve.<span className="sub">Claridad para decidir. Software para avanzar.</span>
            </h1>
            <p className="lead intro">
              Somos un equipo pequeño de desarrolladores. Te ayudamos a entender qué construir y lo construimos
              contigo, de la idea al software que funciona.
            </p>
            <div className="cta intro">
              <a className="btn" href="#contacto">Hablemos de tu proyecto</a>
              <a className="btn ghost" href="#proceso">Cómo trabajamos</a>
            </div>
          </div>
        </div>
      </header>

      <main>
        <section className="band" id="servicios">
          <div className="wrap">
            <div className="head">
              <h2>Lo que hacemos, de principio a fin.</h2>
              <p className="lead">
                Desde la primera conversación hasta el sistema en producción. Puedes contratarnos para una parte o
                para todo el camino.
              </p>
            </div>
            <div className="grid">
              {services.map((s) => (
                <article className="svc" key={s.t}>
                  <svg viewBox="0 0 56 56" aria-hidden="true">{icons[s.i]}</svg>
                  <h3>{s.t}</h3>
                  <p>{s.d}</p>
                  <ul>{s.l.map((x) => <li key={x}>{x}</li>)}</ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="band proc" id="proceso">
          <div className="wrap">
            <div className="head">
              <h2>Cómo trabajamos.</h2>
              <p className="lead">
                Cuatro etapas cortas y visibles. En cada una sabes qué se decidió, qué sigue y qué ya funciona.
              </p>
            </div>
            <div className="steps">
              {steps.map((s, i) => (
                <div className="step" key={s.t}>
                  <QuarterRing filled={i + 1} />
                  <h3>{s.t}</h3>
                  <p>{s.d}</p>
                  <small>{s.o}</small>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="band">
          <div className="wrap why">
            <div className="pat" aria-hidden="true">
              <svg viewBox="0 0 400 400">
                <circle cx="191" cy="243" r="215" fill="none" stroke="#2a4a7a" strokeWidth="2" />
                <circle cx="191" cy="243" r="165" fill="none" stroke="#2a4a7a" strokeWidth="2" />
                <g transform="translate(76 128) scale(2.3)">
                  <OPaths ring="#fff" piece={SKY} />
                </g>
              </svg>
            </div>
            <div>
              <h2>Hablas directo con quien construye.</h2>
              <p className="lead" style={{ color: "var(--mute)", marginTop: 18 }}>
                Sin capas de intermediarios. Las mismas personas que entienden tu problema son las que escriben el
                código.
              </p>
              <div className="pts">
                {points.map((p) => (
                  <div className="pt" key={p.t}>
                    <i />
                    <div>
                      <h3>{p.t}</h3>
                      <p>{p.d}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="band team" id="equipo">
          <div className="wrap">
            <div className="head">
              <h2>Tres devs, una sola mesa.</h2>
              <p className="lead">
                Diseñamos soluciones de software y nos hacemos cargo de ellas: pensamos contigo y construimos para ti.
              </p>
            </div>
            <div className="people">
              {people.map((p) => (
                <div className="person" key={p.n}>
                  <div className="av"><OSymbol /></div>
                  <div>
                    <h3>{p.n}</h3>
                    <p>{p.r}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="band contact" id="contacto">
          <Constellation />
          <div className="wrap">
            <div>
              <h2>¿Tienes una idea o un problema por resolver?</h2>
              <p className="lead">
                Cuéntanos en qué estás. Te respondemos con preguntas concretas y, si tiene sentido, una propuesta de
                cómo empezar.
              </p>
            </div>
            <ContactForm />
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <Wordmark size={22} />
          <span>Consultoría y desarrollo de software · © 2026 Lösung</span>
        </div>
      </footer>
    </>
  );
}
