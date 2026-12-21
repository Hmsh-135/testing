import { useEffect, useState } from 'react';
import { Combobox } from './Combobox';
import { COUNTRY_LIST, findCountry, loadRegions, type LocationValue } from '../lib/locations';

const COUNTRY_NAMES = COUNTRY_LIST.map((c) => c.name);

interface Props {
  /** Prefix for the three field ids (`${idPrefix}-country` …). */
  idPrefix: string;
  value: LocationValue;
  onChange: (next: LocationValue) => void;
  errors?: Partial<Record<keyof LocationValue, string>>;
  required?: Partial<Record<keyof LocationValue, boolean>>;
  /** Hide the city field when a form only needs country and region. */
  showCity?: boolean;
  cityLabel?: string;
  cityHint?: string;
  disabled?: boolean;
  /** Grid columns on wide screens (fields always stack on phones). */
  columns?: 1 | 2 | 3;
}

/**
 * Country → state/region → city, used wherever an address or a place is entered.
 * Country and region are searchable dropdowns from ISO 3166 data, so values are
 * consistent across profiles, jobs and companies; the city stays free text.
 * Changing the country clears a region that does not belong to it.
 */
export function LocationFields({
  idPrefix,
  value,
  onChange,
  errors = {},
  required = {},
  showCity = true,
  cityLabel = 'City',
  cityHint,
  disabled,
  columns = 3,
}: Props) {
  const country = findCountry(value.country);
  const [regions, setRegions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setFailed(false);
    if (!country?.regionLabel) {
      setRegions([]);
      return;
    }
    setLoading(true);
    loadRegions(country.code)
      .then((list) => { if (alive) setRegions(list); })
      .catch(() => { if (alive) { setRegions([]); setFailed(true); } })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [country?.code, country?.regionLabel]);

  const regionLabel = country?.regionLabel ?? 'State / region';
  // Free text when the country has no list, or the list could not be downloaded.
  const regionFree = !country?.regionLabel || failed;
  const grid = columns === 1 ? '' : columns === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3';

  const label = (text: string, key: keyof LocationValue) => (
    <label htmlFor={`${idPrefix}-${key}`} className="mb-1.5 block text-sm font-medium text-ink">
      {text}
      {required[key] ? <span className="text-danger" aria-hidden="true"> *</span> : <span className="font-normal text-muted"> (optional)</span>}
    </label>
  );
  const err = (key: keyof LocationValue) =>
    errors[key] ? <p id={`${idPrefix}-${key}-error`} className="mt-1 text-xs font-medium text-danger" role="alert">{errors[key]}</p> : null;

  return (
    <div className={`location-fields grid gap-4 ${grid}`}>
      <div className="min-w-0">
        {label('Country', 'country')}
        <Combobox
          id={`${idPrefix}-country`}
          value={country?.name ?? value.country}
          options={COUNTRY_NAMES}
          placeholder="Search countries"
          autoComplete="country-name"
          disabled={disabled}
          invalid={Boolean(errors.country)}
          describedBy={errors.country ? `${idPrefix}-country-error` : undefined}
          onChange={(name) => {
            const next = findCountry(name);
            const sameCountry = next?.code && next.code === country?.code;
            onChange({ ...value, country: next?.name ?? name, state: sameCountry ? value.state : '' });
          }}
        />
        {err('country')}
      </div>

      <div className="min-w-0">
        {label(regionLabel, 'state')}
        <Combobox
          id={`${idPrefix}-state`}
          value={value.state}
          options={regions}
          loading={loading}
          allowCustom={regionFree}
          placeholder={!value.country ? 'Choose a country first' : regionFree ? `Type the ${regionLabel.toLowerCase()}` : `Search ${regionLabel.toLowerCase()}`}
          autoComplete="address-level1"
          disabled={disabled || !value.country}
          invalid={Boolean(errors.state)}
          describedBy={errors.state ? `${idPrefix}-state-error` : failed ? `${idPrefix}-state-note` : undefined}
          emptyText={`No ${regionLabel.toLowerCase()} matches`}
          onChange={(state) => onChange({ ...value, state })}
        />
        {failed && <p id={`${idPrefix}-state-note`} className="mt-1 text-xs text-muted">The list could not be loaded, so you can type it.</p>}
        {err('state')}
      </div>

      {showCity && (
        <div className="min-w-0">
          {label(cityLabel, 'city')}
          <input
            id={`${idPrefix}-city`}
            className="input"
            autoComplete="address-level2"
            maxLength={120}
            disabled={disabled}
            value={value.city}
            aria-invalid={Boolean(errors.city) || undefined}
            aria-describedby={errors.city ? `${idPrefix}-city-error` : cityHint ? `${idPrefix}-city-hint` : undefined}
            onChange={(e) => onChange({ ...value, city: e.target.value })}
          />
          {cityHint && !errors.city && <p id={`${idPrefix}-city-hint`} className="mt-1 text-xs text-muted">{cityHint}</p>}
          {err('city')}
        </div>
      )}
    </div>
  );
}
