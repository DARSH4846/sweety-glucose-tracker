import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import ReadingForm from '../components/ReadingForm';
import { readingsApi } from '../api/client';
import { getTodayDate } from '../utils/dateHelpers';

vi.mock('../api/client', () => ({
  readingsApi: {
    create: vi.fn(),
    update: vi.fn(),
  },
}));

describe('ReadingForm validation and submission', () => {
  const today = getTodayDate();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('shows error when glucose value is empty', () => {
    render(<ReadingForm selectedDate={today} onSaved={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Save Reading' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
  });

  test('shows error for out-of-range or decimal glucose values', () => {
    render(<ReadingForm selectedDate={today} onSaved={vi.fn()} />);
    const input = screen.getByLabelText('Glucose Value (mg/dl)');

    for (const invalid of ['39', '601', '120.5']) {
      fireEvent.change(input, { target: { value: invalid } });
      fireEvent.click(screen.getByRole('button', { name: 'Save Reading' }));
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Value must be between 40 and 600 mg/dl.'
      );
    }
  });

  test('shows error when date is in the future', () => {
    render(<ReadingForm selectedDate={today} onSaved={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2099-01-01' } });
    fireEvent.change(screen.getByLabelText('Glucose Value (mg/dl)'), {
      target: { value: '120' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Reading' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.');
  });

  test('submits valid reading and displays API duplicate-slot error cleanly', async () => {
    const onSaved = vi.fn();
    readingsApi.create.mockResolvedValueOnce({ reading: { id: 1 } });

    render(<ReadingForm selectedDate={today} onSaved={onSaved} />);

    fireEvent.change(screen.getByLabelText('Slot'), { target: { value: 'After lunch' } });
    fireEvent.change(screen.getByLabelText('Glucose Value (mg/dl)'), {
      target: { value: '145' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Reading' }));

    await waitFor(() => {
      expect(readingsApi.create).toHaveBeenCalledWith({
        date: today,
        slot: 'After lunch',
        value: 145,
      });
      expect(onSaved).toHaveBeenCalledWith(today);
    });

    readingsApi.create.mockRejectedValueOnce(
      new Error('You already have an After lunch reading for this date.')
    );
    fireEvent.change(screen.getByLabelText('Glucose Value (mg/dl)'), {
      target: { value: '150' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Reading' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
  });
});

