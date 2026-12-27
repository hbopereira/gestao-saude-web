import { temAlergia } from './alergia';

describe('temAlergia', () => {
  it('só marca o que está claro', () => {
    expect(temAlergia('Dipirona')).toBe(true);
    expect(temAlergia('Nega')).toBe(false);
    expect(temAlergia('não')).toBe(false);
    expect(temAlergia('Não sabe')).toBeNull();
    expect(temAlergia('Nega, exceto dipirona')).toBeNull();
    expect(temAlergia(null)).toBeNull();
  });
});
