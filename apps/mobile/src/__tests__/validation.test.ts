import {
  validateLoginForm,
  validateRegisterForm,
  validateResetEmail,
} from '../utils/validation';

describe('validation utilities', () => {
  describe('validateLoginForm', () => {
    it('rejects empty email and password fields', () => {
      const errors = validateLoginForm('', '');
      expect(errors.email).toBe('Email address is required.');
      expect(errors.password).toBe('Password is required.');
    });

    it('rejects invalid email format', () => {
      const errors = validateLoginForm('not-an-email', 'secret123');
      expect(errors.email).toBe('Please enter a valid email address.');
      expect(errors.password).toBeUndefined();
    });

    it('passes for valid email and non-empty password', () => {
      const errors = validateLoginForm('customer@aquapure.in', 'secret123');
      expect(errors).toEqual({});
    });
  });

  describe('validateRegisterForm', () => {
    it('rejects empty required fields', () => {
      const errors = validateRegisterForm('', '', '', '');
      expect(errors.name).toBe('Full name is required.');
      expect(errors.email).toBe('Email address is required.');
      expect(errors.password).toBe('Password is required.');
      expect(errors.confirmPassword).toBe('Please confirm your password.');
    });

    it('enforces Firebase minimum 6-character password', () => {
      const errors = validateRegisterForm(
        'Aarav Sharma',
        'aarav@example.com',
        '12345',
        '12345'
      );
      expect(errors.password).toBe('Password must be at least 6 characters.');
    });

    it('rejects mismatched confirm password', () => {
      const errors = validateRegisterForm(
        'Aarav Sharma',
        'aarav@example.com',
        'secret123',
        'different123'
      );
      expect(errors.confirmPassword).toBe('Passwords do not match.');
    });

    it('passes for valid registration fields', () => {
      const errors = validateRegisterForm(
        'Aarav Sharma',
        'aarav@example.com',
        'secret123',
        'secret123'
      );
      expect(errors).toEqual({});
    });
  });

  describe('validateResetEmail', () => {
    it('rejects empty and invalid email', () => {
      expect(validateResetEmail('')).toBe('Email address is required.');
      expect(validateResetEmail('bad@email')).toBe('Please enter a valid email address.');
    });

    it('returns null for valid email', () => {
      expect(validateResetEmail('user@example.com')).toBeNull();
    });
  });
});
