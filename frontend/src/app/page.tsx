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
import { filterFallbackAnimals, handleAnimalImageError, resolveAnimalImage } from '../data/fallbackAnimals';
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
  Award,
  ArrowRight,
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

function formatReviewDate(comment: Comment): string {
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

export default function HomePage() {
  const { currentUser } = useAuth();

  const [animals, setAnimals] = useState<Animal[]>([]);
  const [commentsMap, setCommentsMap] = useState<Record<string, Comment[]>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [commentsLoading, setCommentsLoading] = useState<boolean>(true);
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(false);

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [spotlightIndex, setSpotlightIndex] = useState<number>(0);

  // Front-page community reviews filter state
  const [feedStarFilter, setFeedStarFilter] = useState<string>('ALL');
  const [feedAnimalFilter, setFeedAnimalFilter] = useState<string>('ALL');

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

  // Load all comments for all loaded animals immediately on page open
  const loadAllComments = useCallback(async (animalList: Animal[]) => {
    setCommentsLoading(true);
    try {
      // Fast single-request path when backend supports GET /api/comments
      const all = await commentsApi.getAll();
      const grouped: Record<string, Comment[]> = {};
      animalList.forEach((a) => {
        const id = a._id || a.id || '';
        if (id) grouped[id] = [];
      });
      all.forEach((c) => {
        const key = String(c.animalId);
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(c);
      });
      setCommentsMap(grouped);
    } catch {
      // Seamless fallback for existing backend instances: fetch comments per animal in parallel
      const entries = await Promise.all(
        animalList.map(async (animal) => {
          const id = animal._id || animal.id || '';
          if (!id) return [id, [] as Comment[]] as const;
          try {
            const list = await commentsApi.getByAnimal(id);
            return [id, list] as const;
          } catch {
            return [id, [] as Comment[]] as const;
          }
        })
      );
      const grouped: Record<string, Comment[]> = {};
      entries.forEach(([id, list]) => {
        if (id) grouped[id] = list;
      });
      setCommentsMap(grouped);
    } finally {
      setCommentsLoading(false);
    }
  }, []);

  const loadAnimals = useCallback(async () => {
    try {
      const data = await animalsApi.getAll(activeCategory, searchTerm);
      const isUnfiltered = activeCategory === 'All' && !searchTerm.trim();
      if (isUnfiltered && data.length === 0) {
        // Database is empty: show the built-in catalog so pictures always appear
        setIsOfflineMode(true);
        setAnimals(filterFallbackAnimals(activeCategory, searchTerm));
        setCommentsMap({});
        setCommentsLoading(false);
        return;
      }
      setIsOfflineMode(data.some((a) => String(a._id || a.id || '').startsWith('seed-')));
      setAnimals(data);
      // Immediately load ratings & comments for all animals on the front page
      await loadAllComments(data);
    } catch (err) {
      console.error('Failed to load animals from API, using built-in catalog:', err);
      // Backend / database unreachable: fall back to built-in animals with local pictures
      setIsOfflineMode(true);
      setAnimals(filterFallbackAnimals(activeCategory, searchTerm));
      setCommentsMap({});
      setCommentsLoading(false);
    } finally {
      setLoading(false);
    }
  }, [activeCategory, searchTerm, loadAllComments]);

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
    if (animalId && !animalId.startsWith('seed-')) {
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
    if (animalId.startsWith('seed-')) {
      const localComment: Comment = {
        _id: `local-${Date.now()}`,
        animalId,
        username: currentUser?.username || 'guest',
        avatarColor: payload.avatarColor || currentUser?.avatarColor || '#1b4d3e',
        rating: payload.rating,
        tag: payload.tag,
        text: payload.text,
        createdAt: new Date().toISOString(),
        likes: 0,
        likedBy: [],
      };
      setCommentsMap((prev) => ({
        ...prev,
        [animalId]: [localComment, ...(prev[animalId] || [])],
      }));
      setSelectedAnimal((prev) =>
        prev
          ? { ...prev, ratingCount: prev.ratingCount + 1, ratingSum: prev.ratingSum + payload.rating }
          : null
      );
      setAnimals((prev) =>
        prev.map((a) =>
          (a._id || a.id) === animalId
            ? { ...a, ratingCount: a.ratingCount + 1, ratingSum: a.ratingSum + payload.rating }
            : a
        )
      );
      showToast('Review added locally while server reconnects.', 'info');
      return;
    }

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

      setAnimals((prev) =>
        prev.map((a) =>
          (a._id || a.id) === animalId
            ? { ...a, ratingCount: a.ratingCount + 1, ratingSum: a.ratingSum + payload.rating }
            : a
        )
      );
    } catch (err: any) {
      showToast(err?.response?.data?.message || err.message || 'Failed to submit comment.', 'error');
    }
  };

  const handleLikeCommentForAnimal = async (animalId: string, commentId: string) => {
    if (!currentUser) {
      handleOpenAuth('login');
      showToast('Sign in to mark reviews as helpful.', 'info');
      return;
    }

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

  const handleLikeComment = async (commentId: string) => {
    if (!selectedAnimal) return;
    const animalId = selectedAnimal._id || selectedAnimal.id || '';
    await handleLikeCommentForAnimal(animalId, commentId);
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
        setAnimals((prev) =>
          prev.map((a) =>
            (a._id || a.id) === animalId
              ? {
                  ...a,
                  ratingCount: Math.max(0, a.ratingCount - 1),
                  ratingSum: Math.max(0, a.ratingSum - existing.rating),
                }
              : a
          )
        );
      }

      showToast('Review removed.', 'info');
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
    if (animalId.startsWith('seed-')) {
      const username = currentUser?.username || 'guest';
      const toggleLocalLike = (animal: Animal): Animal => {
        const currentLikedBy = animal.likedBy || [];
        const alreadyLiked = currentLikedBy.includes(username);
        const nextLikedBy = alreadyLiked
          ? currentLikedBy.filter((u) => u !== username)
          : Array.from(new Set([...currentLikedBy, username]));
        const nextCount = alreadyLiked
          ? Math.max(0, (animal.likeCount || 0) - 1)
          : (animal.likeCount || 0) + 1;
        return { ...animal, likeCount: nextCount, likedBy: nextLikedBy };
      };
      setSelectedAnimal((prev) => (prev ? toggleLocalLike(prev) : null));
      setAnimals((prev) => prev.map((a) => ((a._id || a.id) === animalId ? toggleLocalLike(a) : a)));
      return;
    }
    try {
      const res = await animalsApi.likeAnimal(animalId);
      const username = currentUser?.username;

      const applyLikeUpdate = (animal: Animal): Animal => {
        const currentLikedBy = animal.likedBy || [];
        let nextLikedBy = currentLikedBy;
        if (username) {
          nextLikedBy = res.liked
            ? Array.from(new Set([...currentLikedBy, username]))
            : currentLikedBy.filter((u) => u !== username);
        }
        return { ...animal, likeCount: res.likeCount, likedBy: nextLikedBy };
      };

      setSelectedAnimal((prev) => (prev ? applyLikeUpdate(prev) : null));
      setAnimals((prev) => prev.map((a) => ((a._id || a.id) === animalId ? applyLikeUpdate(a) : a)));
    } catch (err: any) {
      showToast(err?.response?.data?.message || err.message || 'Failed to like animal.', 'error');
    }
  };

  // Lookup map of animals by ID
  const animalsById = useMemo(() => {
    const map: Record<string, Animal> = {};
    animals.forEach((a) => {
      const id = a._id || a.id || '';
      if (id) map[id] = a;
    });
    return map;
  }, [animals]);

  // Flat list of ALL comments across all currently loaded animals, newest first
  const allComments = useMemo(() => {
    const combined: Comment[] = [];
    const seen = new Set<string>();
    animals.forEach((animal) => {
      const id = animal._id || animal.id || '';
      const list = commentsMap[id] || [];
      list.forEach((c) => {
        const cid = c._id || c.id || `${id}-${c.username}-${c.createdAt || c.text}`;
        if (!seen.has(cid)) {
          seen.add(cid);
          combined.push(c);
        }
      });
    });

    return combined.sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    });
  }, [animals, commentsMap]);

  // Filtered community feed on front page
  const filteredFeedComments = useMemo(() => {
    return allComments.filter((c) => {
      const matchesStar = feedStarFilter === 'ALL' || c.rating === parseInt(feedStarFilter, 10);
      const matchesAnimal = feedAnimalFilter === 'ALL' || String(c.animalId) === feedAnimalFilter;
      return matchesStar && matchesAnimal;
    });
  }, [allComments, feedStarFilter, feedAnimalFilter]);

  // Featured carousel items
  const featuredAnimals = useMemo(() => {
    const featured = animals.filter((a) => a.featured);
    return featured.length > 0 ? featured : animals.slice(0, 1);
  }, [animals]);

  const safeSpotlightIndex = featuredAnimals.length > 0 ? spotlightIndex % featuredAnimals.length : 0;
  const featuredAnimal = featuredAnimals[safeSpotlightIndex];
  const featuredComments = featuredAnimal
    ? commentsMap[featuredAnimal._id || featuredAnimal.id || ''] || []
    : [];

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
        return list.sort((a, b) => {
          const countA = (commentsMap[a._id || a.id || ''] || []).length || a.ratingCount || 0;
          const countB = (commentsMap[b._id || b.id || ''] || []).length || b.ratingCount || 0;
          return countB - countA;
        });
      case 'likes':
        return list.sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0));
      case 'name':
        return list.sort((a, b) => a.name.localeCompare(b.name));
      case 'featured':
      default:
        return list;
    }
  }, [animals, sortBy, commentsMap]);

  // Community totals
  const totalRatingCount = useMemo(
    () => animals.reduce((sum, a) => sum + (a.ratingCount || 0), 0),
    [animals]
  );
  const totalRatingSum = useMemo(
    () => animals.reduce((sum, a) => sum + (a.ratingSum || 0), 0),
    [animals]
  );
  const overallAvgRating = useMemo(() => {
    if (totalRatingCount > 0) return (totalRatingSum / totalRatingCount).toFixed(1);
    if (allComments.length > 0) {
      const sum = allComments.reduce((acc, c) => acc + (c.rating || 0), 0);
      return (sum / allComments.length).toFixed(1);
    }
    return null;
  }, [totalRatingCount, totalRatingSum, allComments]);

  const totalCommentsCount = allComments.length > 0 ? allComments.length : totalRatingCount;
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
    setFeedStarFilter('ALL');
    setFeedAnimalFilter('ALL');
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
        {isOfflineMode && !loading && (
          <div
            role="status"
            style={{
              marginBottom: '20px',
              padding: '12px 16px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--accent-amber-soft)',
              border: '1px solid rgba(212, 137, 23, 0.3)',
              color: 'var(--ink-primary)',
              fontSize: '0.86rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <span>
              <strong>Showing the built-in species catalog.</strong> Live ratings and comments couldn&apos;t be loaded from the server right now.
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadAnimals()}>
              Retry
            </button>
          </div>
        )}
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

                {featuredComments.length > 0 && (
                  <div className="hero-quote-box">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px', gap: '8px' }}>
                      <span style={{ fontWeight: 700, color: 'var(--ink-primary)', fontSize: '0.78rem' }}>
                        Latest from @{featuredComments[0].username}
                      </span>
                      <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: 'var(--accent-amber)', fontWeight: 700, fontSize: '0.76rem' }}>
                        <Star size={11} fill="currentColor" stroke="none" /> {featuredComments[0].rating}.0
                      </span>
                    </div>
                    <p style={{ margin: 0, lineHeight: 1.45 }}>&ldquo;{featuredComments[0].text}&rdquo;</p>
                  </div>
                )}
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
              <img
                src={resolveAnimalImage(featuredAnimal)}
                alt={featuredAnimal.name}
                onError={(e) => handleAnimalImageError(e, featuredAnimal)}
              />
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
                  ? 'All species, live star ratings, and community comments at a glance.'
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
              <a
                href="#community-reviews"
                className="stat-item"
                style={{ textDecoration: 'none', color: 'inherit' }}
                title="Jump to all community comments"
              >
                <MessageSquare size={15} style={{ color: 'var(--accent-terracotta)' }} />
                <strong>{totalCommentsCount}</strong>
                <span>Comments</span>
              </a>
              <div className="stat-divider" />
              <div className="stat-item">
                <Star size={15} fill="var(--accent-amber)" stroke="var(--accent-amber)" />
                <strong>{overallAvgRating ?? '—'}</strong>
                <span>Avg Rating</span>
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

        {/* All Animals Grid (with Ratings & Inline Comments on every card) */}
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
                  <div className="skeleton" style={{ height: '54px', width: '100%' }} />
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
            {sortedAnimals.map((animal) => {
              const animalId = animal._id || animal.id || '';
              return (
                <AnimalCard
                  key={animalId}
                  animal={animal}
                  comments={commentsMap[animalId] || []}
                  onClick={() => handleOpenAnimal(animal)}
                />
              );
            })}
          </div>
        )}

        {/* Front-Page All Community Ratings & Comments Stream */}
        <section id="community-reviews" className="reviews-section" aria-label="All community ratings and comments">
          <div className="discovery-top">
            <div>
              <h2 className="section-heading">
                Community <em>Ratings &amp; Comments</em>
              </h2>
              <p className="section-subheading">
                Live observations and star ratings shared across every animal in the directory.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <select
                aria-label="Filter comments by animal"
                className="sort-select"
                value={feedAnimalFilter}
                onChange={(e) => setFeedAnimalFilter(e.target.value)}
              >
                <option value="ALL">All Animals ({animals.length})</option>
                {animals.map((a) => {
                  const id = a._id || a.id || '';
                  const count = (commentsMap[id] || []).length;
                  return (
                    <option key={id} value={id}>
                      {a.name} ({count})
                    </option>
                  );
                })}
              </select>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                {['ALL', '5', '4', '3', '2', '1'].map((val) => (
                  <button
                    key={val}
                    type="button"
                    className={`tag-option ${feedStarFilter === val ? 'selected' : ''}`}
                    style={{ padding: '5px 12px', fontSize: '0.78rem' }}
                    onClick={() => setFeedStarFilter(val)}
                  >
                    {val === 'ALL' ? 'All Stars' : `${val}★`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Community KPI Summary Cards */}
          <div className="reviews-summary-grid">
            <div className="summary-kpi-card">
              <div
                className="summary-kpi-icon"
                style={{ backgroundColor: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' }}
              >
                <Star size={20} fill="currentColor" />
              </div>
              <div>
                <div className="summary-kpi-value">{overallAvgRating ? `${overallAvgRating} / 5` : 'No ratings'}</div>
                <div className="summary-kpi-label">Overall Community Rating</div>
              </div>
            </div>

            <div className="summary-kpi-card">
              <div
                className="summary-kpi-icon"
                style={{ backgroundColor: 'var(--accent-forest-soft)', color: 'var(--accent-forest)' }}
              >
                <MessageSquare size={20} />
              </div>
              <div>
                <div className="summary-kpi-value">{allComments.length}</div>
                <div className="summary-kpi-label">Total Comments Posted</div>
              </div>
            </div>

            <div className="summary-kpi-card">
              <div
                className="summary-kpi-icon"
                style={{ backgroundColor: 'var(--accent-terracotta-soft)', color: 'var(--accent-terracotta)' }}
              >
                <Award size={20} />
              </div>
              <div>
                <div className="summary-kpi-value">
                  {animals.filter((a) => (commentsMap[a._id || a.id || ''] || []).length > 0 || a.ratingCount > 0).length} / {animals.length}
                </div>
                <div className="summary-kpi-label">Species Reviewed</div>
              </div>
            </div>

            <div className="summary-kpi-card">
              <div
                className="summary-kpi-icon"
                style={{ backgroundColor: 'var(--accent-rose-soft)', color: 'var(--accent-rose)' }}
              >
                <Heart size={20} fill="currentColor" />
              </div>
              <div>
                <div className="summary-kpi-value">{totalLikes}</div>
                <div className="summary-kpi-label">Total Species Likes</div>
              </div>
            </div>
          </div>

          {/* Comments Stream */}
          {commentsLoading ? (
            <div className="reviews-feed-grid" aria-busy="true">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="feed-review-card">
                  <div className="skeleton" style={{ height: '30px', width: '48%' }} />
                  <div className="skeleton" style={{ height: '18px', width: '75%' }} />
                  <div className="skeleton" style={{ height: '48px', width: '100%' }} />
                </div>
              ))}
            </div>
          ) : filteredFeedComments.length === 0 ? (
            <div className="empty-state" style={{ padding: '48px 24px' }}>
              <div className="empty-state-icon">
                <MessageSquare size={24} />
              </div>
              <h3 style={{ fontSize: '1.25rem' }}>
                {allComments.length === 0
                  ? 'No community comments yet'
                  : 'No comments match the selected filter'}
              </h3>
              <p style={{ color: 'var(--ink-secondary)', maxWidth: '44ch', fontSize: '0.9rem' }}>
                {allComments.length === 0
                  ? 'Click any animal above to leave the very first rating and observation.'
                  : 'Reset the star or animal filter to see all community feedback.'}
              </p>
              {allComments.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setFeedStarFilter('ALL');
                    setFeedAnimalFilter('ALL');
                  }}
                  className="btn btn-secondary btn-sm"
                >
                  Show All Comments
                </button>
              ) : (
                featuredAnimal && (
                  <button
                    type="button"
                    onClick={() => handleOpenAnimal(featuredAnimal)}
                    className="btn btn-primary btn-sm"
                  >
                    Review {featuredAnimal.name}
                  </button>
                )
              )}
            </div>
          ) : (
            <div className="reviews-feed-grid">
              {filteredFeedComments.map((comment) => {
                const commentId = comment._id || comment.id || '';
                const linkedAnimal = animalsById[String(comment.animalId)];
                const isLiked = Boolean(currentUser && comment.likedBy?.includes(currentUser.username));

                return (
                  <article key={commentId} className="feed-review-card">
                    <div className="review-card-header">
                      {linkedAnimal ? (
                        <button
                          type="button"
                          className="feed-animal-pill"
                          onClick={() => handleOpenAnimal(linkedAnimal)}
                        >
                          <img
                            src={resolveAnimalImage(linkedAnimal)}
                            alt={linkedAnimal.name}
                            className="feed-animal-thumb"
                            onError={(e) => handleAnimalImageError(e, linkedAnimal)}
                          />
                          <span>{linkedAnimal.name}</span>
                          <ArrowRight size={13} />
                        </button>
                      ) : (
                        <span className="badge badge-forest">Wildlife Review</span>
                      )}

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {comment.tag && <span className="badge badge-forest">#{comment.tag}</span>}
                        <span className="badge badge-amber mono">
                          <Star size={11} fill="currentColor" stroke="none" /> {comment.rating}.0
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        className="user-avatar"
                        style={{
                          width: '34px',
                          height: '34px',
                          backgroundColor: comment.avatarColor || '#1b4d3e',
                        }}
                      >
                        {comment.username.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>@{comment.username}</div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--ink-muted)' }}>
                          {formatReviewDate(comment)}
                        </div>
                      </div>
                    </div>

                    <p style={{ fontSize: '0.92rem', color: 'var(--ink-primary)', lineHeight: 1.6, margin: 0 }}>
                      {comment.text}
                    </p>

                    <div className="review-card-footer" style={{ marginTop: 'auto' }}>
                      <button
                        type="button"
                        className={`helpful-btn ${isLiked ? 'liked' : ''}`}
                        onClick={() => handleLikeCommentForAnimal(String(comment.animalId), commentId)}
                      >
                        <Heart size={14} fill={isLiked ? 'currentColor' : 'none'} />
                        <span className="mono">{comment.likes || 0}</span>
                        <span>Helpful</span>
                      </button>

                      {linkedAnimal && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleOpenAnimal(linkedAnimal)}
                          style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                        >
                          Open Dossier <ArrowRight size={13} />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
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
