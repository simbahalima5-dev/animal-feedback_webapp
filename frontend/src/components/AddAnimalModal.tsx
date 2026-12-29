'use client';

import React, { useState, useEffect } from 'react';
import { X, Plus, Sparkles, Upload, Image as ImageIcon } from 'lucide-react';
import { animalsApi } from '../lib/api';

interface AddAnimalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAnimalAdded: () => void;
  onShowToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

const IMAGE_PRESETS = [
  { label: 'African Lion', url: '/images/lion.jpg' },
  { label: 'Red Panda', url: '/images/red_panda.jpg' },
  { label: 'Humpback Whale', url: '/images/whale.jpg' },
  { label: 'Scarlet Macaw', url: '/images/macaw.jpg' },
  { label: 'Snow Leopard', url: '/images/snow_leopard.jpg' },
  { label: 'Golden Retriever', url: '/images/golden_retriever.jpg' },
];

export const AddAnimalModal: React.FC<AddAnimalModalProps> = ({
  isOpen,
  onClose,
  onAnimalAdded,
  onShowToast,
}) => {
  const [name, setName] = useState<string>('');
  const [scientificName, setScientificName] = useState<string>('');
  const [category, setCategory] = useState<string>('Mammals');
  const [habitat, setHabitat] = useState<string>('');
  const [diet, setDiet] = useState<string>('Carnivore');
  const [description, setDescription] = useState<string>('');
  const [imageUrl, setImageUrl] = useState<string>('/images/lion.jpg');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('/images/lion.jpg');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(imageUrl);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file, imageUrl]);

  if (!isOpen) return null;

  const resetForm = () => {
    setName('');
    setScientificName('');
    setCategory('Mammals');
    setHabitat('');
    setDiet('Carnivore');
    setDescription('');
    setImageUrl('/images/lion.jpg');
    setFile(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !habitat.trim() || !description.trim()) {
      onShowToast('Please fill out all required fields.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      if (file) {
        const formData = new FormData();
        formData.append('name', name.trim());
        formData.append('scientificName', scientificName.trim() || name.trim());
        formData.append('category', category);
        formData.append('habitat', habitat.trim());
        formData.append('diet', diet);
        formData.append('description', description.trim());
        formData.append('photo', file);

        await animalsApi.create(formData);
      } else {
        await animalsApi.create({
          name: name.trim(),
          scientificName: scientificName.trim() || name.trim(),
          category,
          image: imageUrl,
          imageUrl,
          habitat: habitat.trim(),
          diet,
          description: description.trim(),
        } as any);
      }

      onShowToast(`"${name.trim()}" added to the field guide!`, 'success');
      resetForm();
      onAnimalAdded();
      onClose();
    } catch (err: any) {
      onShowToast(err?.response?.data?.message || err.message || 'Failed to add species.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Add new species">
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '620px', padding: '32px' }}
      >
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Close modal"
        >
          <X size={18} />
        </button>

        <div style={{ marginBottom: '22px' }}>
          <span className="badge badge-forest" style={{ marginBottom: '10px' }}>
            <Sparkles size={12} /> Community Contribution
          </span>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.15 }}>
            Document a New Species
          </h2>
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.88rem', marginTop: '4px' }}>
            Add an animal profile with photography and habitat details for everyone to rate.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Live Photo Preview & Upload */}
          <div className="input-group">
            <label className="input-label">Species Photography</label>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '150px 1fr',
                gap: '14px',
                alignItems: 'center',
                padding: '12px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div
                style={{
                  width: '150px',
                  height: '104px',
                  borderRadius: 'var(--radius-sm)',
                  overflow: 'hidden',
                  backgroundColor: 'var(--bg-elevated)',
                  position: 'relative',
                }}
              >
                <img
                  src={previewUrl}
                  alt="Preview"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label className="btn btn-secondary btn-sm" style={{ width: 'fit-content', cursor: 'pointer' }}>
                  <Upload size={14} />
                  <span>{file ? 'Change Photo' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    style={{ display: 'none' }}
                  />
                </label>
                <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <ImageIcon size={13} />
                  {file ? file.name : 'Or pick a preset gallery image below'}
                </span>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '8px',
                marginTop: '10px',
              }}
            >
              {IMAGE_PRESETS.map((preset) => {
                const isSelected = imageUrl === preset.url && !file;
                return (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => {
                      setImageUrl(preset.url);
                      setFile(null);
                    }}
                    style={{
                      padding: '5px',
                      borderRadius: 'var(--radius-sm)',
                      border: isSelected ? '2px solid var(--accent-forest)' : '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--ink-primary)',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      style={{
                        width: '100%',
                        height: '40px',
                        objectFit: 'cover',
                        borderRadius: '5px',
                        marginBottom: '4px',
                      }}
                    />
                    <span
                      style={{
                        display: 'block',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div className="input-group">
              <label className="input-label" htmlFor="animal-name">
                Common Name *
              </label>
              <input
                id="animal-name"
                type="text"
                className="input-field"
                placeholder="e.g. Cheetah"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="animal-scientific">
                Scientific Name
              </label>
              <input
                id="animal-scientific"
                type="text"
                className="input-field"
                placeholder="e.g. Acinonyx jubatus"
                value={scientificName}
                onChange={(e) => setScientificName(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div className="input-group">
              <label className="input-label" htmlFor="animal-category">
                Category
              </label>
              <select
                id="animal-category"
                className="select-field"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Mammals">Mammals</option>
                <option value="Birds">Birds</option>
                <option value="Marine Life">Marine Life</option>
                <option value="Reptiles">Reptiles</option>
                <option value="Pets">Pets</option>
              </select>
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="animal-diet">
                Diet
              </label>
              <select
                id="animal-diet"
                className="select-field"
                value={diet}
                onChange={(e) => setDiet(e.target.value)}
              >
                <option value="Carnivore">Carnivore</option>
                <option value="Herbivore">Herbivore</option>
                <option value="Omnivore">Omnivore</option>
              </select>
            </div>
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="animal-habitat">
              Primary Habitat *
            </label>
            <input
              id="animal-habitat"
              type="text"
              className="input-field"
              placeholder="e.g. Sub-Saharan Savanna"
              value={habitat}
              onChange={(e) => setHabitat(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="animal-desc">
              Field Description *
            </label>
            <textarea
              id="animal-desc"
              rows={3}
              className="textarea-field"
              placeholder="Share key traits, behavior, and why this species is remarkable..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '4px' }}
          >
            <Plus size={17} />
            <span>{isSubmitting ? 'Publishing Species...' : 'Publish to Field Guide'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
