import { describe, expect, it } from 'vitest';
import { CONSENT_V, consentOk } from '../Consentimento';

describe('consentimento (consentOk igual ao original)', () => {
  it('pede de novo quando a versão é antiga ou não há registro', () => {
    expect(CONSENT_V).toBe(2);
    expect(consentOk(null)).toBe(false);
    expect(consentOk({})).toBe(false);
    expect(consentOk({ v: 1 })).toBe(false);
    expect(consentOk({ v: '2' })).toBe(true);
    expect(consentOk({ v: 3, em: 'x' })).toBe(true);
  });
});
