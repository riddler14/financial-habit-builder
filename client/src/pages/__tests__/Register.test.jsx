import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import api from '../../lib/api';
import { AuthProvider } from '../../context/AuthContext';
import { ThemeProvider } from '../../context/ThemeContext';
import Register from '../Register';

describe('Register', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('submits registration and advances to OTP verification', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.onrender.com');
    vi.spyOn(api, 'get').mockResolvedValue({ data: { user: null } });
    const post = vi.spyOn(api, 'post').mockResolvedValue({
      data: { message: 'Registration successful' },
    });

    render(
      <ThemeProvider>
        <MemoryRouter>
          <AuthProvider>
            <Register />
          </AuthProvider>
        </MemoryRouter>
      </ThemeProvider>,
    );

    await waitFor(() => expect(screen.getByLabelText('Full Name')).toBeInTheDocument());
    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Test User' } });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'TestPassword123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    await waitFor(() => expect(screen.getByText('Enter Verification Code')).toBeInTheDocument());
    expect(post).toHaveBeenCalledWith('/auth/register', {
      name: 'Test User',
      email: 'test@example.com',
      password: 'TestPassword123',
    });
  });
});
