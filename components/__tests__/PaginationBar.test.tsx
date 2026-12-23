import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PaginationBar } from '@/components/ui/PaginationBar';

describe('PaginationBar', () => {
  it('renders range summary, page info, and triggers page/limit callbacks', () => {
    const onPageChange = vi.fn();
    const onLimitChange = vi.fn();

    render(
      <PaginationBar
        page={2}
        limit={20}
        total={135}
        totalPages={7}
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
      />
    );

    expect(screen.getByText('21')).toBeInTheDocument();
    expect(screen.getByText('40')).toBeInTheDocument();
    expect(screen.getByText('135')).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 7')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Previous/i }));
    expect(onPageChange).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(onPageChange).toHaveBeenCalledWith(3);

    fireEvent.change(screen.getByLabelText('Rows per page'), { target: { value: '50' } });
    expect(onLimitChange).toHaveBeenCalledWith(50);
  });

  it('disables Previous on first page and Next on last page', () => {
    render(<PaginationBar page={1} limit={20} total={0} totalPages={0} onPageChange={() => {}} />);

    expect(screen.getByRole('button', { name: /Previous/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Next/i })).toBeDisabled();
  });
});
