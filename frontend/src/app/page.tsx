'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Animal, Comment } from '../types';
import { animalsApi, commentsApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Navbar } from '../components/Navbar';
import { AnimalCard } from '../components/AnimalCard';
import { AnimalDetailModal } from '../components/AnimalDetailModal';
import { AuthModal } from '../components/AuthModal';
import { AddAnimalModal } from '../components/AddAnimalModal';
import { Toast } from '../components/Toast';
import {
  Sparkles,
  Star,
  Compass,
  MessageSquare,
  Heart,
  MapPin,
  Utensils,
  ShieldAlert,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  PawPrint,
  Bird,
  Fish,
  Turtle,
  Dog,
  Layers,
} from 'lucide-react';

const CATEGORIES = ['All', 'Mammals', 'Birds', 'Marine Life', 'Reptiles', 'Pets'];

type SortOption = 'featured' | 'rating' | 'reviews' | 'likes' | 'name';

function getCategoryIcon(category: string) {
  switch (category) {
    case 'Mammals':
      return <PawPrint size={14} />;
    case 'Birds':
      return <Bird size={14} />;
    case 'Marine Life':
      return <Fish size={14} />;
    case 'Reptiles':
      return <Turtle size={14} />;
    case 'Pets':
      return <Dog size={14} />;
    default:
      return <Layers size={14} />;
  }
}

function getStatusBadgeClass(status?: string): string {
  const s = (status || '').toLowerCase();
  if (s.includes('endangered') || s.includes('critical')) return 'badge badge-rose';
  if (s.includes('vulnerable') || s.includes('threatened')) return 'badge badge-amber';
  return 'badge badge-forest';
}

