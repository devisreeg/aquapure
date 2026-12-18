import { fireEvent, render } from '@testing-library/react-native';
import { ProductImage } from '../components/ProductImage';

jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    Ionicons: ({ name }: { name: string }) => React.createElement(Text, null, name),
  };
});

describe('ProductImage', () => {
  it('renders category fallback icon when imageUrl is empty', () => {
    const { getByText, queryByLabelText } = render(
      <ProductImage imageUrl="" category="RO" size="hero" />
    );

    expect(queryByLabelText('RO product image')).toBeNull();
    expect(getByText('water')).toBeTruthy();
    expect(getByText('RO')).toBeTruthy();
  });

  it('renders Image when valid HTTPS imageUrl is provided and falls back on error', () => {
    const { getByLabelText, getByText, queryByLabelText } = render(
      <ProductImage
        imageUrl="https://example.com/aqp-ro-01.jpg"
        category="UV"
        size="card"
      />
    );

    const img = getByLabelText('UV product image');
    expect(img.props.source).toEqual({ uri: 'https://example.com/aqp-ro-01.jpg' });

    fireEvent(img, 'error');
    expect(queryByLabelText('UV product image')).toBeNull();
    expect(getByText('sunny-outline')).toBeTruthy();
  });
});
