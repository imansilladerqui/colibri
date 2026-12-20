import { CONTACTO } from "@/lib/constants";

const { label, items } = CONTACTO.experience;

const Row = ({ copy = false }: { copy?: boolean }) => (
  <ul className="plumas-exp-row" aria-hidden={copy || undefined}>
    {items.map((it) => (
      <li key={it.name}>
        <b>{it.name}</b>
        <span>{it.note}</span>
      </li>
    ))}
  </ul>
);

/**
 * Contacto: the companies where the team built products, sliding slowly by.
 * Hover pauses it; with reduced motion it is a still, wrapped list.
 */
export const ExperienceStrip = () => (
  <section className="plumas-exp" aria-label={label}>
    <p className="plumas-exp-label">{label}</p>
    <div className="plumas-exp-viewport">
      <div className="plumas-exp-track">
        <Row />
        <Row copy />
      </div>
    </div>
  </section>
);
