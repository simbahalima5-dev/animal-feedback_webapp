'use client';

import React, { useState, useMemo } from 'react';
import { Animal, Comment } from '../types';
import { useAuth } from '../context/AuthContext';
import confetti from 'canvas-confetti';
import { handleAnimalImageError, resolveAnimalImage } from '../data/fallbackAnimals';
import {
  Star,
  X,
  Heart,
  MessageSquare,
  Send,
  MapPin,
  Utensils,
  ShieldAlert,
  Trash2,
  LogIn,
  Award,
  Edit3,
  Check,
  RotateCcw,
} from 'lucide-react';

interface AnimalDetailModalProps {
  animal: Animal;
  comments: Comment[];
  onClose: () => void;
  onAddComment: (payload: { rating: number; tag: string; text: string; avatarColor?: string }) => void;
  onLikeComment: (id: string) => void;
  onDeleteComment: (id: string) => void;
  onUpdateComment?: (id: string, payload: { text: string; tag?: string }) => void;
  onLikeAnimal?: (animalId: string) => void;
  onOpenAuth: () => void;
  onShowToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

const TAG_OPTIONS = [
  'Majestic',
  'Cute',
  'Adorable',
  'Fascinating',
  'Playful',
  'Rare',
  'Gentle Giant',
  'Stealthy',
];

const RATING_LABELS: Record<number, string> = {
  1: 'Needs care',
  2: 'Interesting',
  3: 'Notable species',
  4: 'Remarkable',
  5: 'Extraordinary',
};

function formatDate(comment: Comment): string {
  if (comment.timestamp) return comment.timestamp;
  if (comment.createdAt) {
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(comment.createdAt));
    } catch {
      return 'Recently';
    }
  }
  return 'Recently';
}

