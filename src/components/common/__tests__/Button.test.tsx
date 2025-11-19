import React from 'react';
import { View, fireEvent, render } from '@/test/utils';
import { Button } from '../Button';

describe('Button Component', () => {
  const mockOnPress = jest.fn();

  beforeEach(() => {
    mockOnPress.mockClear();
  });

  it('renders correctly with title', () => {
    const { getByText } = render(
      <Button title="Test Button" onPress={mockOnPress} />
    );

    expect(getByText('Test Button')).toBeTruthy();
  });

  it('calls onPress when pressed', () => {
    const { getByText } = render(
      <Button title="Test Button" onPress={mockOnPress} />
    );

    const button = getByText('Test Button');
    fireEvent.press(button);

    expect(mockOnPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', () => {
    const { getByText } = render(
      <Button title="Test Button" onPress={mockOnPress} disabled />
    );

    const button = getByText('Test Button');
    fireEvent.press(button);

    expect(mockOnPress).not.toHaveBeenCalled();
  });

  it('renders with loading state', () => {
    const { getByTestId } = render(
      <Button title="Test Button" onPress={mockOnPress} loading />
    );

    expect(getByTestId('activity-indicator')).toBeTruthy();
  });

  it('renders with variant outline', () => {
    const { getByText } = render(
      <Button title="Test Button" onPress={mockOnPress} variant="outline" />
    );

    expect(getByText('Test Button')).toBeTruthy();
  });

  it('renders with icon', () => {
    const { getByTestId } = render(
      <Button 
        title="Test Button" 
        onPress={mockOnPress}
        icon={<View testID="test-icon" />}
      />
    );

    expect(getByTestId('test-icon')).toBeTruthy();
  });

  it('applies custom styles', () => {
    const customStyle = { backgroundColor: 'red' };
    const { getByText } = render(
      <Button 
        title="Test Button" 
        onPress={mockOnPress}
        style={customStyle}
      />
    );

    const button = getByText('Test Button');
    expect(button).toBeTruthy();
  });

  it('has proper accessibility attributes', () => {
    const { getByRole } = render(
      <Button 
        title="Test Button" 
        onPress={mockOnPress}
        accessibilityLabel="Custom accessibility label"
      />
    );

    const button = getByRole('button');
    expect(button).toBeTruthy();
  });

  it('renders correctly with snapshot', () => {
    const { toJSON } = render(
      <Button title="Test Button" onPress={mockOnPress} />
    );

    expect(toJSON()).toMatchSnapshot();
  });
});