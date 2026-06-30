import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useProductContext } from '../../context/ProductContext';
import { productApi } from '../../api/productApi';
import { Plus, Edit3, Trash2, Search, X, Loader, SlidersHorizontal, Image as ImageIcon } from 'lucide-react';
import { useCategories } from '../../hooks/useCategories';
import { normalizeAttributes } from '../../utils/normalizeAttributes';
import { parseProductImages } from '../../utils/parseProductImages';
import { parseProductHighlights } from '../../utils/parseProductHighlights';
import { parseProductSpecs } from '../../utils/parseProductSpecs';
import { APP_NAME, DEFAULT_PRODUCT_BRAND } from '../../constants/brand';
import { normalizeImageUrl, normalizeImageList } from '../../utils/productImage';
import ProductThumbnail from '../../components/ProductImage/ProductThumbnail';

function ProductsManagement() {
  const { products, addProduct, updateProduct, deleteProduct, loading } = useProductContext();
  const { categories } = useCategories();

  // Dynamically map categories to subcategories
  const categorySubcategories = {};
  categories.forEach((cat) => {
    categorySubcategories[cat.slug] = (cat.subcategories || []).map((sub) => ({
      label: sub.name,
      value: sub.slug,
    }));
  });

  // Dynamically map subcategories to subsections
  const subcategorySubsections = {};
  categories.forEach((cat) => {
    (cat.subcategories || []).forEach((sub) => {
      subcategorySubsections[sub.slug] = (sub.subsections || []).map((ss) => ({
        label: ss.name,
        value: ss.slug,
      }));
    });
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  
  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isEditLoading, setIsEditLoading] = useState(false);
  const [isEditSaving, setIsEditSaving] = useState(false);
  const [currentProduct, setCurrentProduct] = useState(null);
  const [editForm, setEditForm] = useState(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('hand');
  const [formSubcategory, setFormSubcategory] = useState('');
  const [formSubsection, setFormSubsection] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formStock, setFormStock] = useState('');
  const [formImage, setFormImage] = useState('');
  const [formImages, setFormImages] = useState([]);
  const [formAttributes, setFormAttributes] = useState([]);
  const [formHighlights, setFormHighlights] = useState([]);
  const [formSpecs, setFormSpecs] = useState([]);

  // Image URLs repeater
  const addImageField = () => setFormImages((prev) => [...prev, '']);
  const removeImageField = (i) => setFormImages((prev) => prev.filter((_, idx) => idx !== i));
  const updateImageField = (i, val) => setFormImages((prev) => prev.map((img, idx) => (idx === i ? val : img)));

  const formatImagesForSave = () => normalizeImageList(formImages);

  // Attributes — { title, types: string[] }
  const addAttributeField = () => {
    setFormAttributes([...formAttributes, { title: '', types: [''] }]);
  };
  const removeAttributeField = (index) => {
    setFormAttributes(formAttributes.filter((_, i) => i !== index));
  };
  const updateAttributeField = (index, key, val) => {
    setFormAttributes(formAttributes.map((attr, i) => (i === index ? { ...attr, [key]: val } : attr)));
  };
  const addAttributeTypeField = (attrIndex) => {
    setFormAttributes(formAttributes.map((attr, i) => (
      i === attrIndex ? { ...attr, types: [...attr.types, ''] } : attr
    )));
  };
  const removeAttributeTypeField = (attrIndex, typeIndex) => {
    setFormAttributes(formAttributes.map((attr, i) => (
      i === attrIndex
        ? { ...attr, types: attr.types.filter((_, ti) => ti !== typeIndex) }
        : attr
    )));
  };
  const updateAttributeTypeField = (attrIndex, typeIndex, val) => {
    setFormAttributes(formAttributes.map((attr, i) => (
      i === attrIndex
        ? { ...attr, types: attr.types.map((type, ti) => (ti === typeIndex ? val : type)) }
        : attr
    )));
  };

  const formatAttributesForSave = (attributes = formAttributes) => normalizeAttributes(
    attributes
      .filter((attr) => attr.title.trim() !== '')
      .map((attr) => ({
        title: attr.title.trim(),
        types: (attr.types || []).map((type) => type.trim()).filter(Boolean),
      }))
  );

  const buildEditFormFromProduct = (product) => ({
    name: product.title || '',
    category: product.category || 'hand',
    subcategory: product.subcategory || categorySubcategories[product.category]?.[0]?.value || '',
    subsection: product.subsection || subcategorySubsections[product.subcategory || '']?.[0]?.value || '',
    price: product.price != null ? String(product.price) : '',
    stock: product.stock != null ? String(product.stock) : '',
    image: normalizeImageUrl(product.image) || product.image || '',
    images: parseProductImages(product.images).map((url) => normalizeImageUrl(url) || url),
    attributes: normalizeAttributes(product.attributes).map((attr) => ({
      title: attr.title,
      types: attr.types?.length > 0 ? [...attr.types] : [''],
    })),
    highlights: (() => {
      const list = parseProductHighlights(product.highlights);
      return list.length > 0 ? list : [''];
    })(),
    specs: (() => {
      const list = parseProductSpecs(product.specs);
      return list.length > 0 ? list : [{ name: '', value: '' }];
    })(),
  });

  const patchEditForm = (patch) => setEditForm((prev) => (prev ? { ...prev, ...patch } : prev));

  const renderAttributeFields = () => (
    <div className="space-y-3 pt-4 border-t border-gray-800">
      <div className="flex items-center justify-between select-none">
        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Product Attributes</span>
        <button
          type="button"
          onClick={addAttributeField}
          className="px-2.5 py-1.5 bg-[#1f2937] hover:bg-gray-800 border border-gray-800 rounded-lg text-[10px] font-bold text-white transition-colors cursor-pointer"
        >
          + Add Attribute
        </button>
      </div>
      {formAttributes.map((attr, idx) => (
        <div key={idx} className="flex gap-2.5 items-start p-3 bg-gray-900/40 border border-gray-800 rounded-xl relative group">
          <div className="flex-1 space-y-3">
            <input
              type="text"
              placeholder="Attribute Title (e.g. Material Of Lens)"
              value={attr.title}
              onChange={(e) => updateAttributeField(idx, 'title', e.target.value)}
              className="w-full px-3 py-2 bg-[#1f2937]/50 border border-gray-800 rounded-lg text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
            />
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Types</span>
                <button
                  type="button"
                  onClick={() => addAttributeTypeField(idx)}
                  className="px-2 py-1 bg-[#1f2937] hover:bg-gray-800 border border-gray-800 rounded-md text-[10px] font-bold text-white transition-colors cursor-pointer"
                >
                  + Add Type
                </button>
              </div>
              {(attr.types || ['']).map((type, typeIdx) => (
                <div key={typeIdx} className="flex gap-2 items-center">
                  <input
                    type="text"
                    placeholder="e.g. ISO5, IR11"
                    value={type}
                    onChange={(e) => updateAttributeTypeField(idx, typeIdx, e.target.value)}
                    className="flex-1 px-3 py-2 bg-[#1f2937]/50 border border-gray-800 rounded-lg text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                  />
                  <button
                    type="button"
                    onClick={() => removeAttributeTypeField(idx, typeIdx)}
                    disabled={(attr.types || ['']).length === 1}
                    className="text-red-500 hover:text-red-400 p-1 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => removeAttributeField(idx)}
            className="text-red-500 hover:text-red-400 p-1 cursor-pointer mt-1"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );

  const addHighlightField = () => {
    setFormHighlights((prev) => [...prev, '']);
  };
  const removeHighlightField = (index) => {
    setFormHighlights((prev) => prev.filter((_, i) => i !== index));
  };
  const updateHighlightField = (index, val) => {
    setFormHighlights((prev) => prev.map((hl, i) => (i === index ? val : hl)));
  };

  const addEditAttributeField = () => {
    setEditForm((prev) => prev
      ? { ...prev, attributes: [...prev.attributes, { title: '', types: [''] }] }
      : prev);
  };
  const removeEditAttributeField = (index) => {
    setEditForm((prev) => prev
      ? { ...prev, attributes: prev.attributes.filter((_, i) => i !== index) }
      : prev);
  };
  const updateEditAttributeField = (index, key, val) => {
    setEditForm((prev) => prev
      ? {
          ...prev,
          attributes: prev.attributes.map((attr, i) => (i === index ? { ...attr, [key]: val } : attr)),
        }
      : prev);
  };
  const addEditAttributeTypeField = (attrIndex) => {
    setEditForm((prev) => prev
      ? {
          ...prev,
          attributes: prev.attributes.map((attr, i) => (
            i === attrIndex ? { ...attr, types: [...(attr.types || []), ''] } : attr
          )),
        }
      : prev);
  };
  const removeEditAttributeTypeField = (attrIndex, typeIndex) => {
    setEditForm((prev) => prev
      ? {
          ...prev,
          attributes: prev.attributes.map((attr, i) => (
            i === attrIndex
              ? { ...attr, types: (attr.types || []).filter((_, ti) => ti !== typeIndex) }
              : attr
          )),
        }
      : prev);
  };
  const updateEditAttributeTypeField = (attrIndex, typeIndex, val) => {
    setEditForm((prev) => prev
      ? {
          ...prev,
          attributes: prev.attributes.map((attr, i) => (
            i === attrIndex
              ? {
                  ...attr,
                  types: (attr.types || []).map((type, ti) => (ti === typeIndex ? val : type)),
                }
              : attr
          )),
        }
      : prev);
  };
  const addEditHighlightField = () => {
    setEditForm((prev) => prev ? { ...prev, highlights: [...prev.highlights, ''] } : prev);
  };
  const removeEditHighlightField = (index) => {
    setEditForm((prev) => prev ? { ...prev, highlights: prev.highlights.filter((_, i) => i !== index) } : prev);
  };
  const updateEditHighlightField = (index, val) => {
    setEditForm((prev) => prev
      ? { ...prev, highlights: prev.highlights.map((hl, i) => (i === index ? val : hl)) }
      : prev);
  };
  const addEditImageField = () => {
    setEditForm((prev) => prev ? { ...prev, images: [...prev.images, ''] } : prev);
  };
  const removeEditImageField = (index) => {
    setEditForm((prev) => prev ? { ...prev, images: prev.images.filter((_, i) => i !== index) } : prev);
  };
  const updateEditImageField = (index, val) => {
    setEditForm((prev) => prev
      ? { ...prev, images: prev.images.map((img, i) => (i === index ? val : img)) }
      : prev);
  };
  const addEditSpecField = () => {
    setEditForm((prev) => prev ? { ...prev, specs: [...prev.specs, { name: '', value: '' }] } : prev);
  };
  const removeEditSpecField = (index) => {
    setEditForm((prev) => prev ? { ...prev, specs: prev.specs.filter((_, i) => i !== index) } : prev);
  };
  const updateEditSpecField = (index, key, val) => {
    setEditForm((prev) => prev
      ? {
          ...prev,
          specs: prev.specs.map((spec, i) => (i === index ? { ...spec, [key]: val } : spec)),
        }
      : prev);
  };
  const handleEditCategoryChange = (catVal) => {
    const subcats = categorySubcategories[catVal] || [];
    const firstSub = subcats[0]?.value || '';
    const subSecs = subcategorySubsections[firstSub] || [];
    patchEditForm({
      category: catVal,
      subcategory: firstSub,
      subsection: subSecs[0]?.value || '',
    });
  };
  const handleEditSubcategoryChange = (subVal) => {
    const subSecs = subcategorySubsections[subVal] || [];
    patchEditForm({
      subcategory: subVal,
      subsection: subSecs[0]?.value || '',
    });
  };

  const renderEditAttributeFields = () => {
    if (!editForm) return null;

    return (
      <div className="space-y-3 pt-4 border-t border-gray-800">
        <div className="flex items-center justify-between select-none">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Product Attributes</span>
          <button
            type="button"
            onClick={addEditAttributeField}
            className="px-2.5 py-1.5 bg-[#1f2937] hover:bg-gray-800 border border-gray-800 rounded-lg text-[10px] font-bold text-white transition-colors cursor-pointer"
          >
            + Add Attribute
          </button>
        </div>
        {editForm.attributes.map((attr, idx) => (
          <div key={`edit-attr-${idx}`} className="flex gap-2.5 items-start p-3 bg-gray-900/40 border border-gray-800 rounded-xl relative group">
            <div className="flex-1 space-y-3">
              <input
                type="text"
                placeholder="Attribute Title (e.g. Material Of Lens)"
                value={attr.title}
                onChange={(e) => updateEditAttributeField(idx, 'title', e.target.value)}
                className="w-full px-3 py-2 bg-[#1f2937]/50 border border-gray-800 rounded-lg text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
              />
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Types</span>
                  <button
                    type="button"
                    onClick={() => addEditAttributeTypeField(idx)}
                    className="px-2 py-1 bg-[#1f2937] hover:bg-gray-800 border border-gray-800 rounded-md text-[10px] font-bold text-white transition-colors cursor-pointer"
                  >
                    + Add Type
                  </button>
                </div>
                {(attr.types || ['']).map((type, typeIdx) => (
                  <div key={`edit-type-${idx}-${typeIdx}`} className="flex gap-2 items-center">
                    <input
                      type="text"
                      placeholder="e.g. ISO5, IR11"
                      value={type}
                      onChange={(e) => updateEditAttributeTypeField(idx, typeIdx, e.target.value)}
                      className="flex-1 px-3 py-2 bg-[#1f2937]/50 border border-gray-800 rounded-lg text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                    />
                    <button
                      type="button"
                      onClick={() => removeEditAttributeTypeField(idx, typeIdx)}
                      disabled={(attr.types || ['']).length === 1}
                      className="text-red-500 hover:text-red-400 p-1 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => removeEditAttributeField(idx)}
              className="text-red-500 hover:text-red-400 p-1 cursor-pointer mt-1"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    );
  };

  const addSpecField = () => {
    setFormSpecs([...formSpecs, { name: '', value: '' }]);
  };
  const removeSpecField = (index) => {
    setFormSpecs(formSpecs.filter((_, i) => i !== index));
  };
  const updateSpecField = (index, key, val) => {
    setFormSpecs(formSpecs.map((spec, i) => i === index ? { ...spec, [key]: val } : spec));
  };

  // Helper to change category and auto-select its first subcategory and subsection
  const handleCategoryChange = (catVal) => {
    setFormCategory(catVal);
    const subcats = categorySubcategories[catVal] || [];
    const firstSub = subcats[0]?.value || '';
    setFormSubcategory(firstSub);
    const subSecs = subcategorySubsections[firstSub] || [];
    setFormSubsection(subSecs[0]?.value || '');
  };

  // Helper to change subcategory and auto-select its first subsection
  const handleSubcategoryChange = (subVal) => {
    setFormSubcategory(subVal);
    const subSecs = subcategorySubsections[subVal] || [];
    setFormSubsection(subSecs[0]?.value || '');
  };

  // Delete product action
  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await deleteProduct(id);
      } catch (err) {
        alert('Failed to delete product: ' + (err?.response?.data?.message || err.message || 'Unknown error'));
      }
    }
  };

  // Open add modal
  const openAddModal = () => {
    const defaultCat = categories[0]?.slug || 'hand';
    const defaultSub = categorySubcategories[defaultCat]?.[0]?.value || '';
    const defaultSubSec = subcategorySubsections[defaultSub]?.[0]?.value || '';
    setFormName('');
    setFormCategory(defaultCat);
    setFormSubcategory(defaultSub);
    setFormSubsection(defaultSubSec);
    setFormPrice('');
    setFormStock('');
    setFormImage('https://images.unsplash.com/photo-1590786275628-309e52d713be?q=80&w=600');
    setFormImages([]);
    setFormAttributes([]);
    setFormHighlights([]);
    setFormSpecs([]);
    setIsAddOpen(true);
  };

  // Handle add submit
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!formName || !formPrice || formStock === '') return;

    const formattedAttributes = formatAttributesForSave();

    const formattedHighlights = formHighlights
      .map(hl => hl.trim())
      .filter(hl => hl !== '');

    const formattedSpecs = formSpecs
      .filter(spec => spec.name.trim() !== '')
      .map(spec => ({
        name: spec.name.trim(),
        value: spec.value.trim()
      }));

    const formattedImages = formatImagesForSave();

    const newProduct = {
      title: formName,
      category: formCategory,
      subcategory: formSubcategory,
      subsection: formSubsection || null,
      price: Number(formPrice),
      stock: Number(formStock),
      image: normalizeImageUrl(formImage) || 'https://images.unsplash.com/photo-1590786275628-309e52d713be?q=80&w=600',
      images: formattedImages.length > 0 ? formattedImages : null,
      brand: DEFAULT_PRODUCT_BRAND,
      rating: 4.5,
      dateAdded: new Date().toISOString().split('T')[0],
      attributes: formattedAttributes,
      highlights: formattedHighlights.length > 0 ? formattedHighlights : null,
      specs: formattedSpecs.length > 0 ? formattedSpecs : null,
    };

    try {
      await addProduct(newProduct);
      setIsAddOpen(false);
    } catch (err) {
      alert('Failed to add product: ' + (err?.response?.data?.message || err.message || 'Unknown error'));
    }
  };

  // Open edit modal — isolated editForm state, fetched fresh from API
  const openEditModal = async (product) => {
    setIsAddOpen(false);
    setEditForm(null);
    setCurrentProduct(product);
    setIsEditLoading(true);
    setIsEditOpen(true);

    try {
      const fullProduct = await productApi.getById(product.id);
      setCurrentProduct(fullProduct);
      setEditForm(buildEditFormFromProduct(fullProduct));
    } catch (err) {
      console.warn('Failed to load full product details, using cached data.', err);
      setEditForm(buildEditFormFromProduct(product));
    } finally {
      setIsEditLoading(false);
    }
  };

  const closeEditModal = () => {
    setIsEditOpen(false);
    setEditForm(null);
    setCurrentProduct(null);
    setIsEditSaving(false);
  };

  // Handle edit submit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editForm || !currentProduct) return;
    if (!editForm.name || !editForm.price || editForm.stock === '') return;

    const formattedAttributes = formatAttributesForSave(editForm.attributes);

    const formattedHighlights = editForm.highlights
      .map((hl) => hl.trim())
      .filter((hl) => hl !== '');

    const formattedSpecs = editForm.specs
      .filter((spec) => spec.name.trim() !== '')
      .map((spec) => ({
        name: spec.name.trim(),
        value: spec.value.trim(),
      }));

    const formattedImages = normalizeImageList(editForm.images);

    setIsEditSaving(true);
    try {
      await updateProduct(currentProduct.id, {
        title: editForm.name,
        category: editForm.category,
        subcategory: editForm.subcategory,
        subsection: editForm.subsection || null,
        price: Number(editForm.price),
        stock: Number(editForm.stock),
        image: normalizeImageUrl(editForm.image),
        images: formattedImages,
        attributes: formattedAttributes,
        highlights: formattedHighlights.length > 0 ? formattedHighlights : null,
        specs: formattedSpecs.length > 0 ? formattedSpecs : null,
      });
      closeEditModal();
    } catch (err) {
      alert('Failed to update product: ' + (err?.response?.data?.message || err.message || 'Unknown error'));
    } finally {
      setIsEditSaving(false);
    }
  };

  // Filter products
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="font-sans space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 select-none">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-wider text-white">Products Catalog</h1>
          <p className="text-gray-400 text-xs mt-1">Configure stock thresholds, prices, categories, and item layouts.</p>
        </div>
        <button
          onClick={openAddModal}
          className="bg-brand-red hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider px-5 py-3.5 rounded-xl shadow-lg hover:shadow-brand-red/10 transition-all duration-200 cursor-pointer flex items-center gap-2 self-start active:scale-[0.98]"
        >
          <Plus className="w-4.5 h-4.5" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#111827] border border-gray-800 rounded-2xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between shadow-md">
        
        {/* Search */}
        <div className="relative w-full md:max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search products by title or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-red focus:bg-[#1f2937] transition-all duration-200"
          />
        </div>

        {/* Category Selector */}
        <div className="flex items-center gap-2.5 w-full md:w-auto shrink-0 select-none">
          <SlidersHorizontal className="w-4 h-4 text-gray-500" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Category:</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-[#1f2937]/50 border border-gray-800 text-xs text-white px-3 py-2 rounded-xl focus:outline-none focus:border-brand-red cursor-pointer"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Catalog Table */}
      <div className="bg-[#111827] border border-gray-800 rounded-2xl p-6 shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-gray-400 select-none">
            <thead className="bg-[#1f2937]/50 text-gray-300 uppercase font-bold text-[10px] tracking-wider border-b border-gray-800">
              <tr>
                <th className="px-4 py-3.5">Image</th>
                <th className="px-4 py-3.5">Name</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Stock</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/80 text-gray-350">
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-gray-500 font-medium animate-pulse">
                    <div className="flex items-center justify-center gap-2">
                      <Loader className="w-5 h-5 animate-spin text-brand-red" />
                      <span>Loading products catalog...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-gray-500 font-medium">
                    No products found matching the criteria.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((prod) => {
                  const isOutOfStock = prod.stock === 0;
                  const statusText = isOutOfStock ? 'Out of Stock' : 'Active';
                  const statusClass = isOutOfStock 
                    ? 'bg-red-950/40 text-red-400 border border-red-500/20' 
                    : 'bg-emerald-950/40 text-emerald-400 border border-emerald-500/20';

                  return (
                    <tr key={prod.id} className="hover:bg-gray-850/20 transition-colors">
                      {/* Image */}
                      <td className="px-4 py-3.5 shrink-0">
                        <ProductThumbnail src={prod.image} alt={prod.title} />
                      </td>
                      
                      {/* Name & ID */}
                      <td className="px-4 py-3.5 max-w-xs md:max-w-sm">
                        <div className="font-semibold text-white truncate">{prod.title}</div>
                        <div className="text-[10px] font-mono text-gray-500 mt-0.5">{prod.id}</div>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3.5 capitalize font-medium text-gray-400">
                        {prod.category.replace('-', ' ')}
                      </td>

                      {/* Price */}
                      <td className="px-4 py-3.5 font-bold text-white">
                        ₹{prod.price.toLocaleString()}
                      </td>

                      {/* Stock */}
                      <td className="px-4 py-3.5 font-mono text-gray-300">
                        {prod.stock} items
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${statusClass}`}>
                          {statusText}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => openEditModal(prod)}
                            className="p-2 bg-gray-800 text-gray-350 hover:bg-gray-700 hover:text-white rounded-lg transition-colors cursor-pointer"
                            aria-label="Edit"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(prod.id)}
                            className="p-2 bg-red-950/20 text-brand-red hover:bg-brand-red hover:text-white rounded-lg transition-colors cursor-pointer"
                            aria-label="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Product Modal Overlay */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => { setIsAddOpen(false); setFormAttributes([]); setFormHighlights([]); setFormSpecs([]); }} />
          
          <div className="bg-[#111827] border border-gray-800 rounded-2xl w-full max-w-lg shadow-2xl relative z-10 overflow-hidden font-sans">
            <div className="p-6 border-b border-gray-800 flex justify-between items-center select-none">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">Add New Safety Product</h3>
              <button onClick={() => setIsAddOpen(false)} className="text-gray-500 hover:text-white transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Product Title</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder={`e.g. ${APP_NAME} Safety Gloves`}
                  className="w-full px-4.5 py-3 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white placeholder-gray-550 focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full px-4.5 py-3 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937] cursor-pointer"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Subcategory</label>
                  <select
                    value={formSubcategory}
                    onChange={(e) => handleSubcategoryChange(e.target.value)}
                    className="w-full px-4.5 py-3 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937] cursor-pointer"
                  >
                    {(categorySubcategories[formCategory] || []).map((sub) => (
                      <option key={sub.value} value={sub.value}>
                        {sub.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {subcategorySubsections[formSubcategory]?.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Sub-subcategory (Optional)</label>
                  <select
                    value={formSubsection}
                    onChange={(e) => setFormSubsection(e.target.value)}
                    className="w-full px-4.5 py-3 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937] cursor-pointer"
                  >
                    <option value="">No Sub-subcategory</option>
                    {subcategorySubsections[formSubcategory].map((ss) => (
                      <option key={ss.value} value={ss.value}>
                        {ss.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Price (INR)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    placeholder="e.g. 850"
                    className="w-full px-4.5 py-3 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white placeholder-gray-550 focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Initial Stock</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    placeholder="e.g. 50"
                    className="w-full px-4.5 py-3 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white placeholder-gray-550 focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Main Image URL</label>
                <div className="flex gap-3 items-center">
                  <ProductThumbnail src={formImage} alt="Preview" className="w-12 h-12" iconClassName="w-5 h-5" />
                  <input
                    type="url"
                    value={formImage}
                    onChange={(e) => setFormImage(e.target.value)}
                    placeholder="https://images.unsplash.com/photo-..."
                    className="flex-1 px-4.5 py-3 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white placeholder-gray-550 focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                  />
                </div>
                <p className="text-[10px] text-gray-500">Use a direct image link (ends in .jpg, .png, or images.unsplash.com).</p>
              </div>

              {/* Extra Image URLs Repeater */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between select-none">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Additional Images</span>
                  <button
                    type="button"
                    onClick={addImageField}
                    className="px-2.5 py-1.5 bg-[#1f2937] hover:bg-gray-800 border border-gray-800 rounded-lg text-[10px] font-bold text-white transition-colors cursor-pointer"
                  >
                    + Add Image
                  </button>
                </div>
                {formImages.map((img, idx) => (
                  <div key={idx} className="flex gap-2.5 items-center">
                    <ProductThumbnail src={img} alt={`Preview ${idx + 2}`} className="w-10 h-10" />
                    <input
                      type="url"
                      placeholder={`https://images.unsplash.com/... (${idx + 2})`}
                      value={img}
                      onChange={(e) => updateImageField(idx, e.target.value)}
                      className="flex-1 px-3 py-2 bg-[#1f2937]/50 border border-gray-800 rounded-lg text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                    />
                    <button
                      type="button"
                      onClick={() => removeImageField(idx)}
                      className="text-red-500 hover:text-red-400 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {renderAttributeFields()}

              {/* Highlights Repeater */}
              <div className="space-y-3 pt-4 border-t border-gray-800">
                <div className="flex items-center justify-between select-none">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Key Highlights</span>
                  <button
                    type="button"
                    onClick={addHighlightField}
                    className="px-2.5 py-1.5 bg-[#1f2937] hover:bg-gray-800 border border-gray-800 rounded-lg text-[10px] font-bold text-white transition-colors cursor-pointer"
                  >
                    + Add Highlight
                  </button>
                </div>
                {formHighlights.map((hl, idx) => (
                  <div key={idx} className="flex gap-2.5 items-center">
                    <input
                      type="text"
                      placeholder="e.g. Molded rubber protection on knuckles"
                      value={hl}
                      onChange={(e) => updateHighlightField(idx, e.target.value)}
                      className="flex-1 px-3 py-2 bg-[#1f2937]/50 border border-gray-800 rounded-lg text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                    />
                    <button
                      type="button"
                      onClick={() => removeHighlightField(idx)}
                      className="text-red-500 hover:text-red-400 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Specs Repeater */}
              <div className="space-y-3 pt-4 border-t border-gray-800">
                <div className="flex items-center justify-between select-none">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Product Specifications</span>
                  <button
                    type="button"
                    onClick={addSpecField}
                    className="px-2.5 py-1.5 bg-[#1f2937] hover:bg-gray-800 border border-gray-800 rounded-lg text-[10px] font-bold text-white transition-colors cursor-pointer"
                  >
                    + Add Spec
                  </button>
                </div>
                {formSpecs.map((spec, idx) => (
                  <div key={idx} className="flex gap-2.5 items-center">
                    <input
                      type="text"
                      placeholder="Spec Name (e.g. Brand)"
                      value={spec.name}
                      onChange={(e) => updateSpecField(idx, 'name', e.target.value)}
                      className="flex-1 px-3 py-2 bg-[#1f2937]/50 border border-gray-800 rounded-lg text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                    />
                    <input
                      type="text"
                      placeholder={`Spec Value (e.g. ${DEFAULT_PRODUCT_BRAND})`}
                      value={spec.value}
                      onChange={(e) => updateSpecField(idx, 'value', e.target.value)}
                      className="flex-1 px-3 py-2 bg-[#1f2937]/50 border border-gray-800 rounded-lg text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                    />
                    <button
                      type="button"
                      onClick={() => removeSpecField(idx)}
                      className="text-red-500 hover:text-red-400 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-gray-800/80 flex justify-end gap-3 select-none">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2.5 bg-gray-800 text-gray-400 hover:text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-brand-red hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-lg hover:shadow-brand-red/10 transition-colors cursor-pointer"
                >
                  ADD PRODUCT
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Product Modal Overlay */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={closeEditModal} />
          
          <div className="bg-[#111827] border border-gray-800 rounded-2xl w-full max-w-lg shadow-2xl relative z-10 overflow-hidden font-sans">
            <div className="p-6 border-b border-gray-800 flex justify-between items-center select-none">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">Edit Product Details</h3>
              <button onClick={closeEditModal} className="text-gray-500 hover:text-white transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {isEditLoading || !editForm ? (
              <div className="p-12 flex flex-col items-center justify-center gap-3">
                <Loader className="w-6 h-6 animate-spin text-brand-red" />
                <p className="text-xs text-gray-400 font-medium">Loading product details...</p>
              </div>
            ) : (
            <form key={currentProduct?.id} onSubmit={handleEditSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Product Title</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => patchEditForm({ name: e.target.value })}
                  className="w-full px-4.5 py-3 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Category</label>
                  <select
                    value={editForm.category}
                    onChange={(e) => handleEditCategoryChange(e.target.value)}
                    className="w-full px-4.5 py-3 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937] cursor-pointer"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Subcategory</label>
                  <select
                    value={editForm.subcategory}
                    onChange={(e) => handleEditSubcategoryChange(e.target.value)}
                    className="w-full px-4.5 py-3 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937] cursor-pointer"
                  >
                    {(categorySubcategories[editForm.category] || []).map((sub) => (
                      <option key={sub.value} value={sub.value}>
                        {sub.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {subcategorySubsections[editForm.subcategory]?.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Sub-subcategory (Optional)</label>
                  <select
                    value={editForm.subsection}
                    onChange={(e) => patchEditForm({ subsection: e.target.value })}
                    className="w-full px-4.5 py-3 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937] cursor-pointer"
                  >
                    <option value="">No Sub-subcategory</option>
                    {subcategorySubsections[editForm.subcategory].map((ss) => (
                      <option key={ss.value} value={ss.value}>
                        {ss.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Price (INR)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={editForm.price}
                    onChange={(e) => patchEditForm({ price: e.target.value })}
                    className="w-full px-4.5 py-3 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Current Stock</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={editForm.stock}
                    onChange={(e) => patchEditForm({ stock: e.target.value })}
                    className="w-full px-4.5 py-3 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Main Image URL</label>
                <div className="flex gap-3 items-center">
                  <ProductThumbnail src={editForm.image} alt="Preview" className="w-12 h-12" iconClassName="w-5 h-5" />
                  <input
                    type="url"
                    value={editForm.image}
                    onChange={(e) => patchEditForm({ image: e.target.value })}
                    placeholder="https://images.unsplash.com/photo-..."
                    className="flex-1 px-4.5 py-3 bg-[#1f2937]/50 border border-gray-800 rounded-xl text-xs text-white placeholder-gray-550 focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                  />
                </div>
                <p className="text-[10px] text-gray-500">Use a direct image link (ends in .jpg, .png, or images.unsplash.com).</p>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between select-none">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Additional Images</span>
                  <button
                    type="button"
                    onClick={addEditImageField}
                    className="px-2.5 py-1.5 bg-[#1f2937] hover:bg-gray-800 border border-gray-800 rounded-lg text-[10px] font-bold text-white transition-colors cursor-pointer"
                  >
                    + Add Image
                  </button>
                </div>
                {editForm.images.map((img, idx) => (
                  <div key={`edit-img-${idx}`} className="flex gap-2.5 items-center">
                    <ProductThumbnail src={img} alt={`Preview ${idx + 2}`} className="w-10 h-10" />
                    <input
                      type="url"
                      placeholder={`https://images.unsplash.com/... (${idx + 2})`}
                      value={img}
                      onChange={(e) => updateEditImageField(idx, e.target.value)}
                      className="flex-1 px-3 py-2 bg-[#1f2937]/50 border border-gray-800 rounded-lg text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                    />
                    <button
                      type="button"
                      onClick={() => removeEditImageField(idx)}
                      className="text-red-500 hover:text-red-400 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {renderEditAttributeFields()}

              <div className="space-y-3 pt-4 border-t border-gray-800">
                <div className="flex items-center justify-between select-none">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Key Highlights</span>
                  <button
                    type="button"
                    onClick={addEditHighlightField}
                    className="px-2.5 py-1.5 bg-[#1f2937] hover:bg-gray-800 border border-gray-800 rounded-lg text-[10px] font-bold text-white transition-colors cursor-pointer"
                  >
                    + Add Highlight
                  </button>
                </div>
                {editForm.highlights.map((hl, idx) => (
                  <div key={`edit-hl-${idx}`} className="flex gap-2.5 items-center">
                    <input
                      type="text"
                      placeholder="e.g. Molded rubber protection on knuckles"
                      value={hl}
                      onChange={(e) => updateEditHighlightField(idx, e.target.value)}
                      className="flex-1 px-3 py-2 bg-[#1f2937]/50 border border-gray-800 rounded-lg text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                    />
                    <button
                      type="button"
                      onClick={() => removeEditHighlightField(idx)}
                      className="text-red-500 hover:text-red-400 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-3 pt-4 border-t border-gray-800">
                <div className="flex items-center justify-between select-none">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Product Specifications</span>
                  <button
                    type="button"
                    onClick={addEditSpecField}
                    className="px-2.5 py-1.5 bg-[#1f2937] hover:bg-gray-800 border border-gray-800 rounded-lg text-[10px] font-bold text-white transition-colors cursor-pointer"
                  >
                    + Add Spec
                  </button>
                </div>
                {editForm.specs.map((spec, idx) => (
                  <div key={`edit-spec-${idx}`} className="flex gap-2.5 items-center">
                    <input
                      type="text"
                      placeholder="Spec Name (e.g. Brand)"
                      value={spec.name}
                      onChange={(e) => updateEditSpecField(idx, 'name', e.target.value)}
                      className="flex-1 px-3 py-2 bg-[#1f2937]/50 border border-gray-800 rounded-lg text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                    />
                    <input
                      type="text"
                      placeholder={`Spec Value (e.g. ${DEFAULT_PRODUCT_BRAND})`}
                      value={spec.value}
                      onChange={(e) => updateEditSpecField(idx, 'value', e.target.value)}
                      className="flex-1 px-3 py-2 bg-[#1f2937]/50 border border-gray-800 rounded-lg text-xs text-white focus:outline-none focus:border-brand-red focus:bg-[#1f2937]"
                    />
                    <button
                      type="button"
                      onClick={() => removeEditSpecField(idx)}
                      className="text-red-500 hover:text-red-400 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-gray-800/80 flex justify-end gap-3 select-none">
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={isEditSaving}
                  className="px-4 py-2.5 bg-gray-800 text-gray-400 hover:text-white rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={isEditSaving}
                  className="px-5 py-2.5 bg-brand-red hover:bg-red-700 disabled:bg-red-900 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold shadow-lg hover:shadow-brand-red/10 transition-colors cursor-pointer flex items-center gap-2"
                >
                  {isEditSaving ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      UPDATING...
                    </>
                  ) : (
                    'UPDATE PRODUCT'
                  )}
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductsManagement;
