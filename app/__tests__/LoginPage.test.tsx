import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import LoginPage from '../login/page';
import { ApiError, apiClient } from '@/services/apiClient';
import { errorMessage } from '@/lib/errorMessage';

vi.mock('@/components/ui/ThemeToggle', () => ({ ThemeToggle: () => null }));
vi.mock('@/services/apiClient', async (original) => ({
  ...(await original<typeof import('@/services/apiClient')>()),
  apiClient: vi.fn(),
}));

afterEach(() => vi.clearAllMocks());

function submitPassword() {
  fireEvent.change(screen.getByLabelText('Administrator Email'), {
    target: { value: 'admin@example.test' },
  });
  fireEvent.change(screen.getByLabelText('Security Password'), {
    target: { value: 'SyntheticPassword123!' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
}

describe('administrator sign-in', () => {
  it('requires both credentials', () => {
    render(<LoginPage />);
    expect(
      screen.getByRole('heading', { name: 'HealthDastaan Administration' })
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Administrator Email')).toBeRequired();
    expect(screen.getByLabelText('Security Password')).toBeRequired();
  });

  it('advances an enrolled administrator to the authenticator challenge', async () => {
    vi.mocked(apiClient).mockResolvedValueOnce({ mfaRequired: true, enrolled: true });
    render(<LoginPage />);
    submitPassword();
    expect(await screen.findByLabelText('Authenticator code')).toBeRequired();
    expect(screen.queryByLabelText('Security Password')).toBeNull();
  });

  it('renders the localized wrong-portal message', async () => {
    vi.mocked(apiClient).mockRejectedValueOnce(new ApiError(errorMessage('WRONG_PORTAL'), 403));
    render(<LoginPage />);
    submitPassword();
    expect(await screen.findByRole('alert')).toHaveTextContent(errorMessage('WRONG_PORTAL'));
  });

  it('shows a success message when MFA verification completes', async () => {
    vi.mocked(apiClient)
      .mockResolvedValueOnce({ mfaRequired: true, enrolled: true })
      .mockResolvedValueOnce({ user: { id: 'admin-1', role: 'super_admin' } });
    render(<LoginPage />);
    submitPassword();
    const codeInput = await screen.findByLabelText('Authenticator code');
    fireEvent.change(codeInput, { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify code' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Signed in successfully. Opening admin console...'
    );
  });
});
