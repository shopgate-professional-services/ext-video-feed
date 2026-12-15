import {
  useEffect, useLayoutEffect, useMemo, type RefObject,
} from 'react';
import { makeStyles } from '@shopgate/engage/styles';
import {
  getProductSearchParamsFromProductsInputConfig,
  type ProductsWidgetInputConfig,
} from '@shopgate/engage/page/helpers';
import { useWidgetProducts, type UseWidgetProductsOptions } from '@shopgate/engage/page/hooks';
import { MAX_PRODUCTS } from '../../../constants';
import ProductCard from './ProductCard';
import type { FeedProduct } from '../types';

interface ProductCardsProps {
  cardsRef: RefObject<HTMLDivElement>;
  /** Remembers the card in front while the app runs. */
  positionKey: string;
  products?: Partial<ProductsWidgetInputConfig> | null;
  onChange: (products: FeedProduct[]) => void;
  onOpen: (product: FeedProduct, method: 'tap' | 'cart') => void;
}

const positions = new Map<string, number>();

const useStyles = makeStyles({ name: 'VideoFeedProductCards' })(theme => ({
  root: {
    display: 'flex',
    gap: theme.spacing(1),
    padding: theme.spacing(0, 2),
    overflowX: 'auto',
    overscrollBehaviorX: 'contain',
    scrollSnapType: 'x mandatory',
    scrollPadding: theme.spacing(0, 2),
    scrollbarWidth: 'none',
    touchAction: 'pan-x pan-y',
    pointerEvents: 'auto',
    '&::-webkit-scrollbar': {
      display: 'none',
    },
  },
}));

/**
 * The products of a video, next to each other.
 * @returns The cards.
 */
const ProductCards = ({
  cardsRef, positionKey, products: productsConfig, onChange, onOpen,
}: ProductCardsProps) => {
  const { classes, cx } = useStyles();
  const { productsSearchType, productsSearchValue } = useMemo(
    () => getProductSearchParamsFromProductsInputConfig(productsConfig ?? undefined),
    [productsConfig]
  );
  const { results } = useWidgetProducts({
    type: productsSearchType,
    value: productsSearchValue,
    limit: MAX_PRODUCTS,
  } as UseWidgetProductsOptions);
  const products = results as FeedProduct[];
  const productIds = products.map(({ id }) => id).join();

  useEffect(() => {
    onChange(products);
    // The list is new with every render, its ids tell whether it changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onChange, productIds]);

  useLayoutEffect(() => {
    cardsRef.current?.scrollTo(positions.get(positionKey) ?? 0, 0);
  }, [cardsRef, positionKey, productIds]);

  if (!products.length) {
    return null;
  }

  return (
    <div
      ref={cardsRef}
      className={cx(classes.root, 'video-feed__products')}
      onScroll={({ currentTarget }) => positions.set(positionKey, currentTarget.scrollLeft)}
    >
      {products.map(product => (
        <ProductCard key={product.id} product={product} onOpen={onOpen} />
      ))}
    </div>
  );
};

export default ProductCards;
