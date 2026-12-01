import Details from "./components/Details";
import Gallery from "./components/Gallery";
import Reviews from "./components/Reviews";
import SizePicker from "./components/SizePicker";
import Stars from "./components/Stars";
import { photos, ratingSummary, sampleReviews } from "./lib/content";
import { applyStock, product, sizes } from "./lib/sizes";
import { getStock } from "./lib/stock-source";

export default async function Page() {
  // Stock for the first render. The size picker then keeps it current.
  const initialSizes = applyStock(sizes, await getStock());
  const rating = ratingSummary(sampleReviews.distribution);

  return (
    <main className="pdp">
      <Gallery photos={photos} />

      {/* Every line above the size grid has a fixed height, so the grid's top
          edge is known before anything loads (456 px on a 375 px wide phone). */}
      <div className="buy">
        <div className="content">
          <p className="eyebrow">Men&apos;s Road Running Shoes</p>
          <div className="title-row">
            <h1 className="title">{product.name}</h1>
            <p className="price" data-testid="price">
              ${product.price.toFixed(0)}
            </p>
          </div>
          <a
            className="rating"
            href="#reviews"
            aria-label={`Sample rating ${rating.average.toFixed(1)} out of 5 from ${rating.count} sample reviews. Go to reviews.`}
          >
            <Stars value={rating.average} />
            <b aria-hidden="true">{rating.average.toFixed(1)}</b>
            <span className="rating__count" aria-hidden="true">
              {rating.count} reviews
            </span>
            <span className="pill" aria-hidden="true">
              Sample
            </span>
          </a>
          <p className="meta">
            <span className="swatch" aria-hidden="true" />
            <span>{product.colorway}</span>
            <span className="sep" aria-hidden="true">
              |
            </span>
            <span className="sku">{product.styleCode}</span>
          </p>

          <SizePicker sizes={initialSizes} productName={product.name} price={product.price} />
        </div>
      </div>

      <Details />
      <Reviews />
    </main>
  );
}
