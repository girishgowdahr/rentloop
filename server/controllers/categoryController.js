import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { logAudit } from '../utils/audit.js';

export const getCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.query.all === 'true' && req.user?.role === 'admin';
  const filter = includeInactive ? {} : { isActive: true };

  const categories = await Category.find(filter).sort({ name: 1 }).lean();

  const counts = await Product.aggregate([
    { $match: { listingStatus: 'approved' } },
    { $group: { _id: '$categorySlug', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id, c.count]));

  const enriched = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(cat.slug) || 0,
  }));

  res.json({ success: true, categories: enriched });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, icon, image } = req.body;
  if (!name) throw new AppError('Category name is required.', 400);

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const exists = await Category.findOne({ $or: [{ slug }, { name }] });
  if (exists) throw new AppError('Category already exists.', 409);

  const category = await Category.create({
    name,
    slug,
    description: description || '',
    icon: icon || 'Package',
    image: image || '',
  });

  await logAudit({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'CATEGORY_CREATED',
    targetType: 'Category',
    targetId: category._id,
    details: { name, slug },
  });

  res.status(201).json({ success: true, category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, description, icon, image, isActive } = req.body;

  const category = await Category.findById(id);
  if (!category) throw new AppError('Category not found.', 404);

  if (name) category.name = name;
  if (description !== undefined) category.description = description;
  if (icon !== undefined) category.icon = icon;
  if (image !== undefined) category.image = image;
  if (isActive !== undefined) category.isActive = Boolean(isActive);

  await category.save();

  await logAudit({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'CATEGORY_UPDATED',
    targetType: 'Category',
    targetId: category._id,
  });

  res.json({ success: true, category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const linkedProducts = await Product.countDocuments({ category: id });
  if (linkedProducts > 0) {
    throw new AppError(
      'Cannot delete category while products reference it. Deactivate it instead.',
      400
    );
  }

  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) throw new AppError('Category not found.', 404);

  res.json({ success: true, message: 'Category deleted.' });
});
