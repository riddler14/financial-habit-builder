import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import QuickAddFab from '../QuickAddFab';
import { describe, it, expect, vi } from 'vitest';

// Mock API to prevent network calls during tests
vi.mock('../../lib/api', () => ({
  default: { post: vi.fn().mockResolvedValue({ data: { _id: '123' } }) }
}));

const renderWithRouter = (ui) => 
  render(<MemoryRouter>{ui}</MemoryRouter>);

describe('QuickAddFab', () => {
  it('renders FAB button initially', () => {
    renderWithRouter(<QuickAddFab />);
    expect(screen.getByRole('button', { name: /quick add expense/i })).toBeInTheDocument();
  });

  it('opens modal when FAB is clicked', async () => {
    const user = userEvent.setup();
    renderWithRouter(<QuickAddFab />);
    
    await user.click(screen.getByRole('button', { name: /quick add expense/i }));
    
    await waitFor(() => {
      expect(screen.getByText(/Quick Expense/i)).toBeInTheDocument();
    });
  });

  it('closes modal when backdrop is clicked', async () => {
    const user = userEvent.setup();
    renderWithRouter(<QuickAddFab />);
    
    // Open modal first
    await user.click(screen.getByRole('button', { name: /quick add expense/i }));
    await waitFor(() => {
      expect(screen.getByText(/Quick Expense/i)).toBeInTheDocument();
    });
    
    // ✅ Use data-testid to reliably find backdrop
    const backdrop = screen.getByTestId('modal-backdrop');
    await user.click(backdrop);
    
    await waitFor(() => {
      expect(screen.queryByText(/Quick Expense/i)).not.toBeInTheDocument();
    });
  });
});