import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Switch } from '@/components/ui/Switch';

it('toggles from the keyboard and ignores clicks while disabled', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  const { rerender } = render(<Switch label="Enabled" checked={false} onChange={onChange} />);
  const control = screen.getByRole('switch', { name: 'Enabled' });
  await user.tab();
  expect(control).toHaveFocus();
  await user.keyboard(' ');
  expect(onChange).toHaveBeenCalledWith(true);
  rerender(<Switch label="Enabled" checked disabled onChange={onChange} />);
  expect(control).toHaveAttribute('aria-checked', 'true');
  await user.click(control);
  expect(onChange).toHaveBeenCalledTimes(1);
});
