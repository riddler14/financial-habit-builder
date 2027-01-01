import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import api from '../../lib/api';
import { AuthProvider, useAuth } from '../AuthContext';

function AuthProbe() {
  const { user, loading, login } = useAuth();

  return (
    <>
      <span>{loading ? 'Loading' : user?.email || 'Logged out'}</span>
      <button onClick={() => login({ email: 'test@example.com', password: 'password' })}>
        Log in
      </button>
    </>
  );
}

function renderAuthProvider() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('AuthProvider', () => {
  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('persists the login token and restores the user after remount', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.onrender.com');
    vi.spyOn(api, 'get').mockResolvedValue({ data: { user: null } });
    vi.spyOn(api, 'post').mockResolvedValue({
      data: {
        token: 'session-token',
        user: { id: 'user-1', email: 'test@example.com', role: 'user' },
      },
    });

    const firstRender = renderAuthProvider();
    await waitFor(() => expect(screen.getByText('Logged out')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));

    await waitFor(() => expect(screen.getByText('test@example.com')).toBeInTheDocument());
    expect(sessionStorage.getItem('_auth_token')).toBe('session-token');

    firstRender.unmount();
    vi.mocked(api.get).mockResolvedValue({
      data: { user: { id: 'user-1', email: 'test@example.com', role: 'user' } },
    });

    renderAuthProvider();

    await waitFor(() => expect(screen.getByText('test@example.com')).toBeInTheDocument());
    expect(api.get).toHaveBeenCalledWith('/auth/me');
  });

  it('clears a revoked token when restoring the session', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.onrender.com');
    sessionStorage.setItem('_auth_token', 'revoked-token');
    vi.spyOn(api, 'get').mockRejectedValue({ response: { status: 401 } });

    renderAuthProvider();

    await waitFor(() => expect(screen.getByText('Logged out')).toBeInTheDocument());
    expect(sessionStorage.getItem('_auth_token')).toBeNull();
  });
});
