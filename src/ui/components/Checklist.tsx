interface ChecklistProps {
  legend: string;
  items: readonly { id: string; label: string }[];
  checkedIds: readonly string[];
  /** Called as each box changes; ticks save as they are made. */
  onToggle: (id: string, checked: boolean) => void;
}

/** Native checkboxes in 48px rows where the whole row is the label. Two columns from 600px. */
export function Checklist({ legend, items, checkedIds, onToggle }: ChecklistProps) {
  return (
    <fieldset className="checklist">
      <legend>{legend}</legend>
      <div className="checklist__rows">
        {items.map((item) => (
          <label key={item.id} className="checklist__row">
            <input type="checkbox" checked={checkedIds.includes(item.id)} onChange={(event) => onToggle(item.id, event.target.checked)} />
            <span>{item.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
