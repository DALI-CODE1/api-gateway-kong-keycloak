import { calculateAge } from './age';

describe('calculateAge Unit Tests', () => {
  
  test('should correctly calculate age when birthday has already passed this year', () => {
    const birthDate = '2000-01-01';
    const age = calculateAge(birthDate);
    expect(age).toBe(26);
  });

  test('should correctly calculate age when birthday has NOT occurred yet this year', () => {
    const birthDate = '2000-12-31';
    const age = calculateAge(birthDate);
    expect(age).toBe(25);
  });

  test('should throw an error for an invalid date string', () => {
    expect(() => calculateAge('invalid-date-string')).toThrow("Invalid birth date provided");
  });

});