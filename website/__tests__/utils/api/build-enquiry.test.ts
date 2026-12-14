import { describe, it, expect } from 'vitest';
import { enquiryText, parseEnquiry } from '../../../utils/api/build-enquiry';

const good = { kind: 'intake', name: ' Elena ', email: 'elena@rostova.example', message: 'A clinic intake.' };

describe('parseEnquiry', () => {
  it('accepts a complete enquiry and trims it', () => {
    expect(parseEnquiry(good)).toEqual({ ...good, name: 'Elena' });
  });

  it('rejects a missing name, a bad email or an unknown kind', () => {
    expect(parseEnquiry({ ...good, name: '  ' })).toBeNull();
    expect(parseEnquiry({ ...good, email: 'elena@' })).toBeNull();
    expect(parseEnquiry({ ...good, kind: 'spam' })).toBeNull();
    expect(parseEnquiry(null)).toBeNull();
  });

  it('caps long fields', () => {
    expect(parseEnquiry({ ...good, message: 'x'.repeat(5000) })!.message).toHaveLength(4000);
  });
});

describe('enquiryText', () => {
  it('lists every answer', () => {
    expect(enquiryText(parseEnquiry(good)!)).toContain('Email: elena@rostova.example');
  });
});
