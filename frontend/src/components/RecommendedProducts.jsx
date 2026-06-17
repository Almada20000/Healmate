import { ArrowUpRight, CheckCircle2, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";

export default function RecommendedProducts({ recommendations }) {
  if (!recommendations.length) return null;

  return (
    <section className="card recommendations-panel" aria-labelledby="recommendations-heading">
      <div className="recommendations-header">
        <div>
          <p className="eyebrow">Product recommendations</p>
          <h2 id="recommendations-heading">
            <ShoppingBag size={19} /> Matched to today's health data
          </h2>
          <p className="recommendations-copy">
            Practical wellness gear ranked by the habits that need the most support right now.
          </p>
        </div>
        <div className="recommendation-summary" aria-label={`${recommendations.length} recommendations available`}>
          <Sparkles size={18} />
          <strong>{recommendations.length}</strong>
          <span>smart picks</span>
        </div>
      </div>

      <div className="recommendation-grid">
        {recommendations.map((product) => (
          <article className="recommendation-card" key={product.name}>
            <div className="recommendation-card-top">
              <div>
                <span className="recommendation-category">{product.category}</span>
                <h3>{product.name}</h3>
              </div>
              <div className="fit-score" aria-label={`${product.fitScore}% fit score`}>
                <strong>{product.fitScore}</strong>
                <span>% fit</span>
              </div>
            </div>

            <p className="recommendation-reason">{product.reason}</p>

            <div className="recommendation-meta">
              <span><ShieldCheck size={15} /> {product.priority} priority</span>
              <span>{product.priceRange}</span>
            </div>

            <ul className="benefit-list" aria-label={`${product.name} benefits`}>
              {product.benefits.map((benefit) => (
                <li key={benefit}>
                  <CheckCircle2 size={15} />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>

            <div className="recommendation-action-row">
              <span>{product.bestFor}</span>
              <a
                className="secondary-button recommendation-link"
                href={product.affiliateLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                View <ArrowUpRight size={16} />
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
