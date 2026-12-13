export const PhoneInput = ({ value, onChange }: {
  value: string;
  onChange: (value: string) => void;
}) => (
  <input
    type="tel"
    inputMode="tel"
    autoComplete="tel"
    placeholder="+7 (___) ___-__-__"
    value={value}
    onChange={event => onChange(event.target.value)}
    style={{ minWidth: 0, padding: 8, border: "1px solid #b8c7da", borderRadius: 6 }}
  />
);
