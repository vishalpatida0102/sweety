import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { ApiError } from '../api/client';
import ReadingForm from './ReadingForm';

const TODAY = '2026-10-15';

function setup(props = {}) {
  const onSubmit = props.onSubmit || vi.fn().mockResolvedValue(undefined);
  const user = userEvent.setup();
  render(<ReadingForm today={TODAY} onSubmit={onSubmit} {...props} />);
  return {
    user,
    onSubmit,
    value: screen.getByLabelText(/glucose/i),
    date: screen.getByLabelText(/date/i),
    slot: screen.getByLabelText(/time slot/i),
    submit: screen.getByRole('button', { name: /add reading/i }),
  };
}

describe('ReadingForm', () => {
  test('shows an error when the value is empty', async () => {
    const { user, submit, onSubmit } = setup();
    await user.click(submit);
    expect(await screen.findByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test.each(['39', '601'])('shows a range error for %s', async (input) => {
    const { user, value, submit, onSubmit } = setup();
    await user.type(value, input);
    await user.click(submit);
    expect(await screen.findByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('rejects decimal values', async () => {
    const { user, value, submit } = setup();
    await user.type(value, '120.5');
    await user.click(submit);
    expect(await screen.findByText(/whole number/i)).toBeInTheDocument();
  });

  test('shows an error for a future date', async () => {
    const { user, value, date, submit, onSubmit } = setup();
    await user.clear(date);
    await user.type(date, '2026-10-16');
    await user.type(value, '120');
    await user.click(submit);
    expect(await screen.findByText('Date cannot be in the future.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('submits a valid reading as numbers and clears the value', async () => {
    const { user, value, slot, submit, onSubmit } = setup();
    await user.selectOptions(slot, 'after_lunch');
    await user.type(value, '135');
    await user.click(submit);

    expect(onSubmit).toHaveBeenCalledWith({ date: TODAY, slot: 'after_lunch', value: 135 });
    expect(value).toHaveValue(null);
  });

  test('shows the server message for rules only the server knows', async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new ApiError(409, 'You already have an After lunch reading for this date.'));
    const { user, value, slot, submit } = setup({ onSubmit });
    await user.selectOptions(slot, 'after_lunch');
    await user.type(value, '135');
    await user.click(submit);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
    // The typed value is kept so the user can fix the slot and try again.
    expect(value).toHaveValue(135);
  });

  test('pre-fills the form when editing', () => {
    render(
      <ReadingForm
        today={TODAY}
        reading={{ id: 1, date: '2026-10-10', slot: 'after_dinner', value: 160 }}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByLabelText(/glucose/i)).toHaveValue(160);
    expect(screen.getByLabelText(/time slot/i)).toHaveValue('after_dinner');
    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
  });
});