export const AnimalDetailModal: React.FC<AnimalDetailModalProps> = ({
  animal,
  comments,
  onClose,
  onAddComment,
  onLikeComment,
  onDeleteComment,
  onUpdateComment,
  onLikeAnimal,
  onOpenAuth,
  onShowToast,
}) => {
  const { currentUser } = useAuth();

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [selectedTag, setSelectedTag] = useState<string>('Majestic');
  const [commentText, setCommentText] = useState<string>('');
  const [filterRating, setFilterRating] = useState<string>('ALL');

  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editText, setEditText] = useState<string>('');
  const [editTag, setEditTag] = useState<string>('Majestic');

  const ratingDistribution = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    comments.forEach((c) => {
      if (c.rating >= 1 && c.rating <= 5) {
        counts[c.rating] = (counts[c.rating] || 0) + 1;
      }
    });
    const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
    return { counts, total };
  }, [comments]);

  if (!animal) return null;

  const isAnimalLiked = Boolean(
    currentUser && animal.likedBy && animal.likedBy.includes(currentUser.username)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuth();
      return;
    }

    if (!commentText.trim()) {
      onShowToast('Please share an observation before submitting.', 'error');
      return;
    }

    onAddComment({
      rating,
      tag: selectedTag,
      text: commentText.trim(),
      avatarColor: currentUser.avatarColor || '#1b4d3e',
    });

    try {
      confetti({
        particleCount: 55,
        spread: 60,
        origin: { y: 0.72 },
        colors: ['#1b4d3e', '#c86432', '#d48917', '#49b889'],
      });
    } catch {
      // Ignore confetti errors
    }

    onShowToast('Field observation posted! Thank you.', 'success');
    setCommentText('');
    setRating(5);
  };

  const handleStartEdit = (comment: Comment) => {
    const commentId = comment._id || comment.id || '';
    setEditingCommentId(commentId);
    setEditText(comment.text);
    setEditTag(comment.tag || 'Majestic');
  };

  const handleSaveEdit = (commentId: string) => {
    if (!editText.trim()) {
      onShowToast('Observation text cannot be empty.', 'error');
      return;
    }
    if (onUpdateComment) {
      onUpdateComment(commentId, { text: editText.trim(), tag: editTag });
    }
    setEditingCommentId(null);
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditText('');
  };

  const avgRating =
    animal.ratingCount > 0 ? (animal.ratingSum / animal.ratingCount).toFixed(1) : null;

  const filteredComments = comments.filter(
    (c) => filterRating === 'ALL' || c.rating === parseInt(filterRating, 10)
  );

  const animalId = animal._id || animal.id || '';

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={`${animal.name} details`}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        {/* Banner */}
        <div className="dossier-banner">
          <img src={resolveAnimalImage(animal)} alt={animal.name} onError={(e) => handleAnimalImageError(e, animal)} />
          <div className="dossier-banner-scrim" />

          <button
            type="button"
            className="modal-close-btn on-photo"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={19} />
          </button>

          <div className="dossier-banner-content">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span className="badge badge-overlay">{animal.category}</span>
                <span className="badge badge-overlay">
                  <ShieldAlert size={11} /> {animal.conservationStatus}
                </span>
              </div>
              <h2 className="dossier-title">{animal.name}</h2>
              <p className="dossier-scientific">{animal.scientificName}</p>
            </div>

            <div className="dossier-banner-actions">
              <button
                type="button"
                className={`dossier-like-btn ${isAnimalLiked ? 'liked' : ''}`}
                onClick={() => {
                  if (!currentUser) {
                    onOpenAuth();
                  } else if (onLikeAnimal && animalId) {
                    onLikeAnimal(animalId);
                  }
                }}
              >
                <Heart
                  size={17}
                  fill={isAnimalLiked ? 'currentColor' : 'none'}
                  stroke="currentColor"
                />
                <span className="mono">{animal.likeCount || 0}</span>
                <span>{animal.likeCount === 1 ? 'Like' : 'Likes'}</span>
              </button>

              <div className="dossier-score-card">
                <Star
                  size={22}
                  fill={avgRating ? '#f0b443' : 'none'}
                  stroke={avgRating ? '#f0b443' : 'rgba(255,255,255,0.5)'}
                />
                <div>
                  <div className="mono" style={{ fontSize: avgRating ? '1.25rem' : '0.95rem', fontWeight: 700, lineHeight: 1.1 }}>
                    {avgRating ? `${avgRating} / 5` : 'Unrated'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'rgba(247,244,237,0.72)', marginTop: '2px' }}>
                    {animal.ratingCount > 0
                      ? `${animal.ratingCount} ${animal.ratingCount === 1 ? 'review' : 'reviews'}`
                      : 'First to review'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="dossier-body">
          {/* Naturalist Fact Plaques */}
          <div className="fact-plaque-grid">
            <div className="fact-plaque">
              <div
                className="fact-plaque-icon"
                style={{ backgroundColor: 'var(--accent-forest-soft)', color: 'var(--accent-forest)' }}
              >
                <MapPin size={18} />
              </div>
              <div>
                <div className="fact-plaque-label">Habitat</div>
                <div className="fact-plaque-value">{animal.habitat}</div>
              </div>
            </div>

            <div className="fact-plaque">
              <div
                className="fact-plaque-icon"
                style={{ backgroundColor: 'var(--accent-terracotta-soft)', color: 'var(--accent-terracotta)' }}
              >
                <Utensils size={18} />
              </div>
              <div>
                <div className="fact-plaque-label">Diet</div>
                <div className="fact-plaque-value">{animal.diet}</div>
              </div>
            </div>

            <div className="fact-plaque">
              <div
                className="fact-plaque-icon"
                style={{ backgroundColor: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' }}
              >
                <Award size={18} />
              </div>
              <div>
                <div className="fact-plaque-label">Conservation</div>
                <div className="fact-plaque-value">{animal.conservationStatus}</div>
              </div>
            </div>
          </div>

          {/* Overview + Rating Breakdown */}
          <div className="dossier-overview-grid">
            <div>
              <h3 style={{ fontSize: '1.15rem', marginBottom: '8px' }}>Field Notes</h3>
              <p style={{ color: 'var(--ink-secondary)', fontSize: '0.94rem', lineHeight: 1.7 }}>
                {animal.description}
              </p>
              {animal.tags && animal.tags.length > 0 && (
                <div className="species-tags" style={{ marginTop: '14px' }}>
                  {animal.tags.map((tag) => (
                    <span key={tag} className="tag-chip">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="rating-breakdown-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontWeight: 700, fontSize: '0.86rem' }}>Rating Distribution</span>
                <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  {ratingDistribution.total} logged
                </span>
              </div>
              {[5, 4, 3, 2, 1].map((star) => {
                const count = ratingDistribution.counts[star] || 0;
                const pct = ratingDistribution.total > 0 ? Math.round((count / ratingDistribution.total) * 100) : 0;
                return (
                  <div key={star} className="breakdown-row">
                    <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      {star}
                      <Star size={11} fill="var(--accent-amber)" stroke="none" />
                    </span>
                    <div className="breakdown-track">
                      <div className="breakdown-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="mono" style={{ textAlign: 'right', color: 'var(--ink-muted)' }}>
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Feedback Composer */}
          <div className="composer-panel">
            <div style={{ marginBottom: '18px' }}>
              <h3 style={{ fontSize: '1.22rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MessageSquare size={18} style={{ color: 'var(--accent-forest)' }} />
                Log Your Observation
              </h3>
              <p style={{ color: 'var(--ink-secondary)', fontSize: '0.86rem', marginTop: '3px' }}>
                Rate this species, choose a defining trait, and share your note with the community.
              </p>
            </div>

            {currentUser ? (
              <form onSubmit={handleSubmit}>
                <div className="input-group">
                  <label className="input-label">Your Rating</label>
                  <div className="star-picker">
                    {[1, 2, 3, 4, 5].map((s) => {
                      const isFilled = s <= (hoverRating || rating);
                      return (
                        <button
                          key={s}
                          type="button"
                          className="star-btn"
                          onClick={() => setRating(s)}
                          onMouseEnter={() => setHoverRating(s)}
                          onMouseLeave={() => setHoverRating(0)}
                          aria-label={`Rate ${s} out of 5 stars`}
                        >
                          <Star
                            size={26}
                            fill={isFilled ? 'var(--accent-amber)' : 'none'}
                            stroke={isFilled ? 'var(--accent-amber)' : 'var(--ink-muted)'}
                          />
                        </button>
                      );
                    })}
                    <span
                      style={{
                        marginLeft: '8px',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        color: 'var(--accent-terracotta)',
                      }}
                    >
                      {RATING_LABELS[hoverRating || rating]}
                    </span>
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label">Characteristic Tag</label>
                  <div className="tag-selector">
                    {TAG_OPTIONS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={`tag-option ${selectedTag === t ? 'selected' : ''}`}
                        onClick={() => setSelectedTag(t)}
                      >
                        #{t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="input-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="input-label" htmlFor="observation-input">
                      Observation Note
                    </label>
                    <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                      {commentText.length}/300
                    </span>
                  </div>
                  <textarea
                    id="observation-input"
                    rows={3}
                    className="textarea-field"
                    placeholder={`What stands out to you about the ${animal.name}?`}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value.slice(0, 300))}
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  <Send size={16} />
                  <span>Publish Observation</span>
                </button>
              </form>
            ) : (
              <div
                style={{
                  textAlign: 'center',
                  padding: '22px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px dashed var(--border-strong)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <p style={{ color: 'var(--ink-secondary)', marginBottom: '12px', fontSize: '0.9rem' }}>
                  Sign in to rate species, save favorites, and post field observations.
                </p>
                <button type="button" onClick={onOpenAuth} className="btn btn-primary btn-sm">
                  <LogIn size={15} />
                  <span>Sign In or Register</span>
                </button>
              </div>
            )}
          </div>

          {/* Community Reviews Stream */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '16px',
              }}
            >
              <h3 style={{ fontSize: '1.25rem' }}>
                Community Observations{' '}
                <span className="mono" style={{ fontSize: '0.9rem', color: 'var(--ink-muted)' }}>
                  ({comments.length})
                </span>
              </h3>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                {['ALL', '5', '4', '3', '2', '1'].map((val) => (
                  <button
                    key={val}
                    type="button"
                    className={`tag-option ${filterRating === val ? 'selected' : ''}`}
                    style={{ padding: '4px 11px', fontSize: '0.76rem' }}
                    onClick={() => setFilterRating(val)}
                  >
                    {val === 'ALL' ? 'All' : `${val}★`}
                  </button>
                ))}
              </div>
            </div>

            {filteredComments.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '38px 20px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px dashed var(--border-strong)',
                  backgroundColor: 'var(--bg-input)',
                }}
              >
                <MessageSquare size={30} style={{ color: 'var(--ink-muted)', margin: '0 auto 10px' }} />
                <h4 style={{ fontSize: '1.05rem', marginBottom: '4px' }}>
                  {comments.length === 0 ? 'No observations logged yet' : 'No reviews match this star filter'}
                </h4>
                <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                  {comments.length === 0
                    ? `Be the first to share your thoughts on the ${animal.name}.`
                    : 'Switch back to All to read other community reviews.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {filteredComments.map((item) => {
                  const commentId = item._id || item.id || '';
                  const isUserComment = Boolean(currentUser && currentUser.username === item.username);
                  const isLiked = Boolean(currentUser && item.likedBy?.includes(currentUser.username));
                  const isEditing = editingCommentId === commentId;

                  return (
                    <div key={commentId} className="review-card">
                      <div className="review-card-header">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            className="user-avatar"
                            style={{
                              width: '36px',
                              height: '36px',
                              backgroundColor: item.avatarColor || '#1b4d3e',
                            }}
                          >
                            {item.username.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>@{item.username}</div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                              {formatDate(item)}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {item.tag && <span className="badge badge-forest">#{item.tag}</span>}
                          {item.rating && (
                            <span className="badge badge-amber mono">
                              <Star size={11} fill="currentColor" stroke="none" /> {item.rating}.0
                            </span>
                          )}
                        </div>
                      </div>

                      {isEditing ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          <div className="tag-selector">
                            {TAG_OPTIONS.map((t) => (
                              <button
                                key={t}
                                type="button"
                                className={`tag-option ${editTag === t ? 'selected' : ''}`}
                                style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                                onClick={() => setEditTag(t)}
                              >
                                #{t}
                              </button>
                            ))}
                          </div>
                          <textarea
                            rows={2}
                            className="textarea-field"
                            value={editText}
                            onChange={(e) => setEditText(e.target.value.slice(0, 300))}
                          />
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              onClick={handleCancelEdit}
                              className="btn btn-secondary btn-sm"
                            >
                              <RotateCcw size={13} /> Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(commentId)}
                              className="btn btn-primary btn-sm"
                            >
                              <Check size={13} /> Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p style={{ fontSize: '0.92rem', color: 'var(--ink-primary)', lineHeight: 1.6 }}>
                          {item.text}
                        </p>
                      )}

                      <div className="review-card-footer">
                        <button
                          type="button"
                          className={`helpful-btn ${isLiked ? 'liked' : ''}`}
                          onClick={() => onLikeComment(commentId)}
                        >
                          <Heart size={14} fill={isLiked ? 'currentColor' : 'none'} />
                          <span className="mono">{item.likes || 0}</span>
                          <span>Helpful</span>
                        </button>

                        {isUserComment && !isEditing && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() => handleStartEdit(item)}
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '5px 10px' }}
                            >
                              <Edit3 size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteComment(commentId)}
                              className="btn btn-danger btn-sm"
                              style={{ padding: '5px 10px' }}
                            >
                              <Trash2 size={13} /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
