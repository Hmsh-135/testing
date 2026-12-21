import { describe, expect, it } from 'vitest';
import { COUNTRY_LIST, filterOptions, findCountry, foldText, formatLocation, parseLocation } from './locations';

describe('country data', () => {
  it('lists every ISO country once, with India using its states and union territories label', () => {
    expect(COUNTRY_LIST.length).toBeGreaterThan(240);
    expect(new Set(COUNTRY_LIST.map((c) => c.code)).size).toBe(COUNTRY_LIST.length);
    expect(findCountry('India')?.regionLabel).toBe('State / union territory');
  });
  it('finds countries by name, code or common alias, ignoring case and accents', () => {
    expect(findCountry('india')?.code).toBe('IN');
    expect(findCountry('IN')?.name).toBe('India');
    expect(findCountry('USA')?.name).toBe('United States');
    expect(findCountry('uk')?.code).toBe('GB');
    expect(findCountry('Cote d’Ivoire')?.code ?? findCountry('Côte d’Ivoire')?.code).toBe('CI');
    expect(findCountry('Atlantis')).toBeNull();
    expect(findCountry('')).toBeNull();
  });
});

describe('location text', () => {
  it('formats city, state and country, skipping blanks', () => {
    expect(formatLocation({ city: 'Pune', state: 'Maharashtra', country: 'India' })).toBe('Pune, Maharashtra, India');
    expect(formatLocation({ city: '', state: '', country: 'India' })).toBe('India');
  });
  it('splits saved text back into parts without losing anything', () => {
    expect(parseLocation('Pune, Maharashtra, India')).toEqual({ city: 'Pune', state: 'Maharashtra', country: 'India' });
    expect(parseLocation('Bengaluru, India')).toEqual({ city: 'Bengaluru', state: '', country: 'India' });
    expect(parseLocation('Somewhere near the lake')).toEqual({ city: 'Somewhere near the lake', state: '', country: '' });
    expect(parseLocation('Navi Mumbai, Thane, Maharashtra, USA')).toEqual({ city: 'Navi Mumbai, Thane', state: 'Maharashtra', country: 'United States' });
    expect(parseLocation(null)).toEqual({ city: '', state: '', country: '' });
  });
});

describe('option search', () => {
  const states = ['Andhra Pradesh', 'Arunachal Pradesh', 'Madhya Pradesh', 'Maharashtra', 'Uttar Pradesh', 'Tamil Nadu'];
  it('matches every typed word and puts prefix matches first', () => {
    expect(filterOptions(states, 'mah')).toEqual(['Maharashtra']);
    expect(filterOptions(states, 'pradesh')[0]).toBe('Andhra Pradesh');
    expect(filterOptions(states, 'tamil  nadu')).toEqual(['Tamil Nadu']);
    expect(filterOptions(states, '')).toHaveLength(states.length);
  });
  it('puts the country that starts with the text before ones that only contain it', () => {
    const countries = ['British Indian Ocean Territory', 'India', 'Indonesia'];
    expect(filterOptions(countries, 'ind')).toEqual(['India', 'Indonesia', 'British Indian Ocean Territory']);
    expect(filterOptions(countries, 'india')[0]).toBe('India');
  });
  it('folds accents and symbols', () => {
    expect(foldText('Åland & Co.')).toBe('aland and co');
  });
});
