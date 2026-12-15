import { useSelector } from 'react-redux';
import { makeStyles } from '@shopgate/engage/styles';
import { i18n } from '@shopgate/engage/core/helpers';
import { FavoritesButton } from '@shopgate/engage/components';
import { isRelativeProductOnList } from '@shopgate/engage/favorites';
import { ProductCardAddToCart, ProductGridPrice, ProductImage } from '@shopgate/engage/product';
import { session } from '../../../tracking/session';
import type { FeedProduct } from '../types';

interface ProductCardProps {
  product: FeedProduct;
  onOpen: (product: FeedProduct, method: 'tap' | 'cart') => void;
}

const useStyles = makeStyles({ name: 'VideoFeedProductCard' })(theme => ({
  root: {
    flex: 'none',
    display: 'flex',
    alignItems: 'center',
    width: `calc(100% - ${theme.spacing(5.5)}px)`,
    minHeight: 76,
    paddingRight: theme.spacing(1.5),
    gap: theme.spacing(0.75),
    borderRadius: theme.shape.borderRadius,
    background: theme.palette.background.surface,
    color: theme.palette.text.primary,
    scrollSnapAlign: 'start',
    '& .engage__icon-button': {
      '--icon-button-background': 'transparent',
      '--icon-button-color': theme.palette.text.primary,
    },
    '&:only-child': {
      width: '100%',
    },
  },
  open: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1.25),
    padding: theme.spacing(1),
    textAlign: 'left',
  },
  image: {
    flex: 'none',
    width: 60,
    overflow: 'hidden',
    borderRadius: theme.shape.borderRadius,
  },
  texts: {
    minWidth: 0,
  },
  name: {
    display: '-webkit-box',
    WebkitBoxOrient: 'vertical',
    WebkitLineClamp: 2,
    overflow: 'hidden',
    fontSize: 14,
    lineHeight: 1.25,
    overflowWrap: 'anywhere',
  },
  price: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: theme.spacing(0.75),
    fontSize: 14,
  },
}));

/**
 * A product of the video: a tap opens its page, the buttons save it and add it to the cart.
 * @returns The card.
 */
const ProductCard = ({ product, onOpen }: ProductCardProps) => {
  const { classes, cx } = useStyles();
  const {
    id, name, price, stock, flags,
  } = product;
  const isFavorite = useSelector((state: unknown) => (
    !!isRelativeProductOnList(state, { productId: id })
  ));
  const isSoldOut = stock?.orderable === false && !flags?.hasVariants && !flags?.hasOptions;

  return (
    <div className={cx(classes.root, 'video-feed__product')} data-product-id={id}>
      <button
        type="button"
        className={cx(classes.open, 'video-feed__product-link')}
        onClick={() => onOpen(product, 'tap')}
      >
        <span className={classes.image}>
          <ProductImage
            src={product.featuredImageBaseUrl || product.featuredImageUrl || null}
            context="list"
            alt=""
          />
        </span>
        <span className={classes.texts}>
          <span className={cx(classes.name, 'video-feed__product-name')}>{name}</span>
          <span className={cx(classes.price, 'video-feed__product-price')}>
            {price ? <ProductGridPrice product={product} /> : null}
            {isSoldOut ? i18n.text('videoFeed.sold_out') : null}
          </span>
        </span>
      </button>
      <div
        onClickCapture={() => {
          session.swiped = null;
        }}
      >
        <FavoritesButton active={isFavorite} productId={id} removeWithRelatives />
      </div>
      <div
        onClickCapture={(event) => {
          if (flags?.hasOptions) {
            event.stopPropagation();
            onOpen(product, 'cart');
          }
        }}
      >
        <ProductCardAddToCart productId={id} />
      </div>
    </div>
  );
};

export default ProductCard;
