'use client';

import React from 'react';
import { Animal, Comment } from '../types';
import { Star, MessageSquare, MapPin, Heart, ArrowRight } from 'lucide-react';
import { handleAnimalImageError, resolveAnimalImage } from '../data/fallbackAnimals';

interface AnimalCardProps {
  animal: Animal;
  comments: Comment[];
  onClick: () => void;
}

function getStatusBadgeClass(status?: string): string {
  const s = (status || '').toLowerCase();
  if (s.includes('endangered') || s.includes('critical')) return 'badge badge-rose';
  if (s.includes('vulnerable') || s.includes('threatened')) return 'badge badge-amber';
  return 'badge badge-forest';
}

export const AnimalCard: React.FC<AnimalCardProps> = ({ animal, comments, onClick }) => {
  const totalRatingCount = animal.ratingCount > 0 ? animal.ratingCount : comments.length;
  const totalRatingSum =
    animal.ratingCount > 0
      ? animal.ratingSum
      : comments.reduce((sum, c) => sum + (c.rating || 0), 0);

  const avgNumeric = totalRatingCount > 0 ? totalRatingSum / totalRatingCount : 0;
  const avgRating = totalRatingCount > 0 ? avgNumeric.toFixed(1) : null;
  const roundedStars = Math.round(avgNumeric);
  const previewComments = comments.slice(0, 2);
  const remainingCount = Math.max(0, comments.length - previewComments.length);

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
        <img
          src={resolveAnimalImage(animal)}
          alt={animal.name}
          loading="lazy"
          onError={(e) => handleAnimalImageError(e, animal)}
        />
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
            {avgRating && <span className="rating-count">({totalRatingCount})</span>}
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

        {/* Front-Page Visible Star Rating Strip */}
        <div className="card-rating-row" aria-label={avgRating ? `Rated ${avgRating} out of 5` : 'No ratings yet'}>
          <div className="card-stars-group">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                size={14}
                fill={star <= roundedStars ? 'var(--accent-amber)' : 'none'}
                stroke={star <= roundedStars ? 'var(--accent-amber)' : 'var(--ink-muted)'}
              />
            ))}
          </div>
          <div className="card-rating-summary">
            {avgRating ? (
              <>
                <strong>{avgRating} / 5</strong>
                <span>
                  ({totalRatingCount} {totalRatingCount === 1 ? 'rating' : 'ratings'})
                </span>
              </>
            ) : (
              <span>No ratings yet</span>
            )}
          </div>
        </div>

        {animal.tags && animal.tags.length > 0 && (
          <div className="species-tags">
            {animal.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="tag-chip">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Front-Page Visible Comments Preview */}
        <div className="card-comments-box">
          <div className="card-comments-heading">
            <span>Recent Comments</span>
            <span>{comments.length} total</span>
          </div>

          {previewComments.length > 0 ? (
            <>
              {previewComments.map((comment) => {
                const cid = comment._id || comment.id || `${comment.username}-${comment.text.slice(0, 12)}`;
                return (
                  <div key={cid} className="card-comment-item">
                    <div className="card-comment-meta">
                      <span className="card-comment-author">
                        <span
                          className="card-comment-avatar"
                          style={{ backgroundColor: comment.avatarColor || '#1b4d3e' }}
                        >
                          {comment.username.charAt(0).toUpperCase()}
                        </span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          @{comment.username}
                        </span>
                      </span>

                      <span
                        className="mono"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          color: 'var(--accent-amber)',
                          fontWeight: 700,
                          fontSize: '0.74rem',
                          flexShrink: 0,
                        }}
                      >
                        <Star size={11} fill="currentColor" stroke="none" />
                        {comment.rating}
                      </span>
                    </div>
                    <p className="card-comment-text">&ldquo;{comment.text}&rdquo;</p>
                  </div>
                );
              })}

              {remainingCount > 0 && (
                <span className="card-comments-more">
                  +{remainingCount} more {remainingCount === 1 ? 'comment' : 'comments'} — click to read all
                </span>
              )}
            </>
          ) : (
            <p className="card-comments-empty">No comments yet — click to write the first review.</p>
          )}
        </div>

        <div className="species-card-footer">
          <div className="card-metrics">
            <span className="card-metric" title="Community comments">
              <MessageSquare size={14} style={{ color: 'var(--accent-forest)' }} />
              <span className="mono">{comments.length}</span>
            </span>
            <span className="card-metric" title="Community likes">
              <Heart size={14} style={{ color: 'var(--accent-terracotta)' }} />
              <span className="mono">{animal.likeCount || 0}</span>
            </span>
          </div>

          <span className="card-cta-link">
            Rate &amp; Comment <ArrowRight size={14} />
          </span>
        </div>
      </div>
    </article>
  );
};
