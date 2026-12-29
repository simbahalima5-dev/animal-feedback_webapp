'use client';

import React from 'react';
import { Animal } from '../types';
import { Star, MessageSquare, MapPin, Heart, ArrowRight } from 'lucide-react';

interface AnimalCardProps {
  animal: Animal;
  commentCount: number;
  onClick: () => void;
}

function getStatusBadgeClass(status?: string): string {
  const s = (status || '').toLowerCase();
  if (s.includes('endangered') || s.includes('critical')) return 'badge badge-rose';
  if (s.includes('vulnerable') || s.includes('threatened')) return 'badge badge-amber';
  return 'badge badge-forest';
}

export const AnimalCard: React.FC<AnimalCardProps> = ({ animal, commentCount, onClick }) => {
  const avgRating =
    animal.ratingCount > 0 ? (animal.ratingSum / animal.ratingCount).toFixed(1) : null;

  return (
    <article
      className="species-card"
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      aria-label={`View ${animal.name} details and community reviews`}
    >
      <div className="species-card-media">
        <img src={animal.image} alt={animal.name} loading="lazy" />
        <div className="species-card-scrim" />

        <div className="card-top-bar">
          <span className="badge badge-overlay">{animal.category}</span>

          <div className="card-rating-badge">
            <Star
              size={13}
              fill={avgRating ? '#f0b443' : 'none'}
              stroke={avgRating ? '#f0b443' : 'rgba(247,244,237,0.6)'}
            />
            <span className="mono">{avgRating ?? 'New'}</span>
            {avgRating && <span className="rating-count">({animal.ratingCount})</span>}
          </div>
        </div>

        <div className="card-habitat-strip">
          <div className="card-habitat-text">
            <MapPin size={13} style={{ flexShrink: 0, color: '#9ee6c7' }} />
            <span>{animal.habitat}</span>
          </div>
        </div>
      </div>

      <div className="species-card-body">
        <div className="species-card-header">
          <div>
            <h3 className="species-card-title">{animal.name}</h3>
            <p className="species-card-scientific">{animal.scientificName}</p>
          </div>
          {animal.conservationStatus && (
            <span className={getStatusBadgeClass(animal.conservationStatus)} style={{ flexShrink: 0 }}>
              {animal.conservationStatus}
            </span>
          )}
        </div>

        <p className="species-card-desc">{animal.description}</p>

        {animal.tags && animal.tags.length > 0 && (
          <div className="species-tags">
            {animal.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="tag-chip">
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="species-card-footer">
          <div className="card-metrics">
            <span className="card-metric" title="Community reviews">
              <MessageSquare size={14} style={{ color: 'var(--accent-forest)' }} />
              <span className="mono">{commentCount}</span>
            </span>
            <span className="card-metric" title="Community likes">
              <Heart size={14} style={{ color: 'var(--accent-terracotta)' }} />
              <span className="mono">{animal.likeCount || 0}</span>
            </span>
          </div>

          <span className="card-cta-link">
            Inspect <ArrowRight size={14} />
          </span>
        </div>
      </div>
    </article>
  );
};
