// Grupo de opciones tipo "chip" (radio o checkbox), accesible y sin JavaScript.
export function Chips({
  name, opciones, defecto, multiple = false,
}: {
  name: string;
  opciones: { v: string; t: string }[];
  defecto?: string | string[];
  multiple?: boolean;
}) {
  const marcados = Array.isArray(defecto) ? defecto : defecto ? [defecto] : [];
  return (
    <div className="flex flex-wrap gap-2">
      {opciones.map((o) => (
        <label key={o.v}>
          <input
            type={multiple ? "checkbox" : "radio"}
            name={name}
            value={o.v}
            defaultChecked={marcados.includes(o.v)}
            required={!multiple}
            className="chip-input sr-only"
          />
          <span className="chip">{o.t}</span>
        </label>
      ))}
    </div>
  );
}