export default function HomePage() {
  const { currentUser } = useAuth();

  const [animals, setAnimals] = useState<Animal[]>([]);
  const [commentsMap, setCommentsMap] = useState<Record<string, Comment[]>>({});
  const [loading, setLoading] = useState<boolean>(true);

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [spotlightIndex, setSpotlightIndex] = useState<number>(0);

  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const [selectedAnimal, setSelectedAnimal] = useState<Animal | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [isAddAnimalOpen, setIsAddAnimalOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; type?: 'info' | 'success' | 'error' } | null>(null);

  // Persist & apply theme
  useEffect(() => {
    const savedTheme = localStorage.getItem('fauna_theme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
  }, []);

  const handleToggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem('fauna_theme', next);
    document.documentElement.setAttribute('data-theme', next);
  };

  const showToast = useCallback((message: string, type: 'info' | 'success' | 'error' = 'info') => {
    setToast({ message, type });
  }, []);

  const loadAnimals = useCallback(async () => {
    try {
      const data = await animalsApi.getAll(activeCategory, searchTerm);
      setAnimals(data);
    } catch (err) {
      console.error('Failed to load animals:', err);
    } finally {
      setLoading(false);
    }
  }, [activeCategory, searchTerm]);

  useEffect(() => {
    loadAnimals();
  }, [loadAnimals]);

  // Body scroll lock & Escape key for modals
  useEffect(() => {
    const hasModal = Boolean(selectedAnimal || isAuthOpen || isAddAnimalOpen);
    document.body.style.overflow = hasModal ? 'hidden' : '';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isAuthOpen) setIsAuthOpen(false);
        else if (isAddAnimalOpen) setIsAddAnimalOpen(false);
        else if (selectedAnimal) setSelectedAnimal(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedAnimal, isAuthOpen, isAddAnimalOpen]);

  const loadCommentsForAnimal = async (animalId: string) => {
    try {
      const data = await commentsApi.getByAnimal(animalId);
      setCommentsMap((prev) => ({ ...prev, [animalId]: data }));
    } catch (err) {
      console.error('Failed to load comments:', err);
    }
  };

  const handleOpenAnimal = (animal: Animal) => {
    const animalId = animal._id || animal.id || '';
    setSelectedAnimal(animal);
    if (animalId) {
      loadCommentsForAnimal(animalId);
    }
  };

  const handleOpenAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthMode(mode);
    setIsAuthOpen(true);
  };

  const handleAddComment = async (payload: { rating: number; tag: string; text: string; avatarColor?: string }) => {
    if (!selectedAnimal) return;
    const animalId = selectedAnimal._id || selectedAnimal.id || '';

    try {
      const created = await commentsApi.create(animalId, payload);
      setCommentsMap((prev) => ({
        ...prev,
        [animalId]: [created, ...(prev[animalId] || [])],
      }));

      setSelectedAnimal((prev) =>
        prev
          ? {
              ...prev,
              ratingCount: prev.ratingCount + 1,
              ratingSum: prev.ratingSum + payload.rating,
            }
          : null
      );

      loadAnimals();
    } catch (err: any) {
      showToast(err?.response?.data?.message || err.message || 'Failed to submit comment.', 'error');
    }
  };

  const handleLikeComment = async (commentId: string) => {
    if (!selectedAnimal) return;
    if (!currentUser) {
      handleOpenAuth('login');
      showToast('Sign in to mark reviews as helpful.', 'info');
      return;
    }
    const animalId = selectedAnimal._id || selectedAnimal.id || '';

    try {
      const updated = await commentsApi.toggleLike(commentId);
      setCommentsMap((prev) => ({
        ...prev,
        [animalId]: (prev[animalId] || []).map((c) => (c._id === commentId || c.id === commentId ? updated : c)),
      }));
    } catch (err: any) {
      showToast(err?.response?.data?.message || err.message || 'Failed to upvote.', 'error');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!selectedAnimal) return;
    const animalId = selectedAnimal._id || selectedAnimal.id || '';
    const existing = (commentsMap[animalId] || []).find((c) => c._id === commentId || c.id === commentId);

    try {
      await commentsApi.delete(commentId);
      setCommentsMap((prev) => ({
        ...prev,
        [animalId]: (prev[animalId] || []).filter((c) => c._id !== commentId && c.id !== commentId),
      }));

      if (existing?.rating) {
        setSelectedAnimal((prev) =>
          prev
            ? {
                ...prev,
                ratingCount: Math.max(0, prev.ratingCount - 1),
                ratingSum: Math.max(0, prev.ratingSum - existing.rating),
              }
            : null
        );
      }

      showToast('Review removed.', 'info');
      loadAnimals();
    } catch (err: any) {
      showToast(err?.response?.data?.message || err.message || 'Failed to delete comment.', 'error');
    }
  };

  const handleUpdateComment = async (commentId: string, payload: { text: string; tag?: string }) => {
    if (!selectedAnimal) return;
    const animalId = selectedAnimal._id || selectedAnimal.id || '';

    try {
      const updated = await commentsApi.update(commentId, payload);
      setCommentsMap((prev) => ({
        ...prev,
        [animalId]: (prev[animalId] || []).map((c) => (c._id === commentId || c.id === commentId ? updated : c)),
      }));
      showToast('Observation updated!', 'success');
    } catch (err: any) {
      showToast(err?.response?.data?.message || err.message || 'Failed to update feedback.', 'error');
    }
  };

  const handleLikeAnimal = async (animalId: string) => {
    try {
      const res = await animalsApi.likeAnimal(animalId);
      setSelectedAnimal((prev) => {
        if (!prev) return null;
        const username = currentUser?.username;
        const currentLikedBy = prev.likedBy || [];
        let nextLikedBy = currentLikedBy;
        if (username) {
          nextLikedBy = res.liked
            ? Array.from(new Set([...currentLikedBy, username]))
            : currentLikedBy.filter((u) => u !== username);
        }
        return {
          ...prev,
          likeCount: res.likeCount,
          likedBy: nextLikedBy,
        };
      });
      loadAnimals();
    } catch (err: any) {
      showToast(err?.response?.data?.message || err.message || 'Failed to like animal.', 'error');
    }
  };

  // Featured carousel items
  const featuredAnimals = useMemo(() => {
    const featured = animals.filter((a) => a.featured);
    return featured.length > 0 ? featured : animals.slice(0, 1);
  }, [animals]);

  const safeSpotlightIndex = featuredAnimals.length > 0 ? spotlightIndex % featuredAnimals.length : 0;
  const featuredAnimal = featuredAnimals[safeSpotlightIndex];

  // Sorted animals
  const sortedAnimals = useMemo(() => {
    const list = [...animals];
    switch (sortBy) {
      case 'rating':
        return list.sort((a, b) => {
          const avgA = a.ratingCount > 0 ? a.ratingSum / a.ratingCount : -1;
          const avgB = b.ratingCount > 0 ? b.ratingSum / b.ratingCount : -1;
          return avgB - avgA || b.ratingCount - a.ratingCount;
        });
      case 'reviews':
        return list.sort((a, b) => (b.ratingCount || 0) - (a.ratingCount || 0));
      case 'likes':
        return list.sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0));
      case 'name':
        return list.sort((a, b) => a.name.localeCompare(b.name));
      case 'featured':
      default:
        return list;
    }
  }, [animals, sortBy]);

  // Community totals
  const totalReviews = useMemo(
    () => animals.reduce((sum, a) => sum + (a.ratingCount || 0), 0),
    [animals]
  );
  const totalLikes = useMemo(
    () => animals.reduce((sum, a) => sum + (a.likeCount || 0), 0),
    [animals]
  );

  const activeAnimalComments = selectedAnimal
    ? commentsMap[selectedAnimal._id || selectedAnimal.id || ''] || []
    : [];

  const handleResetFilters = () => {
    setSearchTerm('');
    setActiveCategory('All');
    setSortBy('featured');
  };

  return (
    <div className="page-shell">
      <Navbar
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onResetFilters={handleResetFilters}
        onOpenAuth={handleOpenAuth}
        onOpenAddAnimal={() => setIsAddAnimalOpen(true)}
        onShowToast={showToast}
      />

      <main className="main-container">
        {/* Editorial Hero Spotlight */}
        {featuredAnimal && !searchTerm && activeCategory === 'All' && (
          <section className="hero-spotlight" aria-label="Featured species spotlight">
            <div className="hero-content">
              <div>
                <div className="hero-kicker-row">
                  <span className="hero-kicker">
                    <Sparkles size={14} /> Field Spotlight · {String(safeSpotlightIndex + 1).padStart(2, '0')} /{' '}
                    {String(featuredAnimals.length).padStart(2, '0')}
                  </span>

                  {featuredAnimal.conservationStatus && (
                    <span className={getStatusBadgeClass(featuredAnimal.conservationStatus)}>
                      <ShieldAlert size={11} /> {featuredAnimal.conservationStatus}
                    </span>
                  )}
                </div>

                <h1 className="hero-title">{featuredAnimal.name}</h1>
                <p className="hero-scientific">{featuredAnimal.scientificName}</p>
                <p className="hero-desc">{featuredAnimal.description}</p>
              </div>

              <div>
                <div className="hero-meta-strip">
                  <div className="hero-meta-item">
                    <MapPin size={15} style={{ color: 'var(--accent-forest)' }} />
                    <span>
                      <strong>Habitat:</strong> {featuredAnimal.habitat}
                    </span>
                  </div>
                  <div className="hero-meta-item">
                    <Utensils size={15} style={{ color: 'var(--accent-terracotta)' }} />
                    <span>
                      <strong>Diet:</strong> {featuredAnimal.diet}
                    </span>
                  </div>
                </div>

                <div className="hero-actions" style={{ marginTop: '20px' }}>
                  <div className="hero-cta-group">
                    <button
                      type="button"
                      onClick={() => handleOpenAnimal(featuredAnimal)}
                      className="btn btn-primary btn-lg"
                    >
                      <Star size={17} fill="currentColor" />
                      <span>Review &amp; Rate</span>
                    </button>

                    <div className="hero-rating-pill">
                      <Star
                        size={16}
                        fill={featuredAnimal.ratingCount > 0 ? 'var(--accent-amber)' : 'none'}
                        stroke="var(--accent-amber)"
                      />
                      {featuredAnimal.ratingCount > 0 ? (
                        <>
                          <span className="mono">
                            {(featuredAnimal.ratingSum / featuredAnimal.ratingCount).toFixed(1)}
                          </span>
                          <span style={{ fontWeight: 500, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                            ({featuredAnimal.ratingCount}{' '}
                            {featuredAnimal.ratingCount === 1 ? 'review' : 'reviews'})
                          </span>
                        </>
                      ) : (
                        <span style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                          Be first to rate
                        </span>
                      )}
                    </div>
                  </div>

                  {featuredAnimals.length > 1 && (
                    <div className="hero-switcher" aria-label="Switch spotlight species">
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: '32px', height: '32px' }}
                        onClick={() =>
                          setSpotlightIndex(
                            (prev) => (prev - 1 + featuredAnimals.length) % featuredAnimals.length
                          )
                        }
                        aria-label="Previous featured species"
                      >
                        <ChevronLeft size={16} />
                      </button>

                      {featuredAnimals.map((item, idx) => (
                        <button
                          key={item._id || item.id || idx}
                          type="button"
                          className={`hero-dot ${idx === safeSpotlightIndex ? 'active' : ''}`}
                          onClick={() => setSpotlightIndex(idx)}
                          aria-label={`Spotlight ${item.name}`}
                        />
                      ))}

                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: '32px', height: '32px' }}
                        onClick={() => setSpotlightIndex((prev) => (prev + 1) % featuredAnimals.length)}
                        aria-label="Next featured species"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="hero-media">
              <img src={featuredAnimal.image} alt={featuredAnimal.name} />
              <div className="hero-media-scrim" />
              <div className="hero-media-footer">
                <div className="hero-tags">
                  <span className="badge badge-overlay">{featuredAnimal.category}</span>
                  {featuredAnimal.tags?.slice(0, 2).map((tag) => (
                    <span key={tag} className="badge badge-overlay">
                      #{tag}
                    </span>
                  ))}
                </div>
                <span className="badge badge-overlay">
                  <Heart size={12} fill="#f0657a" stroke="#f0657a" />
                  <span className="mono">{featuredAnimal.likeCount || 0}</span>
                </span>
              </div>
            </div>
          </section>
        )}

        {/* Discovery Header & Category / Sort Controls */}
        <section className="discovery-bar" aria-label="Explore species">
          <div className="discovery-top">
            <div>
              <h2 className="section-heading">
                Species <em>Directory</em>
              </h2>
              <p className="section-subheading">
                {searchTerm
                  ? `Showing matches for "${searchTerm}"`
                  : activeCategory === 'All'
                  ? 'Explore habitats, log field observations, and rate remarkable wildlife.'
                  : `Browsing ${activeCategory} documented by the community.`}
              </p>
            </div>

            <div className="community-stats">
              <div className="stat-item">
                <Compass size={15} style={{ color: 'var(--accent-forest)' }} />
                <strong>{animals.length}</strong>
                <span>Species</span>
              </div>
              <div className="stat-divider" />
              <div className="stat-item">
                <MessageSquare size={15} style={{ color: 'var(--accent-terracotta)' }} />
                <strong>{totalReviews}</strong>
                <span>Reviews</span>
              </div>
              <div className="stat-divider" />
              <div className="stat-item">
                <Heart size={15} style={{ color: 'var(--accent-rose)' }} />
                <strong>{totalLikes}</strong>
                <span>Likes</span>
              </div>
            </div>
          </div>

          <div className="filter-controls-row">
            <div className="category-rail" role="tablist" aria-label="Filter by animal category">
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`category-pill ${isActive ? 'active' : ''}`}
                    onClick={() => setActiveCategory(cat)}
                  >
                    {getCategoryIcon(cat)}
                    <span>{cat}</span>
                  </button>
                );
              })}
            </div>

            <div className="sort-control">
              <ArrowUpDown size={14} />
              <label htmlFor="species-sort">Sort:</label>
              <select
                id="species-sort"
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
              >
                <option value="featured">Featured First</option>
                <option value="rating">Highest Rated</option>
                <option value="reviews">Most Reviewed</option>
                <option value="likes">Most Liked</option>
                <option value="name">Alphabetical (A–Z)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Species Grid / Skeletons / Empty State */}
        {loading ? (
          <div className="species-grid" aria-busy="true" aria-label="Loading species">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-lg)',
                  overflow: 'hidden',
                }}
              >
                <div className="skeleton" style={{ width: '100%', aspectRatio: '16 / 11', borderRadius: 0 }} />
                <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="skeleton" style={{ height: '22px', width: '65%' }} />
                  <div className="skeleton" style={{ height: '14px', width: '42%' }} />
                  <div className="skeleton" style={{ height: '38px', width: '100%' }} />
                  <div className="skeleton" style={{ height: '18px', width: '50%', marginTop: '8px' }} />
                </div>
              </div>
            ))}
          </div>
        ) : sortedAnimals.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Compass size={26} />
            </div>
            <h3 style={{ fontSize: '1.35rem' }}>No matching species found</h3>
            <p style={{ color: 'var(--ink-secondary)', maxWidth: '42ch', fontSize: '0.92rem' }}>
              Try adjusting your search query or switching to another wildlife category, or document a new species yourself.
            </p>
            <div style={{ display: 'flex', gap: '10px', marginTop: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button type="button" onClick={handleResetFilters} className="btn btn-secondary">
                Reset Filters
              </button>
              {currentUser && (
                <button type="button" onClick={() => setIsAddAnimalOpen(true)} className="btn btn-primary">
                  Add New Species
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="species-grid">
            {sortedAnimals.map((animal) => (
              <AnimalCard
                key={animal._id || animal.id}
                animal={animal}
                commentCount={animal.ratingCount || 0}
                onClick={() => handleOpenAnimal(animal)}
              />
            ))}
          </div>
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <PawPrint size={16} style={{ color: 'var(--accent-forest)' }} />
            <span style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>Animal Feedback Community</span>
          </div>
          <span>&copy; 2026 · Field Observations, Species Ratings &amp; Wildlife Discovery</span>
        </div>
      </footer>

      {selectedAnimal && (
        <AnimalDetailModal
          animal={selectedAnimal}
          comments={activeAnimalComments}
          onClose={() => setSelectedAnimal(null)}
          onAddComment={handleAddComment}
          onLikeComment={handleLikeComment}
          onDeleteComment={handleDeleteComment}
          onUpdateComment={handleUpdateComment}
          onLikeAnimal={handleLikeAnimal}
          onOpenAuth={() => handleOpenAuth('login')}
          onShowToast={showToast}
        />
      )}

      {isAuthOpen && (
        <AuthModal
          isOpen={isAuthOpen}
          initialMode={authMode}
          onClose={() => setIsAuthOpen(false)}
          onShowToast={showToast}
        />
      )}

      {isAddAnimalOpen && (
        <AddAnimalModal
          isOpen={isAddAnimalOpen}
          onClose={() => setIsAddAnimalOpen(false)}
          onAnimalAdded={() => {
            loadAnimals();
          }}
          onShowToast={showToast}
        />
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
